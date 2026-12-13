"use server";

import { revalidatePath, updateTag } from "next/cache";
import { tagLoja, tagProdutos } from "@/lib/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getMinhaLoja, getSacolasAbertas } from "@/lib/loja";
import { hojeBrasil, montarMensagem } from "@/lib/cobranca";
import * as evo from "@/lib/evolution";

export type Estado = { erro?: string; ok?: string } | undefined;

function erroAmigavel(msg: string) {
  if (/product_variants_store_id_barcode_key|duplicate key/i.test(msg))
    return "Esse código de barras já está cadastrado em outra peça.";
  if (/Sem estoque/i.test(msg)) return msg.replace(/^.*Sem estoque/, "Sem estoque");
  if (/consignments_one_open_per_supplier/i.test(msg)) return "Essa empresa já tem uma sacola aberta. Feche a atual antes de abrir outra dela.";
  if (/suppliers_store_id_name_key/i.test(msg)) return "Você já tem uma empresa com esse nome.";
  if (/de outra loja/i.test(msg)) return "Essa sacola ou empresa não é da sua loja.";
  if (/Caderninho: informe o nome/i.test(msg)) return "No caderninho, informe o nome de quem vai pagar.";
  if (/WhatsApp da cliente inválido/i.test(msg)) return "WhatsApp da cliente inválido: use DDD + número, ex.: (42) 99999-0000.";
  return "Não deu certo agora. Tente de novo.";
}

// ───────────────────────── vendas

const vendaSchema = z.object({
  itens: z.array(z.object({ variante_id: z.uuid(), quantidade: z.number().int().min(1).max(50) })).min(1),
  forma: z.enum(["pix", "cartao", "dinheiro", "caderninho"]),
  parcelas: z.number().int().min(1).max(12),
  clienteNome: z.string().max(80).optional(),
  clienteWhatsapp: z.string().max(30).optional(),
  vencimento: z.enum(["data", "sacola"]).default("data"),
  primeiroVencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  cobrarAuto: z.boolean().default(true),
});

export async function finalizarVenda(entrada: z.input<typeof vendaSchema>) {
  const parsed = vendaSchema.safeParse(entrada);
  if (!parsed.success) return { erro: "Confira as peças e o pagamento." };
  const { supabase, loja } = await getMinhaLoja();
  const d = parsed.data;
  if (d.forma === "caderninho") {
    if (!d.clienteNome?.trim()) return { erro: "No caderninho, informe o nome de quem vai pagar." };
    if (d.vencimento === "data" && d.primeiroVencimento && d.primeiroVencimento < hojeBrasil())
      return { erro: "A data do primeiro vencimento já passou." };
  }

  const caderninho = d.forma === "caderninho";
  const metodo = { pix: "pix", cartao: "card", dinheiro: "cash", caderninho: "tab" } as const;
  const { data, error } = await supabase.rpc("finalize_sale", {
    p_items: d.itens.map((i) => ({ variant_id: i.variante_id, quantity: i.quantidade })),
    p_method: metodo[d.forma],
    p_installments: caderninho ? d.parcelas : 1,
    p_customer_name: d.clienteNome?.trim() || undefined,
    p_customer_whatsapp: caderninho ? d.clienteWhatsapp?.trim() || undefined : undefined,
    p_first_due_on: caderninho && d.vencimento === "data" ? d.primeiroVencimento : undefined,
    p_due_by_consignment: caderninho && d.vencimento === "sacola",
    p_auto_reminders: d.cobrarAuto,
  });
  if (error) return { erro: erroAmigavel(error.message) };
  updateTag(tagProdutos(loja.id)); // estoque mudou: a vitrine atualiza
  revalidatePath("/painel", "layout");
  return { ok: true as const, vendaId: data as string };
}

/** Procura uma variante pelo código de barras da etiqueta. */
export async function buscarPorCodigo(codigo: string) {
  const { supabase, loja } = await getMinhaLoja();
  const limpo = codigo.trim();
  if (!limpo) return null;
  const { data } = await supabase
    .from("product_variants")
    .select("id, size, stock, barcode, products!inner(id, name, price, category, photos, consignment_id, consignments(profit_percent, return_by, status))")
    .eq("store_id", loja.id)
    .eq("barcode", limpo)
    .maybeSingle();
  if (!data) return null;
  const p = data.products;
  const c = p.consignments;
  return {
    variante_id: data.id,
    tamanho: data.size,
    estoque: data.stock,
    codigo: data.barcode as string,
    nome: p.name,
    preco: Number(p.price),
    categoria: p.category,
    foto: p.photos[0] ?? null,
    percentual: Number(c?.profit_percent ?? 0),
    devolverAte: c?.status === "open" ? c.return_by : null,
  };
}

// ───────────────────────── caderninho

export async function receberParcela(parcelaId: string) {
  const { supabase, loja } = await getMinhaLoja();
  await supabase.from("installments").update({ paid_at: new Date().toISOString() }).eq("id", parcelaId).eq("store_id", loja.id);
  revalidatePath("/painel", "layout");
}

export async function desfazerRecebimento(parcelaId: string) {
  const { supabase, loja } = await getMinhaLoja();
  await supabase.from("installments").update({ paid_at: null }).eq("id", parcelaId).eq("store_id", loja.id);
  revalidatePath("/painel", "layout");
}

export async function mudarVencimento(parcelaId: string, novaData: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(novaData)) return { erro: "Data inválida." };
  const { supabase, loja } = await getMinhaLoja();
  const { error } = await supabase
    .from("installments")
    .update({ due_on: novaData, overdue_reminders_sent: 0, last_reminder_on: null })
    .eq("id", parcelaId)
    .eq("store_id", loja.id);
  if (error) return { erro: "Não deu para mudar a data." };
  revalidatePath("/painel", "layout");
  return { ok: true as const };
}

export async function ligarCobrancaDaVenda(vendaId: string, ligar: boolean) {
  const { supabase, loja } = await getMinhaLoja();
  await supabase.from("sales").update({ auto_reminders: ligar }).eq("id", vendaId).eq("store_id", loja.id);
  revalidatePath("/painel/caderninho");
}

/** Envia a cobrança agora pelo WhatsApp conectado (Evolution API). */
export async function cobrarAgora(parcelaId: string) {
  const { supabase, loja } = await getMinhaLoja();
  if (!evo.evolutionConfigurada || !loja.wa_instance) {
    return { erro: "Conecte o WhatsApp em Divulgar para enviar daqui. Enquanto isso, use o botão “Abrir no WhatsApp”." };
  }
  const { data } = await supabase
    .from("installments")
    .select("id, number, total_installments, amount, due_on, paid_at, reminders_sent, sales(customer_name, customer_whatsapp)")
    .eq("id", parcelaId)
    .eq("store_id", loja.id)
    .maybeSingle();
  if (!data || data.paid_at) return { erro: "Parcela não encontrada ou já paga." };
  const venda = data.sales;
  if (!venda?.customer_whatsapp) return { erro: "Essa venda não tem WhatsApp da cliente." };

  const texto = montarMensagem(loja.reminder_message, {
    nome: venda.customer_name,
    loja: loja.name,
    numero: data.number,
    total: data.total_installments,
    valor: Number(data.amount),
    venceEm: data.due_on,
    chavePix: loja.pix_key,
  });
  try {
    await evo.enviarTexto(loja.wa_instance, venda.customer_whatsapp, texto);
  } catch {
    return { erro: "O WhatsApp não respondeu. Confira a conexão em Divulgar." };
  }
  await supabase
    .from("installments")
    .update({ last_reminder_on: hojeBrasil(), reminders_sent: (data.reminders_sent ?? 0) + 1 })
    .eq("id", parcelaId);
  revalidatePath("/painel/caderninho");
  return { ok: "Cobrança enviada no WhatsApp." };
}

const cobrancaSchema = z.object({
  cobranca_ativa: z.boolean(),
  cobranca_dias_antes: z.coerce.number().int().min(0).max(15),
  cobranca_repetir_dias: z.coerce.number().int().min(1).max(30),
  cobranca_max_atraso: z.coerce.number().int().min(0).max(10),
  cobranca_mensagem: z.string().trim().max(700),
  chave_pix: z.string().trim().max(120),
});

export async function salvarCobranca(_: Estado, form: FormData): Promise<Estado> {
  const { supabase, loja } = await getMinhaLoja();
  const parsed = cobrancaSchema.safeParse({ ...Object.fromEntries(form), cobranca_ativa: form.get("cobranca_ativa") === "on" });
  if (!parsed.success) return { erro: "Confira os campos da cobrança." };
  const d = parsed.data;
  const { error } = await supabase
    .from("stores")
    .update({
      reminders_enabled: d.cobranca_ativa,
      reminder_days_before: d.cobranca_dias_antes,
      reminder_repeat_days: d.cobranca_repetir_dias,
      reminder_max_overdue: d.cobranca_max_atraso,
      reminder_message: d.cobranca_mensagem || null,
      pix_key: d.chave_pix || null,
    })
    .eq("id", loja.id);
  if (error) return { erro: "Não deu para salvar." };
  revalidatePath("/painel/caderninho");
  return { ok: "Cobrança salva!" };
}

// ───────────────────────── produtos

const varianteSchema = z.object({
  id: z.string().optional(),
  tamanho: z.string().trim().min(1, "Informe o tamanho de cada variação."),
  codigo_barras: z.string().trim().max(64).optional(),
  estoque: z.coerce.number().int().min(0).max(999),
});

const produtoSchema = z.object({
  id: z.string().optional(),
  nome: z.string().trim().min(2, "Dê um nome para a peça."),
  categoria: z.enum(["sets", "bras", "panties", "bodysuits", "nightgowns", "other"]),
  preco: z
    .string()
    .transform((v) => Number(v.replace(/\./g, "").replace(",", ".")))
    .refine((v) => Number.isFinite(v) && v >= 0, "Preço inválido."),
  cor: z.string().trim().max(40).optional(),
  descricao: z.string().trim().max(600).optional(),
  visivel: z.boolean(),
  sacola_id: z.string().optional(),
  fotos: z.array(z.url()).max(6),
  variantes: z.array(varianteSchema).min(1, "Adicione pelo menos um tamanho."),
});

export async function salvarProduto(_: Estado, form: FormData): Promise<Estado> {
  const { supabase, loja } = await getMinhaLoja();
  let variantesBrutas: unknown;
  try {
    variantesBrutas = JSON.parse(String(form.get("variantes") ?? "[]"));
  } catch {
    return { erro: "Confira os tamanhos." };
  }

  const parsed = produtoSchema.safeParse({
    id: form.get("id") || undefined,
    nome: form.get("nome"),
    categoria: form.get("categoria"),
    preco: String(form.get("preco") ?? ""),
    cor: form.get("cor") || undefined,
    descricao: form.get("descricao") || undefined,
    visivel: form.get("visivel") === "on",
    sacola_id: String(form.get("sacola_id") ?? "") || undefined,
    fotos: form.getAll("fotos").map(String).filter(Boolean),
    variantes: variantesBrutas,
  });
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Confira os dados." };
  const d = parsed.data;

  const codigos = d.variantes.map((v) => v.codigo_barras).filter(Boolean);
  if (new Set(codigos).size !== codigos.length) return { erro: "Há códigos de barras repetidos entre os tamanhos." };

  const dadosProduto = {
    name: d.nome,
    category: d.categoria,
    price: d.preco,
    color: d.cor ?? null,
    description: d.descricao ?? null,
    visible: d.visivel,
    photos: d.fotos,
  };

  // Sacola da peça: a escolhida (se for uma sacola aberta da loja) ou a primeira aberta
  const abertas = await getSacolasAbertas(loja.id);
  const sacolaEscolhida = abertas.find((s) => s.id === d.sacola_id)?.id;

  let produtoId = d.id;
  if (produtoId) {
    const { error } = await supabase
      .from("products")
      .update({ ...dadosProduto, ...(sacolaEscolhida ? { consignment_id: sacolaEscolhida } : {}) })
      .eq("id", produtoId)
      .eq("store_id", loja.id);
    if (error) return { erro: erroAmigavel(error.message) };
  } else {
    if (abertas.length > 1 && !sacolaEscolhida) return { erro: "Escolha de qual sacola é esta peça." };
    const { data, error } = await supabase
      .from("products")
      .insert({ ...dadosProduto, store_id: loja.id, consignment_id: sacolaEscolhida ?? abertas[0]?.id ?? null })
      .select("id")
      .single();
    if (error) return { erro: erroAmigavel(error.message) };
    produtoId = data.id as string;
  }

  // Variantes: atualiza as existentes, cria as novas, remove (ou zera) as retiradas
  const { data: atuais } = await supabase.from("product_variants").select("id, sold").eq("product_id", produtoId);
  const manter = new Set(d.variantes.map((v) => v.id).filter(Boolean));
  for (const a of atuais ?? []) {
    if (manter.has(a.id)) continue;
    if (a.sold > 0) await supabase.from("product_variants").update({ stock: 0 }).eq("id", a.id);
    else await supabase.from("product_variants").delete().eq("id", a.id);
  }
  for (const v of d.variantes) {
    const linha = {
      size: v.tamanho,
      barcode: v.codigo_barras || null,
      stock: v.estoque,
    };
    const { error } = v.id
      ? await supabase.from("product_variants").update(linha).eq("id", v.id).eq("store_id", loja.id)
      : await supabase.from("product_variants").insert({ ...linha, product_id: produtoId, store_id: loja.id });
    if (error) return { erro: erroAmigavel(error.message) };
  }

  updateTag(tagProdutos(loja.id));
  revalidatePath("/painel", "layout");
  revalidatePath(`/${loja.slug}`, "layout");
  const { data: salvo } = await supabase.from("products").select("consignment_id").eq("id", produtoId).maybeSingle();
  redirect(`/painel/sacola?salvo=1${salvo?.consignment_id ? `&sacola=${salvo.consignment_id}` : ""}`);
}

export async function excluirProduto(produtoId: string) {
  const { supabase, loja } = await getMinhaLoja();
  const { data: vendidas } = await supabase
    .from("product_variants")
    .select("sold")
    .eq("product_id", produtoId)
    .gt("sold", 0)
    .limit(1);
  if (vendidas && vendidas.length) {
    // Já teve venda: só esconde, para manter o histórico
    await supabase.from("products").update({ visible: false }).eq("id", produtoId).eq("store_id", loja.id);
    await supabase.from("product_variants").update({ stock: 0 }).eq("product_id", produtoId);
  } else {
    await supabase.from("products").delete().eq("id", produtoId).eq("store_id", loja.id);
  }
  updateTag(tagProdutos(loja.id));
  revalidatePath("/painel", "layout");
  redirect("/painel/sacola");
}

// ───────────────────────── sacolas

export async function fecharSacola(sacolaId: string) {
  const { supabase, loja } = await getMinhaLoja();
  await supabase
    .from("consignments")
    .update({ status: "closed", closed_at: new Date().toISOString() })
    .eq("id", sacolaId)
    .eq("store_id", loja.id);
  // Peças que voltam para a revendedora saem da vitrine
  const { data: prods } = await supabase.from("products").select("id").eq("consignment_id", sacolaId);
  const ids = (prods ?? []).map((p) => p.id);
  if (ids.length) await supabase.from("products").update({ visible: false }).in("id", ids);
  updateTag(tagProdutos(loja.id));
  revalidatePath("/painel", "layout");
  redirect(`/painel/sacola/acerto/${sacolaId}`);
}

const novaSacolaSchema = z.object({
  fornecedora_id: z.string().optional().default(""),
  nova_empresa: z.string().trim().max(60).optional().default(""),
  nome: z.string().trim().min(2, "Dê um nome para a sacola."),
  recebida_em: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  dias: z.coerce.number().int().min(7).max(180),
  percentual_lucro: z.coerce.number().min(0).max(100),
});

export async function abrirSacola(_: Estado, form: FormData): Promise<Estado> {
  const { supabase, loja } = await getMinhaLoja();
  const parsed = novaSacolaSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Confira os dados da sacola." };
  const d = parsed.data;

  // Empresa: uma das que já existem ou uma nova
  let fornecedoraId = d.fornecedora_id;
  if (!fornecedoraId || fornecedoraId === "nova") {
    if (d.nova_empresa.length < 2) return { erro: "Diga o nome da empresa dessa sacola." };
    const { data, error } = await supabase
      .from("suppliers")
      .insert({ store_id: loja.id, name: d.nova_empresa, profit_percent: d.percentual_lucro, term_days: d.dias })
      .select("id")
      .single();
    if (error) return { erro: erroAmigavel(error.message) };
    fornecedoraId = data.id as string;
  }

  const devolver = new Date(d.recebida_em + "T12:00:00");
  devolver.setDate(devolver.getDate() + d.dias);
  const { data: nova, error } = await supabase
    .from("consignments")
    .insert({
      store_id: loja.id,
      supplier_id: fornecedoraId,
      name: d.nome,
      received_on: d.recebida_em,
      return_by: devolver.toISOString().slice(0, 10),
      profit_percent: d.percentual_lucro,
    })
    .select("id")
    .single();
  if (error) return { erro: erroAmigavel(error.message) };
  revalidatePath("/painel", "layout");
  redirect(`/painel/sacola?sacola=${nova.id}`);
}

const empresaSchema = z.object({
  id: z.string().min(1),
  nome: z.string().trim().min(2, "Nome muito curto.").max(60),
  percentual_lucro: z.coerce.number().min(0).max(100),
  prazo_dias: z.coerce.number().int().min(7).max(180),
});

export async function salvarEmpresa(_: Estado, form: FormData): Promise<Estado> {
  const { supabase, loja } = await getMinhaLoja();
  const parsed = empresaSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Confira os dados." };
  const { id, nome, percentual_lucro, prazo_dias } = parsed.data;
  const { error } = await supabase
    .from("suppliers")
    .update({ name: nome, profit_percent: percentual_lucro, term_days: prazo_dias })
    .eq("id", id)
    .eq("store_id", loja.id);
  if (error) return { erro: erroAmigavel(error.message) };
  revalidatePath("/painel", "layout");
  return { ok: "Empresa salva." };
}

// ───────────────────────── loja (white label)

const textoOpcional = (max: number) => z.string().trim().max(max).optional().default("");
const usuarioRede = z
  .string()
  .trim()
  .transform((v) => v.replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\/@?/i, "").replace(/^@/, "").replace(/\/.*$/, ""))
  .refine((v) => v === "" || /^[A-Za-z0-9._]{1,30}$/.test(v), "Usuário de rede social inválido.")
  .optional()
  .default("");

const lojaSchema = z.object({
  nome: z.string().trim().min(2, "Dê um nome para a loja.").max(60),
  cidade: z.string().trim().max(60).optional(),
  whatsapp: z.string().transform((v) => v.replace(/\D/g, "")).refine((v) => v.length >= 10 && v.length <= 13, "WhatsApp inválido."),
  tema: z.enum(["rose", "lilac", "peach", "sage"]),
  cor_personalizada: z.union([z.string().regex(/^#[0-9a-fA-F]{6}$/), z.literal("")]).optional().default(""),
  fonte: z.enum(["elegant", "romantic", "modern"]),
  formato: z.enum(["arch", "soft", "square"]),
  logo_url: z.union([z.url(), z.literal("")]).optional(),
  capa_url: z.union([z.url(), z.literal("")]).optional(),
  top_notice: textoOpcional(140),
  highlight_label: textoOpcional(40),
  highlight_title: textoOpcional(90),
  highlight_text: textoOpcional(240),
  highlight_button: textoOpcional(30),
  new_arrivals_title: textoOpcional(60),
  about_title: textoOpcional(60),
  about_text: textoOpcional(1200),
  contact_text: textoOpcional(160),
  instagram: usuarioRede,
  tiktok: usuarioRede,
});

const secoesSchema = z
  .array(z.object({ id: z.enum(["highlight", "benefits", "new_arrivals", "about", "contact"]), visible: z.boolean() }))
  .max(10);
const vantagensSchema = z
  .array(z.object({ title: z.string().trim().max(40), text: z.string().trim().max(80) }))
  .max(4);

export async function salvarLoja(_: Estado, form: FormData): Promise<Estado> {
  const { supabase, loja } = await getMinhaLoja();
  const parsed = lojaSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Confira os dados." };
  let secoes: z.infer<typeof secoesSchema>;
  let vantagens: z.infer<typeof vantagensSchema>;
  try {
    secoes = secoesSchema.parse(JSON.parse(String(form.get("secoes") ?? "[]")));
    vantagens = vantagensSchema.parse(JSON.parse(String(form.get("vantagens") ?? "[]"))).filter((v) => v.title);
  } catch {
    return { erro: "Confira as seções e as vantagens." };
  }
  const d = parsed.data;
  const whatsapp = d.whatsapp.startsWith("55") && d.whatsapp.length >= 12 ? d.whatsapp : `55${d.whatsapp}`;
  const ouNulo = (v: string | undefined) => (v && v.trim() ? v.trim() : null);
  const { error } = await supabase
    .from("stores")
    .update({
      name: d.nome,
      city: ouNulo(d.cidade),
      whatsapp,
      theme: d.tema,
      custom_color: ouNulo(d.cor_personalizada),
      font: d.fonte,
      photo_shape: d.formato,
      logo_url: ouNulo(d.logo_url),
      cover_url: ouNulo(d.capa_url),
      // aviso do topo vazio = sem faixa (string vazia é diferente de "usar o padrão")
      top_notice: d.top_notice,
      highlight_label: ouNulo(d.highlight_label),
      highlight_title: ouNulo(d.highlight_title),
      highlight_text: ouNulo(d.highlight_text),
      highlight_button: ouNulo(d.highlight_button),
      new_arrivals_title: ouNulo(d.new_arrivals_title),
      about_title: ouNulo(d.about_title),
      about_text: ouNulo(d.about_text),
      contact_text: ouNulo(d.contact_text),
      instagram: ouNulo(d.instagram),
      tiktok: ouNulo(d.tiktok),
      sections: secoes,
      benefits: vantagens,
    })
    .eq("id", loja.id);
  if (error) return { erro: erroAmigavel(error.message) };
  updateTag(tagLoja(loja.slug));
  revalidatePath("/painel", "layout");
  revalidatePath(`/${loja.slug}`, "layout");
  return { ok: "Loja salva! A vitrine já está atualizada." };
}

// ───────────────────────── senha

export async function trocarSenha(_: Estado, form: FormData): Promise<Estado> {
  const { supabase } = await getMinhaLoja();
  const senha = String(form.get("senha") ?? "");
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) return { erro: "Não deu para trocar a senha. Peça um link novo." };
  return { ok: "Senha trocada!" };
}
