import { describe, expect, it } from "vitest";
import { diasEntre, hojeBrasil, linkCobranca, MENSAGEM_PADRAO, montarMensagem, situacaoDaParcela, statusDaParcela } from "./cobranca";

const HOJE = "2026-12-13";

describe("hojeBrasil", () => {
  it("usa o fuso de Brasília", () => {
    // 02:00 em UTC ainda é o dia anterior em Brasília (UTC-3)
    expect(hojeBrasil(new Date("2026-12-14T02:00:00Z"))).toBe("2026-12-13");
  });
});

describe("diasEntre", () => {
  it("conta os dias entre duas datas", () => {
    expect(diasEntre("2026-12-13", "2026-12-20")).toBe(7);
    expect(diasEntre("2026-12-13", "2026-12-10")).toBe(-3);
    expect(diasEntre("2026-12-31", "2027-01-01")).toBe(1);
  });
});

describe("situacaoDaParcela", () => {
  it.each([
    ["2026-12-13", "vence hoje"],
    ["2026-12-14", "vence amanhã"],
    ["2026-12-20", "vence em 20/12"],
    ["2026-12-10", "venceu em 10/12"],
  ])("%s → %s", (vence, texto) => {
    expect(situacaoDaParcela(vence, HOJE)).toBe(texto);
  });
});

describe("statusDaParcela", () => {
  it.each([
    [{ due_on: "2026-12-01", paid_at: "2026-12-02T10:00:00Z" }, "paga"],
    [{ due_on: "2026-12-12", paid_at: null }, "atrasada"],
    [{ due_on: "2026-12-13", paid_at: null }, "hoje"],
    [{ due_on: "2026-12-20", paid_at: null }, "proxima"],
    [{ due_on: "2026-12-21", paid_at: null }, "futura"],
  ] as const)("%o → %s", (parcela, status) => {
    expect(statusDaParcela(parcela, HOJE)).toBe(status);
  });
});

describe("montarMensagem", () => {
  const dados = { nome: "Juliana Costa", loja: "Boutique Rosé", numero: 2, total: 3, valor: 33.3, venceEm: "2026-12-14" };

  it("preenche o modelo padrão com o primeiro nome, a parcela e o valor", () => {
    const texto = montarMensagem(null, dados, HOJE);
    expect(texto).toContain("Oi, Juliana!");
    expect(texto).toContain("na Boutique Rosé");
    expect(texto).toContain("parcela 2/3 de R$ 33,30, que vence amanhã.");
    expect(texto).not.toContain("{");
  });

  it("inclui a chave Pix quando a loja tem uma", () => {
    expect(montarMensagem(null, { ...dados, chavePix: " pix@loja.com " }, HOJE)).toContain("o Pix é: pix@loja.com.");
  });

  it("usa 'única' para parcela única e aceita modelo próprio", () => {
    const texto = montarMensagem("{nome}, sua parcela {parcela} vence em {vencimento}{pix}.", { ...dados, total: 1 }, HOJE);
    expect(texto).toBe("Juliana, sua parcela única vence em 14/12/2026.");
  });

  it("cai no modelo padrão com modelo vazio", () => {
    expect(montarMensagem("   ", dados, HOJE)).toBe(montarMensagem(MENSAGEM_PADRAO, dados, HOJE));
  });
});

describe("linkCobranca", () => {
  it("monta o link do WhatsApp ou devolve null", () => {
    expect(linkCobranca("5542999991111", "Oi")).toBe("https://wa.me/5542999991111?text=Oi");
    expect(linkCobranca(undefined, "Oi")).toBeNull();
  });
});
