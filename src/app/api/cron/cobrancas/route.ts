import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/shared/db/database.types";
import { CONFIG_OK, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/config";
import { hojeBrasil, montarMensagem } from "@/lib/cobranca";
import * as evo from "@/lib/evolution";

/*
 * Cobrança automática do Caderninho.
 * A Vercel chama esta rota uma vez por dia (vercel.json → crons) com
 * "Authorization: Bearer <CRON_SECRET>". O mesmo segredo libera, no banco,
 * as funções reminders_due_today e record_reminder (o banco guarda só o hash).
 */

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MAX_POR_EXECUCAO = 40;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));


export async function GET(request: NextRequest) {
  const segredo = process.env.CRON_SECRET?.trim();
  if (!segredo || request.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  }
  if (!CONFIG_OK) return NextResponse.json({ ok: true, aviso: "Supabase não configurado (modo demonstração)" });
  if (!evo.evolutionConfigurada) return NextResponse.json({ ok: true, aviso: "Evolution API não configurada: nada enviado" });

  const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("reminders_due_today", { p_secret: segredo });
  if (error) {
    console.error("[cobrancas] erro ao buscar", error.message);
    return NextResponse.json({ erro: "falha ao buscar cobranças" }, { status: 500 });
  }

  const lista = (data ?? []).slice(0, MAX_POR_EXECUCAO);
  const hoje = hojeBrasil();
  const instanciasFora = new Set<string>();
  let enviadas = 0;
  let falhas = 0;

  for (const c of lista) {
    if (instanciasFora.has(c.wa_instance)) continue;
    // WhatsApp da loja desconectado: pula todas as cobranças dela nesta execução
    const estado = await evo.estadoConexao(c.wa_instance).catch(() => "close" as const);
    if (estado !== "open") {
      instanciasFora.add(c.wa_instance);
      continue;
    }
    const texto = montarMensagem(
      c.message_template,
      {
        nome: c.customer_name,
        loja: c.store_name,
        numero: c.number,
        total: c.total_installments,
        valor: Number(c.amount),
        venceEm: c.due_on,
        chavePix: c.pix_key,
      },
      hoje,
    );
    try {
      await evo.enviarTexto(c.wa_instance, c.customer_whatsapp, texto);
      await supabase.rpc("record_reminder", { p_secret: segredo, p_installment: c.installment_id, p_kind: c.kind });
      enviadas++;
    } catch (e) {
      falhas++;
      console.error("[cobrancas] falha ao enviar", c.installment_id, (e as Error).message);
    }
    // intervalo entre mensagens para o envio parecer humano
    await espera(3000 + Math.random() * 4000);
  }

  return NextResponse.json({
    ok: true,
    hoje,
    encontradas: data?.length ?? 0,
    enviadas,
    falhas,
    lojas_desconectadas: instanciasFora.size,
  });
}
