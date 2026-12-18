import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { decider } from "@/lib/auth/acces";
import { supabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

/**
 * Avant chaque page (US-03, ADR-03) : rafraîchit la session Supabase (cookies), pour qu'elle reste ouverte d'une
 * visite à l'autre, puis renvoie vers /connexion sans session, ou sans l'accès « gatcha ».
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, publishableKey } = supabaseEnv();

  const supabase = createServerClient<Database, "gatcha">(url, publishableKey, {
    db: { schema: "gatcha" },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet)
          request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getUser() vérifie la session auprès de Supabase : un cookie falsifié ne suffit pas.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const decision = decider(
    request.nextUrl.pathname,
    request.nextUrl.search,
    user ? { appMetadata: user.app_metadata } : null,
  );
  if (decision.type === "rediriger") {
    const redirection = NextResponse.redirect(
      new URL(decision.vers, request.url),
    );
    // Garde les cookies de session éventuellement rafraîchis.
    for (const cookie of response.cookies.getAll())
      redirection.cookies.set(cookie);
    return redirection;
  }
  return response;
}

export const config = {
  // Tout sauf les fichiers statiques et robots.txt (lu par les robots, sans session).
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:png|svg|webp|jpg|jpeg|ico)$).*)",
  ],
};
