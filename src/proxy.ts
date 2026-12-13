import type { NextRequest } from "next/server";
import { updateSession } from "@/shared/db/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/painel/:path*", "/login", "/cadastro", "/auth/:path*"],
};
