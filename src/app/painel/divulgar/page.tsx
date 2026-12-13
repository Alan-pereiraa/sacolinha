import type { Metadata } from "next";
import { getMinhaLoja } from "@/lib/loja";
import { evolutionConfigurada } from "@/lib/evolution";
import type { Product } from "@/lib/tipos";
import { PainelDivulgar } from "./painel-divulgar";

export const metadata: Metadata = { title: "Divulgar no WhatsApp" };

export default async function DivulgarPage() {
  const { supabase, loja } = await getMinhaLoja();

  const { data } = await supabase
    .from("products")
    .select("id, name, price, photos, category, announced_at, product_variants(size, stock)")
    .eq("store_id", loja.id)
    .eq("visible", true)
    .order("created_at", { ascending: false })
    .limit(60);
  const produtos = ((data ?? []) as unknown as Product[]).filter((p) => (p.product_variants ?? []).some((v) => v.stock > 0));

  return (
    <>
      <header>
        <h1 className="titulo text-4xl">Divulgar no <span className="italic text-deep">WhatsApp</span></h1>
        <p className="text-muted">Mande as novidades para o grupo das suas clientes, com foto, tamanhos, preço e o link da peça.</p>
      </header>
      {!evolutionConfigurada ? (
        <section className="cartao flex flex-col gap-2">
          <h2 className="font-bold">Falta configurar o servidor do WhatsApp</h2>
          <p className="text-sm text-muted">
            Suba a Evolution API (veja o README, seção “WhatsApp”) e preencha <code>EVOLUTION_API_URL</code> e{" "}
            <code>EVOLUTION_API_KEY</code> no <code>.env.local</code>.
          </p>
        </section>
      ) : (
        <PainelDivulgar
          lojaNome={loja.name}
          lojaSlug={loja.slug}
          site={(process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")}
          temInstancia={Boolean(loja.wa_instance)}
          grupo={loja.wa_group_id ? { id: loja.wa_group_id, nome: loja.wa_group_name ?? "Grupo" } : null}
          produtos={produtos}
        />
      )}
    </>
  );
}
