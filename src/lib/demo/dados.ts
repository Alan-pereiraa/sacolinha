/* Dados de exemplo do modo demonstração (sem Supabase). */

const id = (n: number) => `0d3a1c2e-5ac0-4000-8000-${String(n).padStart(12, "0")}`;

/** Código EAN-13 válido a partir de 12 dígitos. */
function ean13(base12: string) {
  const soma = base12.split("").reduce((a, d, i) => a + Number(d) * (i % 2 ? 3 : 1), 0);
  return base12 + ((10 - (soma % 10)) % 10);
}

export const DEMO_USER = {
  id: id(1),
  email: "demo@sacolinha.app",
  user_metadata: { full_name: "Marina" },
};

export const LOJA_ID = id(2);
export const SACOLA_ID = id(3);
export const SACOLA2_ID = id(4);
const EMPRESA1 = id(5);
const EMPRESA2 = id(6);

type Linha = Record<string, unknown>;

export function dadosIniciais(): Record<string, Linha[]> {
  const agora = new Date();
  const diasAtras = (d: number) => new Date(agora.getTime() - d * 86_400_000).toISOString();

  const produtos: [string, string, number, string, [string, number, number][]][] = [
    ["Conjunto Renda Rosé", "sets", 89.9, "Renda macia, bojo leve sem aro e calcinha com cós em renda.", [["40", 1, 1], ["42", 1, 2], ["44", 0, 1], ["46", 2, 0]]],
    ["Sutiã Push-up Delicate", "bras", 59.9, "Bojo com efeito push-up e alças reguláveis.", [["40", 2, 0], ["42", 1, 1], ["44", 1, 1]]],
    ["Calcinha Fio Renda", "panties", 24.9, "Renda delicada e elástico que não marca.", [["P", 3, 2], ["M", 2, 4], ["G", 2, 2], ["GG", 0, 1]]],
    ["Body Rendado Noite", "bodysuits", 99.9, "Body todo em renda com fechamento em colchetes.", [["P", 1, 0], ["M", 0, 1]]],
    ["Camisola Cetim Blush", "nightgowns", 79.9, "Cetim leve com alças finas e acabamento em renda.", [["M", 1, 1], ["G", 1, 0]]],
    ["Calcinha Cintura Alta", "panties", 29.9, "Microfibra com cintura alta e toque gelado.", [["M", 2, 1], ["G", 2, 0], ["GG", 1, 1]]],
    ["Conjunto Tule Bordado", "sets", 109.9, "Tule transparente com bordado floral.", [["42", 1, 0], ["44", 1, 1]]],
    ["Body Cavado Liso", "bodysuits", 84.9, "Liso, cavado e confortável para o dia a dia.", [["P", 1, 0], ["M", 1, 0], ["G", 1, 0]]],
  ];

  const linhasProdutos: Linha[] = [];
  const linhasVariantes: Linha[] = [];
  let n = 100;
  produtos.forEach(([name, category, price, description, tams], i) => {
    const pid = id(10 + i);
    linhasProdutos.push({
      id: pid, store_id: LOJA_ID, consignment_id: i >= 6 ? SACOLA2_ID : SACOLA_ID, name, category, price, description,
      color: "Rosé", photos: [], visible: true, announced_at: i < 3 ? diasAtras(5) : null,
      created_at: diasAtras(14 - i),
    });
    tams.forEach(([size, stock, sold]) => {
      linhasVariantes.push({
        id: id(n), product_id: pid, store_id: LOJA_ID, size, stock, sold,
        barcode: ean13(`789123${String(n).padStart(6, "0")}`),
      });
      n++;
    });
  });

  const hojeISO = (d: number) => new Date(agora.getTime() + d * 86_400_000).toISOString().slice(0, 10);
  const venda = (k: number, dias: number, forma: string, total: number, itens: [string, string][], cliente: string | null = null, whats: string | null = null, parcelasVenc: number[] = []) => ({
    venda: {
      id: id(300 + k), store_id: LOJA_ID, consignment_id: SACOLA_ID, total, profit: Math.round(total * 30) / 100, payment_method: forma,
      installments: Math.max(1, parcelasVenc.length), customer_name: cliente, customer_whatsapp: whats, auto_reminders: Boolean(whats),
      paid: forma !== "tab", created_at: diasAtras(dias),
    },
    itens: itens.map(([product_name, size], j) => ({
      id: id(400 + k * 10 + j), sale_id: id(300 + k), variant_id: null, product_name, size, price: total / itens.length, quantity: 1,
      consignment_id: SACOLA_ID, profit: Math.round((total / itens.length) * 30) / 100,
    })),
    parcelas: parcelasVenc.map((venc, j) => ({
      id: id(600 + k * 10 + j), store_id: LOJA_ID, sale_id: id(300 + k), number: j + 1, total_installments: parcelasVenc.length,
      amount: Math.round((total / parcelasVenc.length) * 100) / 100, due_on: hojeISO(venc),
      paid_at: venc < -20 ? diasAtras(-venc - 25) : null, reminders_sent: venc < 0 ? 1 : 0, overdue_reminders_sent: venc < 0 ? 1 : 0,
      last_reminder_on: venc < 0 ? hojeISO(venc) : null, created_at: diasAtras(dias),
    })),
  });
  const vendas = [
    venda(1, 0, "pix", 89.9, [["Conjunto Renda Rosé", "42"]]),
    venda(2, 1, "card", 74.7, [["Calcinha Fio Renda", "M"], ["Calcinha Fio Renda", "M"], ["Calcinha Fio Renda", "P"]]),
    venda(3, 2, "tab", 99.9, [["Body Rendado Noite", "M"]], "Juliana Costa", "5542999991111", [-3, 28, 58]),
    venda(4, 3, "cash", 79.9, [["Camisola Cetim Blush", "M"]]),
    venda(5, 4, "tab", 59.9, [["Sutiã Push-up Delicate", "44"]], "Patrícia do salão", "5542999992222", [1]),
    venda(6, 6, "pix", 119.6, [["Calcinha Cintura Alta", "M"], ["Calcinha Fio Renda", "G"], ["Sutiã Push-up Delicate", "42"]]),
    venda(7, 9, "tab", 109.9, [["Conjunto Tule Bordado", "44"]], "Larissa Ramos", null, [12, 46]),
  ];

  return {
    stores: [{
      id: LOJA_ID, owner_id: DEMO_USER.id, name: "Boutique Rosé", slug: "boutique-rose", city: "Guarapuava, PR",
      whatsapp: "5542999990000", theme: "rose", font: "elegant", photo_shape: "arch", logo_url: null, cover_url: null,
      wa_instance: null, wa_group_id: null, wa_group_name: null, created_at: diasAtras(20),
      reminders_enabled: true, reminder_days_before: 1, reminder_repeat_days: 3, reminder_max_overdue: 3,
      reminder_message: null, pix_key: "boutiquerose@email.com",
      custom_color: null, top_notice: null, highlight_label: null, highlight_title: null, highlight_text: null,
      highlight_button: null, new_arrivals_title: null, about_title: null,
      about_text: "Revendo lingerie há 3 anos aqui em Guarapuava. Atendo pelo WhatsApp, separo as peças e entrego em casa.",
      contact_text: null, benefits: null, sections: null, instagram: "boutiquerose", tiktok: null,
    }],
    suppliers: [
      { id: EMPRESA1, store_id: LOJA_ID, name: "Lingerie Bella", profit_percent: 30, term_days: 60, created_at: diasAtras(20) },
      { id: EMPRESA2, store_id: LOJA_ID, name: "Flor de Renda", profit_percent: 35, term_days: 45, created_at: diasAtras(8) },
    ],
    consignments: [{
      id: SACOLA2_ID, store_id: LOJA_ID, supplier_id: EMPRESA2, name: "Sacola de Novembro", received_on: diasAtras(8).slice(0, 10),
      return_by: new Date(agora.getTime() + 37 * 86_400_000).toISOString().slice(0, 10),
      profit_percent: 35, status: "open", closed_at: null, created_at: diasAtras(8),
    }, {
      id: SACOLA_ID, store_id: LOJA_ID, supplier_id: EMPRESA1, name: "Sacola de Novembro", received_on: diasAtras(14).slice(0, 10),
      return_by: new Date(agora.getTime() + 46 * 86_400_000).toISOString().slice(0, 10),
      profit_percent: 30, status: "open", closed_at: null, created_at: diasAtras(14),
    }],
    products: linhasProdutos,
    product_variants: linhasVariantes,
    sales: vendas.map((v) => v.venda),
    sale_items: vendas.flatMap((v) => v.itens),
    installments: vendas.flatMap((v) => v.parcelas),
  };
}
