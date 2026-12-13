import { describe, expect, it } from "vitest";
import { conteudoDaLoja, partesDoTitulo, SECOES_PADRAO, TEXTOS_PADRAO, VANTAGENS_PADRAO } from "./conteudo";

describe("conteudoDaLoja", () => {
  it("usa os textos padrão quando a loja não escreveu nada", () => {
    const c = conteudoDaLoja({});
    expect(c.highlight_title).toBe(TEXTOS_PADRAO.highlight_title);
    expect(c.top_notice).toBe(TEXTOS_PADRAO.top_notice);
    expect(c.about_text).toBe("");
    expect(c.benefits).toEqual(VANTAGENS_PADRAO);
    expect(c.sections.map((s) => s.id)).toEqual(SECOES_PADRAO.map((s) => s.id));
  });

  it("usa o texto da loja e ignora texto só com espaços", () => {
    const c = conteudoDaLoja({ highlight_title: "  Promo *de Natal*  ", highlight_label: "   " });
    expect(c.highlight_title).toBe("Promo *de Natal*");
    expect(c.highlight_label).toBe(TEXTOS_PADRAO.highlight_label);
  });

  it("aceita faixa do topo vazia (sem faixa)", () => {
    expect(conteudoDaLoja({ top_notice: "" }).top_notice).toBe("");
  });

  it("deixa a grade de produtos sempre primeiro e visível, e completa as seções que faltam", () => {
    const c = conteudoDaLoja({
      sections: [
        { id: "contact", visible: false },
        { id: "new_arrivals", visible: false },
      ],
    });
    expect(c.sections[0]).toEqual({ id: "new_arrivals", visible: true });
    expect(c.sections[1]).toEqual({ id: "contact", visible: false });
    expect(c.sections.map((s) => s.id).sort()).toEqual(["about", "benefits", "contact", "highlight", "new_arrivals"]);
  });

  it("guarda no máximo 4 vantagens e tira as sem título", () => {
    const benefits = [1, 2, 3, 4, 5].map((n) => ({ title: `V${n}`, text: "" }));
    expect(conteudoDaLoja({ benefits: [{ title: " ", text: "x" }, ...benefits] }).benefits.map((b) => b.title)).toEqual([
      "V1",
      "V2",
      "V3",
      "V4",
    ]);
  });
});

describe("partesDoTitulo", () => {
  it("separa o que está entre asteriscos", () => {
    expect(partesDoTitulo("Novidades *da sacola*")).toEqual([
      { destaque: false, texto: "Novidades " },
      { destaque: true, texto: "da sacola" },
    ]);
  });
});
