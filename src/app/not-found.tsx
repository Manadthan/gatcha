import Link from "next/link";

// 404 en français (pages inconnues, et Aperçu pour un compte qui n'est pas le propriétaire).
export default function PageIntrouvable() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <h1 className="text-xl font-bold">Page introuvable</h1>
      <Link href="/" className="mt-4 font-semibold text-or-texte">
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
