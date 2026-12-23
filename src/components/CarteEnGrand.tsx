"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { Carte } from "@/components/Carte";

type MaCarte = {
  id: string;
  titre: string;
  numero: number;
  carte: { petite: string; grande: string };
  /** Date du tirage, déjà écrite (« 17 décembre »). */
  date: string;
};

/**
 * Mes cartes d'une collection côte à côte (US-08) : défilement natif avec arrêt sur chaque carte (choix du 19/12),
 * ouvert sur la carte demandée ; l'adresse suit la carte affichée, pour y revenir.
 */
export function CarteEnGrand({
  collection,
  total,
  cartes,
  depart,
}: {
  collection: { nom: string; accent: string; logo: string };
  total: number;
  cartes: MaCarte[];
  depart: number;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(depart);
  const affichee = cartes[index] ?? cartes[0]!;

  // Ouverture sur la carte demandée, sans animation, avant le premier affichage.
  useLayoutEffect(() => {
    const el = rail.current;
    if (el) el.scrollLeft = depart * el.clientWidth;
  }, [depart]);

  const auDefilement = () => {
    const el = rail.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    const carte = cartes[i];
    if (i === index || !carte) return;
    setIndex(i);
    history.replaceState(history.state, "", `/cartes/${carte.id}`);
  };

  return (
    <>
      <div
        ref={rail}
        onScroll={auDefilement}
        aria-label={`Mes cartes ${collection.nom}`}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
      >
        {cartes.map((c, i) => (
          <div
            key={c.id}
            aria-hidden={i !== index}
            className="grid w-full shrink-0 snap-center place-items-center py-2"
          >
            <Carte
              carte={c}
              total={total}
              accent={collection.accent}
              logo={collection.logo}
              largeur={300}
            />
          </div>
        ))}
      </div>

      {cartes.length > 1 && (
        <div className="mt-3 flex justify-center gap-2" aria-hidden="true">
          {cartes.map((c, i) => (
            <span
              key={c.id}
              className={`size-2 rounded-full ${i === index ? "bg-or" : "bg-bordure"}`}
            />
          ))}
        </div>
      )}

      <div className="mt-3 px-4 text-center" aria-live="polite">
        <h1 className="text-2xl leading-tight font-black">{affichee.titre}</h1>
        <p className="mt-1 text-doux">
          {collection.nom} · N° {affichee.numero} / {total} · tirée le{" "}
          {affichee.date}
        </p>
        <Link
          href={`/cartes/${affichee.id}/fond`}
          className="mt-5 block h-12 rounded-full bg-or leading-12 font-bold text-sur-or"
        >
          Fond d&apos;écran
        </Link>
      </div>
    </>
  );
}
