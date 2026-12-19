import Link from "next/link";

const ONGLETS = [
  {
    id: "tirer",
    href: "/",
    libelle: "Tirer",
    icone: <rect x="3.5" y="5" width="17" height="14" rx="3" />,
  },
  {
    id: "cartes",
    href: "/cartes",
    libelle: "Mes cartes",
    icone: (
      <path d="M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm6 0v16M4 12h16" />
    ),
  },
] as const;

/**
 * Barre d'onglets en bas de l'accueil et de « Mes cartes » (choix du 19/12) : « Tirer » et « Mes cartes ». Fixe,
 * au-dessus de la zone du geste d'accueil de l'iPhone ; les pages réservent sa hauteur (pb-24).
 */
export function BarreOnglets({ actif }: { actif: "tirer" | "cartes" }) {
  return (
    <nav
      aria-label="Navigation"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-bordure bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      {ONGLETS.map((o) => (
        <Link
          key={o.id}
          href={o.href}
          aria-current={o.id === actif ? "page" : undefined}
          className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
            o.id === actif ? "text-or-texte" : "text-doux"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {o.icone}
          </svg>
          {o.libelle}
        </Link>
      ))}
    </nav>
  );
}
