import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMinhaLoja, getSacolasAbertas } from "@/lib/loja";
import type { Product } from "@/lib/tipos";
import { excluirProduto } from "../../actions";
import { FormProduto } from "../form-produto";

export const metadata: Metadata = { title: "Editar peça" };

export default async function EditarProdutoPage({ params }: PageProps<"/painel/produtos/[id]">) {
  const { id } = await params;
  const { supabase, loja } = await getMinhaLoja();
  const { data } = await supabase.from("products").select("*, product_variants(*)").eq("id", id).eq("store_id", loja.id).maybeSingle();
  if (!data) notFound();
  const sacolas = await getSacolasAbertas(loja.id);
  const produto = data as Product;
  produto.product_variants?.sort((a, b) => a.size.localeCompare(b.size, "pt-BR", { numeric: true }));

  return (
    <>
      <h1 className="titulo text-4xl">Editar <span className="italic text-deep">{produto.name}</span></h1>
      <FormProduto lojaId={loja.id} produto={produto} sacolas={sacolas} />
      <details className="cartao">
        <summary className="cursor-pointer font-bold text-deep">Excluir peça</summary>
        <form action={excluirProduto.bind(null, produto.id)} className="mt-3 flex flex-col items-start gap-3">
          <p className="text-sm text-muted">Se a peça já teve vendas, ela só é escondida para manter o histórico.</p>
          <button className="btn-primario">Sim, excluir</button>
        </form>
      </details>
    </>
  );
}
