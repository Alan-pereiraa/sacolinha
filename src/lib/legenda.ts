import { brl } from "@/lib/formatar";
import { ordenarTamanhos } from "@/lib/tamanhos";
import type { Product } from "@/lib/tipos";

/** Texto que acompanha a foto da peça no grupo do WhatsApp. */
export function legendaDaPeca(
  p: Pick<Product, "name" | "price"> & { product_variants?: { size: string; stock: number }[] | null },
  nomeLoja: string,
  link: string,
) {
  const tamanhos = ordenarTamanhos((p.product_variants ?? []).filter((v) => v.stock > 0)).map((v) => v.size);
  return [
    `✨ *Novidade na ${nomeLoja}*`,
    ``,
    `*${p.name}*`,
    tamanhos.length ? `Tamanhos: ${tamanhos.join(" · ")}` : null,
    `💕 ${brl(p.price)}`,
    ``,
    `Quer a sua? Me chama no privado ou veja aqui: ${link}`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}
