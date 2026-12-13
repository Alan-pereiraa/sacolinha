import { describe, expect, it } from "vitest";
import { brl, dataCurta, FORMAS_PAGAMENTO, iniciais, linkWhatsApp, slugify } from "./formatar";

describe("brl", () => {
  it("formata em reais", () => {
    expect(brl(89.9)).toBe("R$ 89,90");
    expect(brl("1234.5")).toBe("R$ 1.234,50");
  });
  it("trata vazio como zero", () => {
    expect(brl(null)).toBe("R$ 0,00");
    expect(brl(undefined)).toBe("R$ 0,00");
  });
});

describe("dataCurta", () => {
  it("mostra dd/mm/aa", () => {
    expect(dataCurta("2026-12-13")).toBe("13/12/26");
    expect(dataCurta("2026-01-05T10:00:00Z")).toBe("05/01/26");
  });
});

describe("iniciais", () => {
  it("usa a primeira letra dos dois primeiros nomes", () => {
    expect(iniciais("juliana costa ramos")).toBe("JC");
    expect(iniciais("Marina")).toBe("M");
  });
  it("devolve ? sem nome", () => {
    expect(iniciais("   ")).toBe("?");
    expect(iniciais(null)).toBe("?");
  });
});

describe("slugify", () => {
  it("tira acentos, espaços e símbolos", () => {
    expect(slugify("Boutique Rosé!")).toBe("boutique-rose");
    expect(slugify("  --Ação & Cia--  ")).toBe("acao-cia");
  });
  it("corta em 40 caracteres", () => {
    expect(slugify("a".repeat(60))).toHaveLength(40);
  });
});

describe("FORMAS_PAGAMENTO", () => {
  it("tem um rótulo para cada código do banco", () => {
    expect(FORMAS_PAGAMENTO).toEqual({ pix: "Pix", card: "Cartão", cash: "Dinheiro", tab: "Caderninho" });
  });
});

describe("linkWhatsApp", () => {
  it("monta o link wa.me só com dígitos e o texto codificado", () => {
    expect(linkWhatsApp("+55 (42) 99999-0000", "Oi, tudo bem?")).toBe("https://wa.me/5542999990000?text=Oi%2C%20tudo%20bem%3F");
  });
  it("devolve null sem número", () => {
    expect(linkWhatsApp("", "Oi")).toBeNull();
    expect(linkWhatsApp(null, "Oi")).toBeNull();
  });
});
