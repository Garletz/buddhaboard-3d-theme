/// <reference path="../../worker-configuration.d.ts" />
/**
 * src/i18n/t.ts — Helper de traduction côté serveur (SSR Astro / Cloudflare)
 *
 * Modèle de résolution :
 *   1. locale === "fr"  → STRINGS_FR[key]                                   (0 ms)
 *   2. cache mémoire de l'isolate Cloudflare                                (<0.1 ms)
 *   3. SELECT D1 i18n_strings (préchargé en bloc pour la langue demandée)   (~1-3 ms)
 *   4. Fallback inconditionnel sur STRINGS_FR[key]                          (jamais d'écran vide)
 *
 * Préchargement :
 *   - getStringMap(locale)  charge toutes les clés d'une langue en une seule
 *     requête D1, puis sert toutes les `t()` ultérieures depuis la map mémoire.
 *   - L'appel typique en SSR Astro est `await preloadLocale(locale)` au début
 *     de la page, puis `t(key, locale)` partout dans le composant.
 *
 * Cache :
 *   - Une Map par locale, scope module (= scope isolate Cloudflare Workers).
 *   - Pas de TTL : un isolate vit quelques minutes max, c'est suffisant.
 *   - Invalidation explicite via `clearLocaleCache(locale)` après édition
 *     d'une chaîne depuis l'admin.
 *
 * Interpolation :
 *   - `{name}` est remplacé par params.name dans la valeur.
 *   - Échappement simple : aucun (les valeurs proviennent du code FR ou de
 *     Gemini, jamais d'input utilisateur).
 */

import { env } from "cloudflare:workers";
import { STRINGS_FR, type I18nKey } from "./strings.fr";
import { DEFAULT_LOCALE, type Locale } from "./locales";

// ---------------------------------------------------------------------------
// Cache mémoire — un Map par locale, partagé entre toutes les requêtes du
// même isolate Cloudflare.
// ---------------------------------------------------------------------------

/** Statut d'une locale en cache. */
interface LocaleCacheEntry {
	/** Map clé → valeur traduite (les clés non traduites NE figurent PAS ici). */
	map: Map<string, string>;
	/** Timestamp ms du chargement initial — debug. */
	loadedAt: number;
}

const localeCache = new Map<string, LocaleCacheEntry>();

/** Promesse de chargement en cours, pour éviter les requêtes parallèles. */
const inflight = new Map<string, Promise<LocaleCacheEntry>>();

// ---------------------------------------------------------------------------
// Préchargement D1
// ---------------------------------------------------------------------------

/**
 * Charge toutes les traductions d'une locale en une requête D1.
 * Si la D1 est indisponible, retourne une map vide → le fallback FR jouera.
 */
async function loadLocaleFromD1(locale: Locale): Promise<LocaleCacheEntry> {
	const map = new Map<string, string>();

	if (locale.prefix === DEFAULT_LOCALE.prefix) {
		return { map, loadedAt: Date.now() };
	}

	const db = (env as { DB?: D1Database }).DB;
	if (!db) {
		if (typeof console !== "undefined") {
			console.warn(`[i18n] D1 binding 'DB' missing — using FR fallback for "${locale.prefix}".`);
		}
		return { map, loadedAt: Date.now() };
	}

	try {
		const res = await db
			.prepare(
				`SELECT key, value FROM i18n_strings
				 WHERE lang_code = ? OR lang_code = ?
				 ORDER BY source DESC`,
			)
			.bind(locale.prefix, locale.emdashValue)
			.all<{ key: string; value: string }>();

		for (const row of res.results ?? []) {
			if (!map.has(row.key)) map.set(row.key, row.value);
		}
	} catch (err) {
		if (typeof console !== "undefined") {
			console.error(`[i18n] D1 query failed for "${locale.prefix}":`, err);
		}
	}

	return { map, loadedAt: Date.now() };
}

/**
 * Précharge une locale en cache. Idempotent + concurrence-safe.
 *
 * Usage SSR :
 *   ---
 *   import { preloadLocale, t } from "@/i18n/t";
 *   import { resolveLocale } from "@/i18n/resolve"; // (Phase 1)
 *   const locale = resolveLocale(Astro);
 *   await preloadLocale(locale);
 *   ---
 *   <h1>{t("agenda.title", locale)}</h1>
 */
export async function preloadLocale(locale: Locale): Promise<void> {
	if (locale.prefix === DEFAULT_LOCALE.prefix) return;

	const cached = localeCache.get(locale.prefix);
	if (cached) return;

	const pending = inflight.get(locale.prefix);
	if (pending) {
		await pending;
		return;
	}

	const promise = loadLocaleFromD1(locale).then((entry) => {
		localeCache.set(locale.prefix, entry);
		inflight.delete(locale.prefix);
		return entry;
	});

	inflight.set(locale.prefix, promise);
	await promise;
}

/** Vide le cache d'une locale (à appeler après édition depuis l'admin). */
export function clearLocaleCache(localePrefix?: string): void {
	if (localePrefix) localeCache.delete(localePrefix);
	else localeCache.clear();
}

/** Indique si une locale est déjà en cache (utile pour les warnings dev). */
export function isLocaleCached(locale: Locale): boolean {
	return locale.prefix === DEFAULT_LOCALE.prefix || localeCache.has(locale.prefix);
}

// ---------------------------------------------------------------------------
// Interpolation
// ---------------------------------------------------------------------------

/** Paramètres passés à `t(key, locale, params)` pour remplacer {placeholders}. */
export type I18nParams = Record<string, string | number>;

const PLACEHOLDER_RE = /\{(\w+)\}/g;

function interpolate(template: string, params?: I18nParams): string {
	if (!params) return template;
	return template.replace(PLACEHOLDER_RE, (full, name) => {
		const v = params[name];
		return v === undefined || v === null ? full : String(v);
	});
}

// ---------------------------------------------------------------------------
// API publique : t() et tSync()
// ---------------------------------------------------------------------------

/**
 * Récupère une chaîne traduite (synchrone).
 *
 * PRÉ-REQUIS : pour les locales ≠ FR, `preloadLocale(locale)` doit avoir été
 * appelé en amont dans le frontmatter Astro. Si ce n'est pas le cas, on
 * retourne directement le fallback FR (silencieusement).
 *
 * Exemple :
 *   t("agenda.title", locale)
 *   t("posts.list.count.many", locale, { count: 42 })
 */
export function t(key: I18nKey, locale: Locale, params?: I18nParams): string {
	const frValue = STRINGS_FR[key];

	if (locale.prefix === DEFAULT_LOCALE.prefix) {
		return interpolate(frValue, params);
	}

	const cache = localeCache.get(locale.prefix);
	const localized = cache?.map.get(key);

	return interpolate(localized ?? frValue, params);
}

/**
 * Version "tolerante" qui accepte une clé dynamique non typée.
 * Utile pour les libellés indexés (mois, jours, catégories).
 *
 * Si la clé n'existe pas dans STRINGS_FR, renvoie la clé elle-même
 * pour faciliter le debug.
 */
export function tDynamic(key: string, locale: Locale, params?: I18nParams): string {
	const frValue = (STRINGS_FR as Record<string, string>)[key];
	if (frValue === undefined) {
		if (typeof console !== "undefined") {
			console.warn(`[i18n] Missing FR string for key "${key}"`);
		}
		return key;
	}

	if (locale.prefix === DEFAULT_LOCALE.prefix) {
		return interpolate(frValue, params);
	}

	const cache = localeCache.get(locale.prefix);
	const localized = cache?.map.get(key);

	return interpolate(localized ?? frValue, params);
}

/**
 * Retourne un objet `t` pré-lié à une locale (sucre syntaxique).
 *
 * Usage :
 *   const tt = bindT(locale);
 *   <h1>{tt("agenda.title")}</h1>
 *   <p>{tt("posts.list.count.many", { count: 42 })}</p>
 */
export function bindT(locale: Locale) {
	return {
		t: (key: I18nKey, params?: I18nParams) => t(key, locale, params),
		td: (key: string, params?: I18nParams) => tDynamic(key, locale, params),
		locale,
	};
}

// ---------------------------------------------------------------------------
// Helpers Intl — formats date / heure / nombres
// ---------------------------------------------------------------------------

/**
 * Formate une date dans la locale donnée.
 * Si invalid ou null → "".
 */
export function formatDate(
	date: Date | string | null | undefined,
	locale: Locale,
	options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
): string {
	if (!date) return "";
	const d = typeof date === "string" ? new Date(date) : date;
	if (isNaN(d.getTime())) return "";
	try {
		return new Intl.DateTimeFormat(locale.bcp47, options).format(d);
	} catch {
		return d.toLocaleDateString(locale.bcp47, options);
	}
}

/** Date courte (ex: "21 nov." en FR, "Nov 21" en EN, "11月21日" en JA). */
export function formatDateShort(
	date: Date | string | null | undefined,
	locale: Locale,
): string {
	return formatDate(date, locale, { day: "numeric", month: "short" });
}

/** Date + heure dans la locale. */
export function formatDateTime(
	date: Date | string | null | undefined,
	locale: Locale,
): string {
	return formatDate(date, locale, {
		day: "numeric",
		month: "long",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
}

/** Nom de mois localisé. monthIndex est 1-12 (style ISO). */
export function monthName(
	monthIndex: number,
	locale: Locale,
	variant: "long" | "short" | "lower" = "long",
): string {
	const key = variant === "lower"
		? `month.lower.${monthIndex}`
		: variant === "short"
		? `month.short.${monthIndex}`
		: `month.${monthIndex}`;
	return tDynamic(key, locale);
}

/** Nom de jour de semaine localisé. dayIndex 0=dimanche, 1=lundi, ..., 6=samedi. */
export function dayName(
	dayIndex: number,
	locale: Locale,
	variant: "long" | "short" = "long",
): string {
	const key = variant === "short" ? `day.short.${dayIndex}` : `day.${dayIndex}`;
	return tDynamic(key, locale);
}
