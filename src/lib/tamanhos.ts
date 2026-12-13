/** Ordena tamanhos: PP, P, M, G, GG, XG… e números. */
export function ordenarTamanhos<T extends { size: string }>(lista: T[]) {
  const ordem = ["PP", "P", "M", "G", "GG", "XG", "XGG", "EG", "U", "ÚNICO"];
  return [...lista].sort((a, b) => {
    const ia = ordem.indexOf(a.size.toUpperCase());
    const ib = ordem.indexOf(b.size.toUpperCase());
    if (ia >= 0 && ib >= 0) return ia - ib;
    return a.size.localeCompare(b.size, "pt-BR", { numeric: true });
  });
}
