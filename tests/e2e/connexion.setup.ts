import { expect, test as setup } from "@playwright/test";
import {
  PROPRIETAIRE_TEST,
  SESSION_PROPRIETAIRE,
  seConnecter,
} from "./comptes";

// Une seule connexion pour tous les tests du propriétaire : Supabase limite le nombre de connexions par minute.
setup("session du propriétaire", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, PROPRIETAIRE_TEST);
  await expect(page).toHaveURL("/");
  await page.context().storageState({ path: SESSION_PROPRIETAIRE });
});
