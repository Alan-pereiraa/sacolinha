import { describe, expect, it } from "vitest";
import { ordenarTamanhos } from "./tamanhos";

const tamanhos = (...lista: string[]) => lista.map((size) => ({ size }));

describe("ordenarTamanhos", () => {
  it("segue a ordem das letras", () => {
    expect(ordenarTamanhos(tamanhos("G", "PP", "GG", "M", "P")).map((t) => t.size)).toEqual(["PP", "P", "M", "G", "GG"]);
  });
  it("ordena números pelo valor", () => {
    expect(ordenarTamanhos(tamanhos("44", "40", "100", "42")).map((t) => t.size)).toEqual(["40", "42", "44", "100"]);
  });
  it("não muda a lista original", () => {
    const lista = tamanhos("M", "P");
    ordenarTamanhos(lista);
    expect(lista.map((t) => t.size)).toEqual(["M", "P"]);
  });
});
