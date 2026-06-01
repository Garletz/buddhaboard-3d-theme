# Système i18n Buddhachannel

> Architecture **"Adaptive Edge + Content Pipeline"** — 15 langues, traductions Gemini stockées dans D1, fallback FR inconditionnel.

## TL;DR

| Type de contenu | Où il vit | Qui traduit |
|---|---|---|
| **Strings UI françaises** | `src/i18n/strings.fr.ts` (typées TS) | Toi, à la main |
| **Strings UI traduites** | D1, table `i18n_strings` | Worker Gemini, à la demande |
| **Articles / éditoriaux** | D1, `ec_posts` / `ec_editorial` (déjà en place) | Worker Gemini |
| **Mapping slug propre ↔ slug DB** | D1, `slug_aliases` | Migration one-shot + worker |
| **Locales (codes, drapeaux, RTL)** | `src/i18n/locales.ts` | Toi |

## Architecture

```
                    ┌─────────────────────────────────────────────┐
                    │           Astro SSR (Cloudflare)            │
                    │                                             │
   visiteur ──────► │  src/i18n/t.ts                              │
                    │   ├── 1. locale === fr ? → STRINGS_FR       │
                    │   ├── 2. cache isolate ? → return           │
                    │   ├── 3. preloadLocale() → SELECT D1        │
                    │   └── 4. fallback → STRINGS_FR              │
                    │                                             │
                    └─────────────────────┬───────────────────────┘
                                          │
                                          ▼
                              ┌───────────────────────┐
                              │   D1 i18n_strings     │
                              │ (key, lang_code,      │
                              │  value, fr_hash,      │
                              │  source)              │
                              └───────────────────────┘
                                          ▲
                                          │ INSERT
                                          │
                              ┌───────────────────────┐
                              │  TranslationWorker    │
                              │  (Cloudflare Queue)   │
                              │  ◄── /_emdash/admin   │
                              │   "Traduire"          │
                              └───────────────────────┘
```

## Fichiers

### `locales.ts`
Définit les 15 langues du site avec leur préfixe URL court (`zh`, pas `zh-CN`), BCP-47 complet (`zh-CN`), libellé natif, direction (RTL pour `ar`), code drapeau ISO.

Fonctions utiles :
- `getLocaleByPrefix(prefix)` — lookup par préfixe URL
- `parseAcceptLanguage(header)` — détection auto depuis le navigateur
- `extractLocaleFromPath(pathname)` — `/ko/posts/abc` → `{ locale: ko, restPath: "/posts/abc" }`
- `localizePath(path, locale)` — `/posts/abc` + `ko` → `/ko/posts/abc`

### `strings.fr.ts`
Toutes les chaînes UI en français, typées via `as const`. Le type `I18nKey` est l'union de toutes les clés — TypeScript te corrige si tu tapes une clé inexistante.

Convention de nommage : `<zone>.<sous-zone>.<élément>`.

### `t.ts`
Helper de résolution côté serveur.

```ts
import { preloadLocale, bindT, formatDate, monthName } from "@/i18n/t";

// Dans le frontmatter Astro :
const locale = /* ... résolu par middleware Phase 1 */;
await preloadLocale(locale);
const { t, td } = bindT(locale);

// Dans le template :
<h1>{t("agenda.title")}</h1>
<p>{t("posts.list.count.many", { count: 42 })}</p>
<time>{formatDate(date, locale)}</time>
```

## Workflow d'ajout d'une chaîne

1. Ajouter la ligne dans `src/i18n/strings.fr.ts` avec sa valeur FR.
2. Déployer. Le site sert le fallback FR partout pour cette clé, dans toutes les langues — aucune casse, aucun écran blanc.
3. Aller dans `/_emdash/admin/plugins/gemini-ai` → onglet **« UI strings »**.
4. Cliquer **« Traduire les manquantes »**. Le worker fait son travail en arrière-plan, l'UI affiche la progression.
5. Si une traduction Gemini ne te plaît pas, tu peux la modifier à la main → `source = 'human'`, elle est protégée des futures régénérations automatiques.

## Détection des traductions obsolètes

Si tu modifies une valeur FR existante :

```ts
// Avant
"home.card.don.title": "Soutenir le projet",

// Après
"home.card.don.title": "Aidez-nous à continuer",
```

Le `fr_hash` stocké en D1 ne correspond plus → l'admin affiche cette clé comme **« obsolète »** dans la table, avec un bouton **« Re-traduire les obsolètes »**. Les overrides `human` ne sont pas considérés comme obsolètes (ils restent intacts).

## Migrations à exécuter

```bash
wrangler d1 execute DB --remote --file=migrations/0001_i18n_infrastructure.sql
wrangler d1 execute DB --local  --file=migrations/0001_i18n_infrastructure.sql  # dev
```

## À venir (phases suivantes)

- **Phase 1** : `src/middleware.ts` — détection de locale (cookie, URL, Accept-Language), bots IA, suggestion non bloquante. Sélecteur de langue sphérique en haut à droite de la home.
- **Phase 2** : remplacer les strings hardcodées dans `Header.astro`, `Footer.astro`, `pages/agenda/index.astro`, `pages/index.astro` (+ cartes), `pages/posts/*`, `pages/editorial/*`, etc. par des `t()`.
- **Phase 3** : `src/lib/content-i18n.ts` — résolution slug + locale → entrée DB, fallback FR avec canonical.
- **Phase 4** : étendre `TranslationWorker` au `kind: "ui_strings"` + onglet admin React.
- **Phase 5** : agenda multilingue (champ `i18n` dans le JSON des events).
- **Phase 6** : SEO — sitemap.xml index + sous-sitemaps, hreflang, RSS/JSON Feed par langue, JSON-LD, robots.txt, llms.txt, llms-full.txt, endpoints Markdown.
