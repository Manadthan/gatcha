// Aide « mettre en fond d'écran » (US-09, maquette 08) : montrée la première fois après un enregistrement, puis à
// la demande. « Déjà vue » est gardée dans le navigateur (choix du 19/12) ; en navigation privée, le stockage peut
// refuser : on ne plante jamais, au pire l'aide revient.

export const CLE_AIDE = "gatcha-aide-fond-vue";

type Stockage = Pick<Storage, "getItem" | "setItem">;

export function aideDejaVue(stockage: Stockage | null | undefined): boolean {
  try {
    return stockage?.getItem(CLE_AIDE) === "1";
  } catch {
    return false;
  }
}

export function marquerAideVue(stockage: Stockage | null | undefined): void {
  try {
    stockage?.setItem(CLE_AIDE, "1");
  } catch {
    // Stockage refusé (navigation privée, quota) : l'aide sera simplement remontrée.
  }
}
