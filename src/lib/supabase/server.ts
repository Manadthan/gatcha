import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

/**
 * Client Supabase côté serveur (pages, server actions) ciblant le schéma `gatcha`. La session est lue dans les
 * cookies : la RLS s'applique au nom de la personne connectée.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const { url, publishableKey } = supabaseEnv();

  return createServerClient<Database, "gatcha">(url, publishableKey, {
    db: { schema: "gatcha" },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Appelé depuis une page (cookies en lecture seule) : le proxy rafraîchit déjà la session.
        }
      },
    },
  });
}
