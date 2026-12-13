export type Category = "sets" | "bras" | "panties" | "bodysuits" | "nightgowns" | "other";

export const CATEGORIES: { id: Category; nome: string }[] = [
  { id: "sets", nome: "Conjuntos" },
  { id: "bras", nome: "Sutiãs" },
  { id: "panties", nome: "Calcinhas" },
  { id: "bodysuits", nome: "Bodies" },
  { id: "nightgowns", nome: "Camisolas" },
  { id: "other", nome: "Outros" },
];

export function nomeCategoria(id: string) {
  return CATEGORIES.find((c) => c.id === id)?.nome ?? "Outros";
}

export type Theme = "rose" | "lilac" | "peach" | "sage";
export type Font = "elegant" | "romantic" | "modern";
export type PhotoShape = "arch" | "soft" | "square";

export type Store = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  city: string | null;
  whatsapp: string | null;
  theme: string;
  font: string;
  photo_shape: string;
  logo_url: string | null;
  cover_url: string | null;
  wa_instance?: string | null;
  wa_group_id?: string | null;
  wa_group_name?: string | null;
  reminders_enabled?: boolean;
  reminder_days_before?: number;
  reminder_repeat_days?: number;
  reminder_max_overdue?: number;
  reminder_message?: string | null;
  pix_key?: string | null;
  custom_color?: string | null;
  top_notice?: string | null;
  highlight_label?: string | null;
  highlight_title?: string | null;
  highlight_text?: string | null;
  highlight_button?: string | null;
  new_arrivals_title?: string | null;
  about_title?: string | null;
  about_text?: string | null;
  contact_text?: string | null;
  benefits?: Benefit[] | null;
  sections?: Section[] | null;
  instagram?: string | null;
  tiktok?: string | null;
};

export type SaleItemSummary = { product_name: string; size: string; quantity: number };

export type Installment = {
  id: string;
  sale_id: string;
  number: number;
  total_installments: number;
  amount: number;
  due_on: string;
  paid_at: string | null;
  reminders_sent: number;
  last_reminder_on: string | null;
  sales?: {
    customer_name: string | null;
    customer_whatsapp: string | null;
    auto_reminders: boolean;
    created_at: string;
    sale_items?: SaleItemSummary[];
  } | null;
};

export type ConsignmentStatus = "open" | "closed";

export type Consignment = {
  id: string;
  store_id: string;
  name: string;
  received_on: string;
  return_by: string;
  profit_percent: number;
  status: ConsignmentStatus;
  supplier_id?: string | null;
};

export type Variant = {
  id: string;
  product_id: string;
  size: string;
  barcode: string | null;
  stock: number;
  sold: number;
};

export type Product = {
  id: string;
  store_id: string;
  consignment_id: string | null;
  name: string;
  category: Category;
  description: string | null;
  color: string | null;
  price: number;
  photos: string[];
  visible: boolean;
  announced_at: string | null;
  created_at: string;
  product_variants?: Variant[];
};

/** "tab" é o Caderninho (venda a prazo em parcelas) */
export type PaymentMethod = "pix" | "card" | "cash" | "tab";

export type Sale = {
  id: string;
  total: number;
  profit: number;
  payment_method: PaymentMethod;
  installments: number;
  customer_name: string | null;
  customer_whatsapp?: string | null;
  auto_reminders?: boolean;
  paid: boolean;
  created_at: string;
  sale_items?: SaleItemSummary[];
};

/** Colunas da loja que a vitrine pública pode ler (o anon não tem acesso às colunas de WhatsApp). */
export const PUBLIC_STORE_COLUMNS =
  "id, owner_id, name, slug, city, whatsapp, theme, font, photo_shape, logo_url, cover_url, " +
  "custom_color, top_notice, highlight_label, highlight_title, highlight_text, highlight_button, " +
  "new_arrivals_title, about_title, about_text, contact_text, benefits, sections, instagram, tiktok";

export type Supplier = {
  id: string;
  name: string;
  profit_percent: number;
  term_days: number;
};

/** Sacola aberta com o nome da empresa (para listas e seletores). */
export type ConsignmentWithSupplier = Consignment & { suppliers?: { name: string } | null };

export type SectionId = "highlight" | "benefits" | "new_arrivals" | "about" | "contact";
export type Section = { id: SectionId; visible: boolean };
export type Benefit = { title: string; text: string };

/** "Sacola de Novembro · Lingerie Bella" */
export function nomeDaSacola(s: ConsignmentWithSupplier) {
  return s.suppliers?.name ? `${s.name} · ${s.suppliers.name}` : s.name;
}
