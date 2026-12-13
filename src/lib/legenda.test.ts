import { describe, expect, it } from "vitest";
import { legendaDaPeca } from "./legenda";

describe("legendaDaPeca", () => {
  const peca = {
    name: "Conjunto Renda Rosé",
    price: 89.9,
    product_variants: [
      { size: "44", stock: 0 },
      { size: "42", stock: 1 },
      { size: "40", stock: 2 },
    ],
  };

  it("lista só os tamanhos com estoque, em ordem", () => {
    const texto = legendaDaPeca(peca, "Boutique Rosé", "https://sacolinha.app/boutique-rose");
    expect(texto.split("\n")).toEqual([
      "✨ *Novidade na Boutique Rosé*",
      "",
      "*Conjunto Renda Rosé*",
      "Tamanhos: 40 · 42",
      "💕 R$ 89,90",
      "",
      "Quer a sua? Me chama no privado ou veja aqui: https://sacolinha.app/boutique-rose",
    ]);
  });

  it("tira a linha de tamanhos quando nada tem estoque", () => {
    const texto = legendaDaPeca({ ...peca, product_variants: [] }, "Loja", "link");
    expect(texto).not.toContain("Tamanhos");
  });
});
