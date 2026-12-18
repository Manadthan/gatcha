import { createClient } from "@supabase/supabase-js";
import { AMI_TEST, AUTRE_SITE_TEST, PROPRIETAIRE_TEST } from "./comptes";

/**
 * Crée les comptes de test sur la base Supabase locale (inscriptions fermées : API d'administration) : le
 * propriétaire et un ami, avec l'accès « gatcha » (ADR-03) et leur ligne membres, et un compte d'un autre site.
 */
export default async function globalSetup() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const secret = process.env.E2E_SUPABASE_SECRET_KEY ?? "";
  if (!secret) {
    throw new Error(
      "Tests e2e : base Supabase locale requise (npx supabase start, puis .env.local, voir .env.example).",
    );
  }
  // Garde-fou : jamais de compte de test sur la base de production.
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url)) {
    throw new Error(
      `Tests e2e refusés : « ${url} » n'est pas une base Supabase locale.`,
    );
  }

  const admin = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const comptes = [
    { ...PROPRIETAIRE_TEST, sites: ["gatcha"], role: "proprietaire" as const },
    { ...AMI_TEST, sites: ["gatcha"], role: "ami" as const },
    { ...AUTRE_SITE_TEST, sites: ["mon-site-sdlc"] },
  ];
  const { data: existants, error } = await admin.auth.admin.listUsers();
  if (error) throw error;
  for (const compteTest of comptes) {
    const { email, password, sites } = compteTest;
    const compte = existants.users.find((u) => u.email === email);
    const { data, error: e } = compte
      ? await admin.auth.admin.updateUserById(compte.id, {
          password,
          app_metadata: { sites },
        })
      : await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          app_metadata: { sites },
        });
    if (e) throw e;
    if ("role" in compteTest) {
      const { error: e2 } = await admin.schema("gatcha").from("membres").upsert(
        {
          user_id: data.user.id,
          pseudo: compteTest.pseudo,
          role: compteTest.role,
        },
        { onConflict: "user_id" },
      );
      if (e2) throw e2;
    }
  }
}
