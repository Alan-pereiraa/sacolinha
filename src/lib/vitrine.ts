import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/shared/db/public";
import { PUBLIC_STORE_COLUMNS, type Product, type Store } from "@/lib/tipos";
import { CONFIG_OK, MODO_DEMO } from "@/lib/config";
import { POR_PAGINA, tagLoja, tagProdutos } from "@/lib/cache";

/*
 * Dados da vitrine pública, com cache no servidor.
 * Ficam guardados até a dona mudar algo (as ações do painel limpam a etiqueta) e,
 * por segurança, no máximo 10 minutos.
 */
const DEZ_MINUTOS = 600;
const PRODUCT_COLUMNS = "id, name, category, price, photos, color, description, created_at";

export const getLojaPublica = cache((slug: string) => {
  if (!MODO_DEMO && !CONFIG_OK) return Promise.resolve(null);
  const s = slug.toLowerCase();
  return unstable_cache(
    async () => {
      const { data } = await createPublicClient().from("stores").select(PUBLIC_STORE_COLUMNS).eq("slug", s).maybeSingle();
      return (data as unknown as Store | null) ?? null;
    },
    ["loja-publica", s],
    { tags: [tagLoja(s)], revalidate: DEZ_MINUTOS },
  )();
});

/** Resumo leve de todas as peças à venda (sem fotos): categorias, total e datas. */
export const getResumoVitrine = cache((lojaId: string) =>
  unstable_cache(
    async () => {
      const { data } = await createPublicClient()
        .from("products")
        .select("id, category, created_at, product_variants!inner(stock)")
        .eq("store_id", lojaId)
        .eq("visible", true)
        .gt("product_variants.stock", 0)
        .order("created_at", { ascending: false });
      return ((data ?? []) as { id: string; category: string; created_at: string; product_variants: { stock: number }[] }[])
        .filter((p) => p.product_variants.some((v) => v.stock > 0))
        .map(({ id, category, created_at }) => ({ id, category, created_at }));
    },
    ["vitrine-resumo", lojaId],
    { tags: [tagProdutos(lojaId)], revalidate: DEZ_MINUTOS },
  )(),
);

export type ResumoVitrine = Awaited<ReturnType<typeof getResumoVitrine>>;

/** Busca sem acento e sem diferença de maiúsculas. */
export const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Uma página de peças à venda, filtrada por categoria e busca. */
export const getVitrinePagina = cache(
  (lojaId: string, categoria: string | null, busca: string, pagina: number) =>
    unstable_cache(
      async () => {
        const inicio = (pagina - 1) * POR_PAGINA;

        if (MODO_DEMO) {
          // Demonstração: filtra na memória
          const { data } = await createPublicClient()
            .from("products")
            .select(`${PRODUCT_COLUMNS}, product_variants(id, size, stock)`)
            .eq("store_id", lojaId)
            .eq("visible", true)
            .order("created_at", { ascending: false });
          const termo = normalizar(busca);
          const todos = ((data ?? []) as unknown as Product[])
            .map((p) => ({ ...p, product_variants: (p.product_variants ?? []).filter((v) => v.stock > 0) }))
            .filter((p) => p.product_variants.length > 0)
            .filter((p) => !categoria || p.category === categoria)
            .filter((p) => !termo || normalizar(`${p.name} ${p.color ?? ""} ${p.description ?? ""}`).includes(termo));
          return { produtos: todos.slice(inicio, inicio + POR_PAGINA), total: todos.length };
        }

        // Só os tamanhos com estoque vêm junto (e só peças que têm algum)
        let q = createPublicClient()
          .from("products")
          .select(`${PRODUCT_COLUMNS}, product_variants!inner(id, size, stock)`, { count: "exact" })
          .eq("store_id", lojaId)
          .eq("visible", true)
          .gt("product_variants.stock", 0);
        if (categoria) q = q.eq("category", categoria);
        const termo = busca.replace(/[,()*%"\\:]/g, " ").trim();
        if (termo) q = q.or(`name.ilike.*${termo}*,color.ilike.*${termo}*,description.ilike.*${termo}*`);
        const { data, count } = await q.order("created_at", { ascending: false }).range(inicio, inicio + POR_PAGINA - 1);
        return { produtos: (data ?? []) as unknown as Product[], total: count ?? 0 };
      },
      ["vitrine-pagina", lojaId, categoria ?? "", busca, String(pagina)],
      { tags: [tagProdutos(lojaId)], revalidate: DEZ_MINUTOS },
    )(),
);

export const getProdutoPublico = cache((lojaId: string, id: string) =>
  unstable_cache(
    async () => {
      const { data } = await createPublicClient()
        .from("products")
        .select(`${PRODUCT_COLUMNS}, product_variants(id, size, stock)`)
        .eq("store_id", lojaId)
        .eq("id", id)
        .eq("visible", true)
        .maybeSingle();
      return (data as unknown as Product | null) ?? null;
    },
    ["produto-publico", lojaId, id],
    { tags: [tagProdutos(lojaId)], revalidate: DEZ_MINUTOS },
  )(),
);

export { ordenarTamanhos } from "@/lib/tamanhos";
