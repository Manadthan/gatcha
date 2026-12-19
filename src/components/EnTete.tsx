import { MenuCompte } from "@/components/MenuCompte";

/** En-tête de l'accueil et de « Mes cartes » : marque à gauche, compte à droite (maquettes 01 et 07). */
export function EnTete({
  pseudo,
  proprietaire,
}: {
  pseudo: string;
  proprietaire: boolean;
}) {
  return (
    <header className="flex items-center justify-between pr-2.5 pl-[18px]">
      <p className="text-[22px] leading-none font-black tracking-[0.04em] text-or-texte">
        GATCHA
      </p>
      <MenuCompte pseudo={pseudo} proprietaire={proprietaire} />
    </header>
  );
}
