import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/shared/db/server";
import type { ConsignmentWithSupplier, Store, Supplier } from "@/lib/tipos";
import { CONFIG_OK, MODO_DEMO } from "@/lib/config";

/** Usuária logada + loja dela. Redireciona para /login se não houver sessão. */
export const getMinhaLoja = cache(async () => {
  if (!MODO_DEMO && !CONFIG_OK) redirect("/status");
  const supabase = await createClient();
  // getClaims valida o token sem ida extra ao servidor de autenticação (quando possível)
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");
  const user = {
    id: claims.sub,
    email: (claims.email as string | undefined) ?? null,
    user_metadata: (claims.user_metadata ?? {}) as Record<string, unknown>,
  };

  const { data: loja } = await supabase.from("stores").select("*").eq("owner_id", user.id).maybeSingle();
  if (!loja) redirect("/cadastro?erro=sem-loja");

  return { supabase, user, loja: loja as unknown as Store };
});

/** Sacolas abertas da loja (uma por empresa), com o nome da empresa; a que vence primeiro vem antes. */
export const getSacolasAbertas = cache(async (lojaId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("consignments")
    .select("*, suppliers(name)")
    .eq("store_id", lojaId)
    .eq("status", "open")
    .order("return_by", { ascending: true });
  return ((data ?? []) as unknown as ConsignmentWithSupplier[]).map((s) => ({
    ...s,
    suppliers: Array.isArray(s.suppliers) ? s.suppliers[0] ?? null : s.suppliers ?? null,
  }));
});

/** Empresas (fornecedoras) com quem a revendedora trabalha. */
export const getEmpresas = cache(async (lojaId: string) => {
  const supabase = await createClient();
  const { data } = await supabase.from("suppliers").select("*").eq("store_id", lojaId).order("name");
  return (data ?? []) as Supplier[];
});

