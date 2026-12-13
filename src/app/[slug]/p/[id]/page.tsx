import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLojaPublica, getProdutoPublico, ordenarTamanhos } from "@/lib/vitrine";
import { estiloDoTema, fonteDaLoja, formatoDaLoja } from "@/lib/temas";
import { nomeCategoria } from "@/lib/tipos";
import { brl } from "@/lib/formatar";
import { IconeVoltar } from "@/components/icones";
import { CabecalhoLoja, RodapeLoja } from "../../cabecalho";
import { EscolhaPeca, Galeria } from "./escolha";

export async function generateMetadata({ params }: PageProps<"/[slug]/p/[id]">): Promise<Metadata> {
  const { slug, id } = await params;
  const loja = await getLojaPublica(slug);
  const produto = loja ? await getProdutoPublico(loja.id, id) : null;
  if (!loja || !produto) return { title: "Peça não encontrada" };
  return {
    title: { absolute: `${produto.name} · ${loja.name}` },
    description: `${produto.name} por ${brl(produto.price)}. Chame no WhatsApp.`,
    openGraph: { title: `${produto.name} · ${brl(produto.price)}`, images: produto.photos.slice(0, 1) },
  };
}

export default async function ProdutoPage({ params }: PageProps<"/[slug]/p/[id]">) {
  const { slug, id } = await params;
  const loja = await getLojaPublica(slug);
  if (!loja) notFound();
  const produto = await getProdutoPublico(loja.id, id);
  if (!produto) notFound();

  const fonte = fonteDaLoja(loja.font);
  const tamanhos = ordenarTamanhos(produto.product_variants ?? []).map((v) => ({ tamanho: v.size, disponivel: v.stock > 0 }));

  return (
    <div style={estiloDoTema(loja.theme, loja.custom_color)} className="min-h-screen bg-blush text-ink">
      <CabecalhoLoja loja={loja}>
        <Link href={`/${loja.slug}`} className="flex items-center gap-2 py-2.5 font-semibold text-deep">
          <IconeVoltar tamanho={18} /> Voltar para a vitrine
        </Link>
      </CabecalhoLoja>

      <main className="mx-auto flex max-w-[1240px] flex-wrap gap-12 px-6">
        <Galeria fotos={produto.photos} categoria={produto.category} nome={produto.name} formato={formatoDaLoja(loja.photo_shape).foto} />

        <section className="flex min-w-0 flex-[1_1_380px] flex-col gap-5 pt-2">
          <div className="flex flex-col gap-2">
            <span className="text-[13px] tracking-[0.08em] text-muted uppercase">{nomeCategoria(produto.category)}</span>
            <h1 className={`text-4xl leading-tight not-italic sm:text-5xl ${fonte}`}>{produto.name}</h1>
            <div className="mt-1 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold text-deep">{brl(produto.price)}</span>
              <span className="text-sm text-muted">Pix, cartão ou combinado</span>
            </div>
          </div>
          {produto.color && <p className="text-sm"><strong>Cor:</strong> {produto.color}</p>}
          <EscolhaPeca
            tamanhos={tamanhos}
            whatsapp={loja.whatsapp}
            nome={produto.name}
            preco={brl(produto.price)}
            caminho={`/${loja.slug}/p/${produto.id}`}
          />
          {produto.description && <p className="leading-relaxed whitespace-pre-line text-muted">{produto.description}</p>}
        </section>
      </main>

      <RodapeLoja loja={loja} />
    </div>
  );
}
