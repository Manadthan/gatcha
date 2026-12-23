import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { prochainMinuitDeParis } from "../../src/lib/tirage/jour";
import {
  AMI_TEST,
  AUTRE_SITE_TEST,
  COMPTES_CARTE,
  COMPTES_FOND,
  COMPTES_HISTORIQUE,
  COMPTES_ILLIMITE,
  COMPTES_TIRAGE,
  PROPRIETAIRE_TEST,
} from "./comptes";

/**
 * Crée les comptes de test sur la base Supabase locale (inscriptions fermées : API d'administration) : le
 * propriétaire, un ami et les comptes du tirage, avec l'accès « gatcha » (ADR-03) et leur ligne membres, et un compte d'un autre site.
 * Publie les collections du manifeste (comme deploy-db.yml) et efface les tirages des comptes de test (une carte
 * par jour : chaque lancement repart de zéro, étape 4).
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

  // Une carte par jour de Paris : un lancement qui passerait minuit changerait de jour en plein test (CI de #65,
  // 23 h 59). À moins de 5 minutes de minuit, on attend le nouveau jour.
  const avantMinuit = prochainMinuitDeParis(new Date()).getTime() - Date.now();
  if (avantMinuit < 5 * 60_000) {
    console.log(
      `Minuit (Paris) dans ${Math.ceil(avantMinuit / 1000)} s : attente du nouveau jour.`,
    );
    await new Promise((fin) => setTimeout(fin, avantMinuit + 2_000));
  }

  const admin = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const comptes = [
    { ...PROPRIETAIRE_TEST, sites: ["gatcha"], role: "proprietaire" as const },
    { ...AMI_TEST, sites: ["gatcha"], role: "ami" as const },
    ...Object.values(COMPTES_TIRAGE).map((c) => ({
      ...c,
      sites: ["gatcha"],
      role: "ami" as const,
    })),
    ...Object.values(COMPTES_FOND).map((c) => ({
      ...c,
      sites: ["gatcha"],
      role: "ami" as const,
    })),
    ...Object.values(COMPTES_CARTE).map((c) => ({
      ...c,
      sites: ["gatcha"],
      role: "ami" as const,
    })),
    ...Object.values(COMPTES_HISTORIQUE).map((c) => ({
      ...c,
      sites: ["gatcha"],
      role: "ami" as const,
    })),
    ...Object.values(COMPTES_ILLIMITE).map((c) => ({
      ...c,
      sites: ["gatcha"],
      role: "proprietaire" as const,
    })),
    { ...AUTRE_SITE_TEST, sites: ["mon-site-sdlc"] },
  ];
  const { data: existants, error } = await admin.auth.admin.listUsers();
  if (error) throw error;
  const membres: string[] = [];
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
      membres.push(data.user.id);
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

  const gatcha = admin.schema("gatcha");
  const { error: e3 } = await gatcha
    .from("tirages")
    .delete()
    .in("user_id", membres);
  if (e3) throw e3;

  // Publiées « aujourd'hui » : étiquette « Nouveau » quelle que soit l'ancienneté de la base locale.
  const {
    collections,
  }: {
    collections: { slug: string; cartes: { id: string; numero: number }[] }[];
  } = JSON.parse(readFileSync("src/lib/collections/manifeste.json", "utf8"));
  if (collections.length === 0) return;
  const { error: e4 } = await gatcha.from("collections").upsert(
    collections.map((c) => ({
      slug: c.slug,
      publiee_le: new Date().toISOString(),
    })),
  );
  if (e4) throw e4;
  const { error: e5 } = await gatcha.from("cartes").upsert(
    collections.flatMap((c) =>
      c.cartes.map((carte) => ({
        id: carte.id,
        collection: c.slug,
        numero: carte.numero,
      })),
    ),
    { ignoreDuplicates: true },
  );
  if (e5) throw e5;
}
