# Gatcha

Une carte à tirer chaque jour, dans des collections de jeux vidéo, de mangas et de films d'animation qui
arrivent au fil du temps. Chaque carte est aussi un **fond d'écran** pour smartphone.
Projet de fan, privé (amis sur invitation), non affilié aux ayants droit des œuvres.

Projet d'apprentissage du cycle de développement avec Claude : voir [`PLAYBOOK.md`](PLAYBOOK.md).

## Documents

| Document | Contenu |
|---|---|
| [`intent/intent.md`](intent/intent.md) | Pourquoi ce site, décisions de départ |
| [`docs/SPEC.md`](docs/SPEC.md) | User stories et critères d'acceptation |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Stack, décisions techniques (ADR), données, tests, plan |
| [`docs/MAQUETTES.md`](docs/MAQUETTES.md) | Maquettes des écrans (iPhone) |
| [`CLAUDE.md`](CLAUDE.md) | Règles de travail, lu par Claude à chaque session |


## Démarrer

Node 24 (`.nvmrc`), puis :

```
npm install
npm run dev     # http://localhost:3000
npm run check   # lint + types + tests unitaires (Vitest)
npm run build   # build de production
npm run e2e     # tests Playwright sur un iPhone 13 simulé (base Supabase locale requise, voir .env.example)
npm run db:start  # base Supabase locale (Docker)
npm run db:test   # tests pgTAP de la base
```

Aucune variable d'environnement à l'étape 1 (voir `.env.example`).
