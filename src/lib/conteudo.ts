/* Textos e seções da vitrine: o que a loja editou, com os textos padrão como reserva. */
import type { Benefit, Section, SectionId, Store } from "@/lib/tipos";

export const SECOES_INFO: Record<SectionId, { nome: string; descricao: string }> = {
  highlight: { nome: "Destaque", descricao: "Faixa de promoção logo abaixo do perfil" },
  benefits: { nome: "Vantagens", descricao: "Até 4 motivos para comprar com você" },
  new_arrivals: { nome: "Produtos", descricao: "Sempre logo abaixo do perfil" },
  about: { nome: "Sobre mim", descricao: "Um texto contando quem você é" },
  contact: { nome: "Chamar no WhatsApp", descricao: "Faixa final com o botão de contato" },
};

export const SECOES_PADRAO: Section[] = [
  { id: "new_arrivals", visible: true },
  { id: "highlight", visible: true },
  { id: "benefits", visible: true },
  { id: "about", visible: false },
  { id: "contact", visible: true },
];

export const VANTAGENS_PADRAO: Benefit[] = [
  { title: "Atendimento no WhatsApp", text: "Tire dúvidas e reserve na hora" },
  { title: "Entrega combinada", text: "Dia e local que ficar bom" },
  { title: "Pague como preferir", text: "Pix, cartão ou no caderninho" },
  { title: "Novidades sempre", text: "Produtos novos a cada sacola" },
];

/** Textos padrão, com as mesmas chaves das colunas da tabela stores. */
export const TEXTOS_PADRAO = {
  top_notice: "Entrega combinada · Pix, cartão ou no caderninho",
  highlight_label: "Coleção nova",
  highlight_title: "Novidades escolhidas *pra você*",
  highlight_text: "Escolha seus produtos, me chama no WhatsApp e eu separo pra você. Atendimento rápido e com carinho.",
  highlight_button: "Ver a coleção",
  new_arrivals_title: "Novidades *da sacola*",
  about_title: "Prazer, *eu sou a dona*",
  about_text: "",
  contact_text: "Ficou com alguma dúvida? *Me chama* que eu te ajudo a escolher.",
};

export type Conteudo = typeof TEXTOS_PADRAO & { benefits: Benefit[]; sections: Section[] };

/** Junta o que a loja escreveu com os textos padrão e garante todas as seções na lista. */
export function conteudoDaLoja(loja: Partial<Store>): Conteudo {
  const texto = (k: keyof typeof TEXTOS_PADRAO) => {
    const v = loja[k];
    return typeof v === "string" && v.trim() ? v.trim() : TEXTOS_PADRAO[k];
  };
  const salvas = Array.isArray(loja.sections) ? loja.sections.filter((s) => s && s.id in SECOES_INFO) : [];
  const todas = [...salvas, ...SECOES_PADRAO.filter((p) => !salvas.some((s) => s.id === p.id))];
  // A grade de produtos vem sempre logo depois do perfil, e sempre visível
  const sections: Section[] = [{ id: "new_arrivals", visible: true }, ...todas.filter((s) => s.id !== "new_arrivals")];
  const benefits = Array.isArray(loja.benefits)
    ? loja.benefits.filter((v) => v && v.title?.trim()).slice(0, 4)
    : VANTAGENS_PADRAO;
  return {
    top_notice: typeof loja.top_notice === "string" ? loja.top_notice.trim() : TEXTOS_PADRAO.top_notice,
    highlight_label: texto("highlight_label"),
    highlight_title: texto("highlight_title"),
    highlight_text: texto("highlight_text"),
    highlight_button: texto("highlight_button"),
    new_arrivals_title: texto("new_arrivals_title"),
    about_title: texto("about_title"),
    about_text: typeof loja.about_text === "string" ? loja.about_text.trim() : "",
    contact_text: texto("contact_text"),
    benefits,
    sections,
  };
}

/**
 * Divide um título em partes normais e em destaque (o que está entre *asteriscos*
 * aparece em itálico na cor da loja).
 */
export function partesDoTitulo(texto: string) {
  return texto.split(/(\*[^*]+\*)/g).filter(Boolean).map((t) =>
    t.startsWith("*") && t.endsWith("*") ? { destaque: true, texto: t.slice(1, -1) } : { destaque: false, texto: t },
  );
}
