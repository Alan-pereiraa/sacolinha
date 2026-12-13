/*
 * Cliente falso do Supabase para o modo demonstração.
 * Implementa só o que o app usa: from().select/insert/update/delete com filtros simples,
 * relações (products↔product_variants, sales→sale_items), rpc() e auth.
 * Os dados ficam na memória do servidor: reiniciam quando o servidor reinicia.
 */
import { DEMO_USER, LOJA_ID, dadosIniciais } from "./dados";

type Linha = Record<string, unknown>;
type Banco = Record<string, Linha[]>;

const g = globalThis as unknown as { __sacolinhaDemo?: Banco };
function banco(): Banco {
  if (!g.__sacolinhaDemo) g.__sacolinhaDemo = dadosIniciais();
  return g.__sacolinhaDemo;
}

const clone = <T>(v: T): T => structuredClone(v);

function anexarRelacoes(tabela: string, linhas: Linha[], select: string) {
  const db = banco();
  return linhas.map((l) => {
    const r: Linha = { ...l };
    const sacolaDe = (sid: unknown) => db.consignments.find((s) => s.id === sid) ?? null;
    if (tabela === "products" && select.includes("product_variants")) r.product_variants = db.product_variants.filter((v) => v.product_id === l.id);
    if (tabela === "products" && /consignments(!inner)?\(/.test(select)) r.consignments = sacolaDe(l.consignment_id);
    if (tabela === "product_variants" && select.includes("products")) {
      const p = db.products.find((x) => x.id === l.product_id);
      r.products = p ? (/consignments(!inner)?\(/.test(select) ? { ...p, consignments: sacolaDe(p.consignment_id) } : p) : null;
    }
    if (tabela === "consignments" && select.includes("suppliers")) r.suppliers = (db.suppliers ?? []).find((f) => f.id === l.supplier_id) ?? null;
    if (tabela === "sales" && select.includes("sale_items")) r.sale_items = db.sale_items.filter((i) => i.sale_id === l.id);
    if (tabela === "installments" && select.includes("sales")) {
      const v = db.sales.find((x) => x.id === l.sale_id);
      r.sales = v ? { ...v, sale_items: db.sale_items.filter((i) => i.sale_id === v.id) } : null;
    }
    return r;
  });
}

function valor(l: Linha, campo: string): unknown {
  let atual: unknown = l;
  for (const parte of campo.split(".")) {
    const v = Array.isArray(atual) ? atual[0] : atual;
    atual = (v as Linha | null | undefined)?.[parte];
  }
  return atual;
}

function valores(l: Linha, campo: string): unknown[] {
  let atual: unknown[] = [l];
  for (const parte of campo.split(".")) {
    atual = atual.flatMap((x) => (Array.isArray(x) ? x : [x])).map((x) => (x as Linha | null | undefined)?.[parte]);
  }
  return atual.flatMap((x) => (Array.isArray(x) ? x : [x]));
}

type Filtro = (l: Linha) => boolean;

class Consulta implements PromiseLike<{ data: unknown; error: { message: string } | null }> {
  private filtros: Filtro[] = [];
  private op: "select" | "insert" | "update" | "delete" = "select";
  private campos = "*";
  private payload: Linha | Linha[] | null = null;
  private ordem: { campo: string; asc: boolean } | null = null;
  private limite: number | null = null;
  private modo: "lista" | "um" | "talvez" = "lista";

  constructor(private tabela: string) {}

  select(campos = "*") {
    this.campos = campos;
    return this;
  }
  insert(dados: Linha | Linha[]) {
    this.op = "insert";
    this.payload = dados;
    return this;
  }
  update(dados: Linha) {
    this.op = "update";
    this.payload = dados;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  eq(campo: string, v: unknown) {
    this.filtros.push((l) => valor(l, campo) === v);
    return this;
  }
  in(campo: string, vs: unknown[]) {
    this.filtros.push((l) => vs.includes(valor(l, campo)));
    return this;
  }
  gt(campo: string, v: number) {
    // Em relação 1-N (ex.: product_variants.stock), basta um item satisfazer, como no !inner do PostgREST
    this.filtros.push((l) => valores(l, campo).some((x) => Number(x) > v));
    return this;
  }
  is(campo: string, v: null) {
    this.filtros.push((l) => (valor(l, campo) ?? null) === v);
    return this;
  }
  gte(campo: string, v: string | number) {
    this.filtros.push((l) => {
      const x = valor(l, campo);
      return x !== null && x !== undefined && (x as string | number) >= v;
    });
    return this;
  }
  ilike(campo: string, padrao: string) {
    const termo = padrao.replace(/%/g, "").toLowerCase();
    this.filtros.push((l) => String(valor(l, campo) ?? "").toLowerCase().includes(termo));
    return this;
  }
  order(campo: string, o?: { ascending?: boolean }) {
    this.ordem = { campo, asc: o?.ascending ?? true };
    return this;
  }
  limit(n: number) {
    this.limite = n;
    return this;
  }
  single() {
    this.modo = "um";
    return this;
  }
  maybeSingle() {
    this.modo = "talvez";
    return this;
  }

  private executar(): { data: unknown; error: { message: string } | null } {
    const db = banco();
    const tabela = (db[this.tabela] ??= []);

    if (this.op === "insert") {
      const novos: Linha[] = (Array.isArray(this.payload) ? this.payload : [this.payload!]).map((p) => ({
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        ...(this.tabela === "product_variants" ? { stock: 1, sold: 0 } : {}),
        ...(this.tabela === "products" ? { photos: [], visible: true, announced_at: null } : {}),
        ...(this.tabela === "consignments" ? { status: "open", closed_at: null } : {}),
        ...p,
      }));
      for (const n of novos) {
        if (this.tabela === "product_variants" && n.barcode && tabela.some((v) => v.store_id === n.store_id && v.barcode === n.barcode))
          return { data: null, error: { message: "duplicate key value violates unique constraint product_variants_store_id_barcode_key" } };
        if (this.tabela === "consignments" && tabela.some((s) => s.supplier_id === n.supplier_id && s.status === "open"))
          return { data: null, error: { message: "duplicate key consignments_one_open_per_supplier" } };
        if (this.tabela === "suppliers" && tabela.some((f) => f.store_id === n.store_id && String(f.name).toLowerCase() === String(n.name).toLowerCase()))
          return { data: null, error: { message: "duplicate key suppliers_store_id_name_key" } };
      }
      tabela.push(...novos);
      return this.resultado(clone(novos));
    }

    const comRelacoes = anexarRelacoes(this.tabela, tabela, this.campos + (this.filtros.length ? " products" : ""));
    const alvos = comRelacoes.filter((l) => this.filtros.every((f) => f(l)));
    const ids = new Set(alvos.map((a) => a.id));

    if (this.op === "update") {
      const p = this.payload as Linha;
      if (this.tabela === "product_variants" && p.barcode) {
        const conflito = tabela.some((v) => !ids.has(v.id) && v.store_id === LOJA_ID && v.barcode === p.barcode);
        if (conflito) return { data: null, error: { message: "duplicate key value violates unique constraint product_variants_store_id_barcode_key" } };
      }
      tabela.forEach((l) => ids.has(l.id) && Object.assign(l, p));
      if (this.tabela === "installments") sincronizarVendas();
      return { data: null, error: null };
    }
    if (this.op === "delete") {
      db[this.tabela] = tabela.filter((l) => !ids.has(l.id));
      if (this.tabela === "products") db.product_variants = db.product_variants.filter((v) => !ids.has(v.product_id));
      return { data: null, error: null };
    }

    let linhas = anexarRelacoes(this.tabela, tabela, this.campos).filter((l) => ids.has(l.id));
    if (this.ordem) {
      const { campo, asc } = this.ordem;
      linhas = [...linhas].sort((a, b) => {
        const x = a[campo] as string | number, y = b[campo] as string | number;
        return (x > y ? 1 : x < y ? -1 : 0) * (asc ? 1 : -1);
      });
    }
    if (this.limite !== null) linhas = linhas.slice(0, this.limite);
    return this.resultado(clone(linhas));
  }

  private resultado(linhas: Linha[]) {
    if (this.modo === "lista") return { data: linhas, error: null };
    if (this.modo === "um" && linhas.length !== 1) return { data: null, error: { message: "JSON object requested, multiple (or no) rows returned" } };
    return { data: linhas[0] ?? null, error: null };
  }

  then<A = { data: unknown; error: { message: string } | null }, B = never>(
    ok?: ((v: { data: unknown; error: { message: string } | null }) => A | PromiseLike<A>) | null,
    falha?: ((e: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return Promise.resolve().then(() => this.executar()).then(ok, falha);
  }
}

type ArgsVenda = {
  p_items: { variant_id: string; quantity: number }[];
  p_method: string;
  p_installments?: number;
  p_customer_name?: string | null;
  p_customer_whatsapp?: string | null;
  p_first_due_on?: string | null;
  p_due_by_consignment?: boolean;
  p_auto_reminders?: boolean;
};

/** Mesma regra da função finalize_sale do banco. */
function finalizarVenda(args: ArgsVenda) {
  const db = banco();
  if (!["pix", "card", "cash", "tab"].includes(args.p_method)) return { data: null, error: { message: "Forma de pagamento inválida" } };
  const cad = args.p_method === "tab";
  if (cad && !args.p_customer_name?.trim()) return { data: null, error: { message: "Caderninho: informe o nome de quem vai pagar" } };
  let whats = (args.p_customer_whatsapp ?? "").replace(/\D/g, "") || null;
  if (whats && whats.length >= 10 && whats.length <= 11) whats = "55" + whats;
  if (whats && (whats.length < 12 || whats.length > 13)) return { data: null, error: { message: "WhatsApp da cliente inválido" } };
  const itens: { v: Linha; p: Linha; q: number }[] = [];
  let total = 0;
  for (const it of args.p_items) {
    const v = db.product_variants.find((x) => x.id === it.variant_id && x.store_id === LOJA_ID);
    if (!v) return { data: null, error: { message: "Peça não encontrada" } };
    const p = db.products.find((x) => x.id === v.product_id)!;
    if ((v.stock as number) < it.quantity) return { data: null, error: { message: `Sem estoque: ${p.name} (${v.size})` } };
    itens.push({ v, p, q: it.quantity });
    total += Number(p.price) * it.quantity;
  }
  total = Math.round(total * 100) / 100;
  const vendaId = crypto.randomUUID();
  // Lucro peça a peça, com o % da sacola (empresa) de cada uma
  const sacolaDe = (sid: unknown) => db.consignments.find((s) => s.id === sid);
  let lucroTotal = 0;
  for (const { v, p, q } of itens) {
    v.stock = (v.stock as number) - q;
    v.sold = (v.sold as number) + q;
    const lucro = Math.round(Number(p.price) * q * Number(sacolaDe(p.consignment_id)?.profit_percent ?? 0)) / 100;
    lucroTotal += lucro;
    db.sale_items.push({ id: crypto.randomUUID(), sale_id: vendaId, variant_id: v.id, product_name: p.name, size: v.size, price: p.price, quantity: q, consignment_id: p.consignment_id ?? null, profit: lucro });
  }
  const idsSacolas = [...new Set(itens.map((i) => i.p.consignment_id).filter(Boolean))];
  const prazos = idsSacolas.map((s) => sacolaDe(s)).filter((s) => s?.status === "open").map((s) => String(s!.return_by)).sort();
  const sacola = prazos.length ? { return_by: prazos[0] } : null;
  const n = cad ? Math.max(1, Math.min(12, args.p_installments ?? 1)) : 1;
  db.sales.push({
    id: vendaId, store_id: LOJA_ID, consignment_id: idsSacolas.length === 1 ? idsSacolas[0] : null, total,
    profit: Math.round(lucroTotal * 100) / 100, payment_method: args.p_method,
    installments: n, customer_name: args.p_customer_name?.trim() || null, customer_whatsapp: cad ? whats : null,
    auto_reminders: cad && Boolean(whats) && (args.p_auto_reminders ?? true), paid: !cad, created_at: new Date().toISOString(),
  });
  if (cad) {
    const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
    const dia = (iso: string) => new Date(iso + "T12:00:00");
    const base = Math.trunc((total / n) * 100) / 100;
    for (let i = 1; i <= n; i++) {
      let venc: Date;
      if (args.p_due_by_consignment && sacola) {
        const dias = Math.max(0, Math.round((dia(String(sacola.return_by)).getTime() - dia(hoje).getTime()) / 86_400_000));
        venc = dia(hoje);
        venc.setDate(venc.getDate() + Math.ceil((dias * i) / n));
      } else {
        venc = dia(args.p_first_due_on ?? hoje);
        if (!args.p_first_due_on) venc.setDate(venc.getDate() + 30);
        const d = venc.getDate();
        venc.setDate(1);
        venc.setMonth(venc.getMonth() + i - 1);
        venc.setDate(Math.min(d, new Date(venc.getFullYear(), venc.getMonth() + 1, 0).getDate()));
      }
      db.installments.push({
        id: crypto.randomUUID(), store_id: LOJA_ID, sale_id: vendaId, number: i, total_installments: n,
        amount: i === n ? Math.round((total - base * (n - 1)) * 100) / 100 : base, due_on: venc.toISOString().slice(0, 10),
        paid_at: null, reminders_sent: 0, overdue_reminders_sent: 0, last_reminder_on: null, created_at: new Date().toISOString(),
      });
    }
  }
  return { data: vendaId, error: null };
}

/** No demo, receber/desfazer parcela atualiza sales.paid como o gatilho do banco. */
function sincronizarVendas() {
  const db = banco();
  for (const v of db.sales) {
    if (v.payment_method !== "tab") continue;
    v.paid = !db.installments.some((p) => p.sale_id === v.id && !p.paid_at);
  }
}

const ok = { data: {}, error: null };

export function criarClienteDemo() {
  return {
    from: (tabela: string) => new Consulta(tabela),
    rpc: async (nome: string, args: Record<string, unknown>) => {
      if (nome === "is_slug_available") return { data: !banco().stores.some((l) => l.slug === args.p_slug), error: null };
      if (nome === "finalize_sale") return finalizarVenda(args as unknown as ArgsVenda);
      return { data: null, error: { message: `rpc ${nome} indisponível na demonstração` } };
    },
    auth: {
      getUser: async () => ({ data: { user: DEMO_USER }, error: null }),
      getClaims: async () => ({
        data: { claims: { sub: DEMO_USER.id, email: DEMO_USER.email, user_metadata: DEMO_USER.user_metadata } },
        error: null,
      }),
      signInWithPassword: async () => ok,
      signOut: async () => ok,
      signUp: async () => ({ data: { session: {}, user: DEMO_USER }, error: null }),
      resetPasswordForEmail: async () => ok,
      resend: async () => ok,
      exchangeCodeForSession: async () => ok,
      verifyOtp: async () => ok,
      updateUser: async () => ok,
    },
  };
}
