import type { Metadata } from "next";
import Link from "next/link";
import { getMinhaLoja, getSacolasAbertas } from "@/lib/loja";
import { brl, dataCurta, diasAte, FORMAS_PAGAMENTO, iniciais } from "@/lib/formatar";
import type { Installment, Sale } from "@/lib/tipos";
import { hojeBrasil, statusDaParcela } from "@/lib/cobranca";
import { IconeCodigo, IconeMais } from "@/components/icones";
import { receberParcela } from "./actions";

export const metadata: Metadata = { title: "Início" };

export default async function PainelPage() {
  const { supabase, loja, user } = await getMinhaLoja();
  // Tudo em paralelo: cada consulta é uma ida ao banco
  const consultaVendas = supabase
    .from("sales")
    .select("id, total, profit, payment_method, installments, customer_name, paid, created_at, sale_items(product_name, size, quantity)")
    .eq("store_id", loja.id)
    .order("created_at", { ascending: false })
    .limit(8);
  const consultaPendentes = supabase
    .from("installments")
    .select("id, sale_id, number, total_installments, amount, due_on, paid_at, sales(customer_name)")
    .eq("store_id", loja.id)
    .is("paid_at", null)
    .order("due_on", { ascending: true });
  // Variantes das sacolas abertas, filtradas pelo status da sacola no próprio banco
  const consultaVariantes = supabase
    .from("product_variants")
    .select("stock, sold, products!inner(name, price, consignment_id, consignments!inner(status))")
    .eq("store_id", loja.id)
    .eq("products.consignments.status", "open");

  const [sacolas, { data: variantes }, { data: vendas }, { data: pendentes }] = await Promise.all([
    getSacolasAbertas(loja.id),
    consultaVariantes,
    consultaVendas,
    consultaPendentes,
  ]);

  type ProdutoV = { name: string; price: number; consignment_id: string };
  type LinhaVariante = { stock: number; sold: number; products: ProdutoV | ProdutoV[] };
  const vs = ((variantes ?? []) as LinhaVariante[]).map((v) => ({ ...v, p: (Array.isArray(v.products) ? v.products[0] : v.products) as ProdutoV }));

  // Números de cada sacola aberta (uma por empresa)
  const resumo = sacolas.map((sac) => {
    const doSac = vs.filter((v) => v.p?.consignment_id === sac.id);
    const pecas = doSac.reduce((a, v) => a + v.stock + v.sold, 0);
    const vendidas = doSac.reduce((a, v) => a + v.sold, 0);
    const vendido = doSac.reduce((a, v) => a + v.sold * Number(v.p.price), 0);
    const lucro = (vendido * Number(sac.profit_percent)) / 100;
    return { sac, pecas, vendidas, vendido, lucro, pct: pecas ? Math.round((vendidas / pecas) * 100) : 0, dias: diasAte(sac.return_by) };
  });
  const totalVendido = resumo.reduce((a, r) => a + r.vendido, 0);
  const lucro = resumo.reduce((a, r) => a + r.lucro, 0);
  const listaVendas = (vendas ?? []) as Sale[];

  const ranking = new Map<string, number>();
  for (const v of vs) {
    if (v.p?.name && v.sold) ranking.set(v.p.name, (ranking.get(v.p.name) ?? 0) + v.sold);
  }
  const maisVendidas = [...ranking.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  const listaPendentes = (pendentes ?? []) as unknown as Installment[];
  const totalReceber = listaPendentes.reduce((a, p) => a + Number(p.amount), 0);
  const hoje = hojeBrasil();
  const atrasadas = listaPendentes.filter((p) => statusDaParcela(p, hoje) === "atrasada").length;
  const nomeDe = (p: Installment) => (Array.isArray(p.sales) ? p.sales[0] : p.sales)?.customer_name ?? "Sem nome";
  const primeiroNome = String(user.user_metadata?.full_name ?? user.user_metadata?.nome ?? "").split(" ")[0];

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted first-letter:uppercase">
            {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="titulo text-4xl">
            Oi{primeiroNome ? "," : ""} <span className="italic text-deep">{primeiroNome || "você"}</span>
          </h1>
        </div>
        <div className="flex gap-2.5">
          <Link href="/painel/produtos/novo" className="btn-secundario"><IconeMais tamanho={18} />Cadastrar peça</Link>
          <Link href="/painel/vender" className="btn-primario"><IconeCodigo tamanho={18} />Bipar e vender</Link>
        </div>
      </header>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {resumo.map(({ sac, pecas, vendidas, pct, dias }) => (
          <Link
            key={sac.id}
            href={`/painel/sacola?sacola=${sac.id}`}
            className="relative flex flex-col gap-4 overflow-hidden rounded-[28px] bg-deep p-6 text-white"
          >
            <div aria-hidden="true" className="absolute -top-12 -right-12 size-44 rounded-full border-[1.5px] border-white/25" />
            <div className="relative flex flex-col gap-1">
              <span className="text-xs font-bold tracking-[0.14em] uppercase opacity-85">{sac.suppliers?.name ?? "Sacola atual"}</span>
              <span className="font-elegante text-2xl">{sac.name}</span>
              <span className="text-sm opacity-85">
                Devolver até {dataCurta(sac.return_by)} · {dias >= 0 ? `faltam ${dias} dias` : `atrasada ${-dias} dias`}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-sm">
                <span>{vendidas} de {pecas} peças vendidas</span>
                <span className="font-bold">{pct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/20">
                <div className="h-2.5 rounded-full bg-white" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </Link>
        ))}
        {sacolas.length === 0 && (
          <div className="flex flex-col gap-3 rounded-[28px] bg-deep p-6 text-white">
            <span className="font-elegante text-2xl">Nenhuma sacola aberta</span>
            <Link href="/painel/sacola?nova=1" className="btn self-start bg-white text-deep">Abrir sacola</Link>
          </div>
        )}
        <div className="cartao flex flex-col gap-1.5">
          <span className="text-sm text-muted">Vendido {sacolas.length > 1 ? `nas ${sacolas.length} sacolas` : "na sacola"}</span>
          <span className="text-3xl font-bold">{brl(totalVendido)}</span>
          <span className="text-[13px] text-muted">{resumo.reduce((a, r) => a + r.vendidas, 0)} peças vendidas</span>
        </div>
        <div className="flex flex-col gap-1.5 rounded-[28px] bg-soft p-6">
          <span className="text-sm text-muted">Seu lucro</span>
          <span className="text-3xl font-bold text-deep">{brl(lucro)}</span>
          <span className="text-[13px] text-muted">
            {brl(totalVendido - lucro)} para {sacolas.length > 1 ? "as empresas" : "a empresa"}
          </span>
        </div>
      </section>

      <section className="flex flex-wrap gap-4">
        <div className="cartao flex min-w-0 flex-[2_1_480px] flex-col gap-4">
          <h2 className="titulo text-2xl">Últimas <span className="italic text-deep">vendas</span></h2>
          {listaVendas.length === 0 ? (
            <p className="rounded-2xl border-[1.5px] border-dashed border-petal p-6 text-center text-muted">
              Nenhuma venda nesta sacola ainda. <Link href="/painel/vender" className="font-bold text-deep">Fazer a primeira</Link>
            </p>
          ) : (
            <ul className="flex flex-col">
              {listaVendas.slice(0, 8).map((v) => (
                <li key={v.id} className="flex items-center gap-3 border-t border-soft py-3 first:border-0">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-petal text-xs font-bold text-deep">
                    {v.customer_name ? iniciais(v.customer_name) : (v.sale_items?.length ?? 0)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">
                      {v.sale_items?.map((i) => `${i.product_name} (${i.size})`).join(", ")}
                    </span>
                    <span className="text-xs text-muted">
                      {dataCurta(v.created_at)}{v.customer_name ? ` · ${v.customer_name}` : ""}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="font-bold">{brl(v.total)}</span>
                    <span className="rounded-full bg-soft px-2.5 py-0.5 text-[11px] font-bold text-deep">
                      {FORMAS_PAGAMENTO[v.payment_method]}{v.installments > 1 ? ` ${v.installments}x` : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <div className="cartao flex flex-col gap-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[17px] font-bold">Caderninho</h2>
              <span className="text-xl font-bold text-deep">{brl(totalReceber)}</span>
            </div>
            {atrasadas > 0 && (
              <p className="rounded-xl bg-[#FFF1D6] px-3 py-2 text-xs font-semibold text-[#7A4A00]">
                {atrasadas} {atrasadas === 1 ? "parcela atrasada" : "parcelas atrasadas"}
              </p>
            )}
            {listaPendentes.length === 0 && <p className="text-sm text-muted">Ninguém devendo. Que beleza!</p>}
            {listaPendentes.slice(0, 4).map((p) => {
              const st = statusDaParcela(p, hoje);
              return (
                <div key={p.id} className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-soft text-xs font-bold text-deep">
                    {iniciais(nomeDe(p))}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold">{nomeDe(p)}</span>
                    <span className={`text-xs ${st === "atrasada" ? "font-bold text-[#9A3412]" : "text-muted"}`}>
                      {p.total_installments > 1 ? `${p.number}/${p.total_installments} · ` : ""}
                      {st === "atrasada" ? "venceu" : "vence"} {dataCurta(p.due_on)}
                    </span>
                  </span>
                  <form action={receberParcela.bind(null, p.id)} className="flex items-center gap-2">
                    <span className="text-sm font-bold">{brl(p.amount)}</span>
                    <button className="h-9 rounded-full bg-soft px-3 text-xs font-bold text-deep">Recebi</button>
                  </form>
                </div>
              );
            })}
            <Link href="/painel/caderninho" className="btn-secundario h-11 text-sm">Abrir o caderninho</Link>
          </div>
          <div className="flex flex-col gap-3 rounded-[28px] bg-soft p-6">
            <h2 className="text-[17px] font-bold">Mais vendidas</h2>
            {maisVendidas.length === 0 && <p className="text-sm text-muted">Aparece aqui depois das primeiras vendas.</p>}
            {maisVendidas.map(([nome, qtd]) => (
              <div key={nome} className="flex justify-between gap-3 text-sm">
                <span className="truncate">{nome}</span>
                <strong>{qtd}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
