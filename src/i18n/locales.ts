/**
 * src/i18n/locales.ts — Source unique de vérité pour les 15 langues du site
 *
 * Couvre :
 *   - Le préfixe URL court (ce qu'on met dans /xx/...)
 *   - Le code BCP-47 (utilisé dans <html lang>, hreflang, JSON-LD, Intl)
 *   - Le libellé natif (ce qui s'affiche dans le sélecteur de langue)
 *   - La direction d'écriture (LTR / RTL — important pour l'arabe)
 *   - Le code pays ISO 3166-1 alpha-2 (pour les drapeaux du sélecteur sphérique)
 *   - Le format `emdashValue` utilisé par le TranslationWorker dans D1
 *     (ex: "en: Anglais") — sert au matching en base où les deux formes coexistent.
 *
 * Convention : on utilise les préfixes URL courts (zh, pas zh-CN) pour les
 * URLs publiques, mais on émet toujours les codes BCP-47 complets dans le
 * HTML (lang="zh-CN") et les balises hreflang.
 *
 * RÈGLE : modifier ce fichier en un seul endroit met à jour tout le site
 *         (routing, hreflang, sitemap, picker, formatage des dates).
 */

export type Direction = "ltr" | "rtl";

/** Préfixe utilisé dans les URLs publiques (court par convention 2026). */
export type LocalePrefix =
	| "fr" // racine = pas de préfixe, mais on garde "fr" comme identifiant
	| "en"
	| "zh"
	| "ru"
	| "ko"
	| "es"
	| "ar"
	| "hi"
	| "pt"
	| "bn"
	| "ja"
	| "de"
	| "id"
	| "tr"
	| "vi";

export interface Locale {
	/** Préfixe URL court (ex: "zh"). Identifiant interne. */
	prefix: LocalePrefix;
	/** Code BCP-47 complet (ex: "zh-CN"). Utilisé dans <html lang> et hreflang. */
	bcp47: string;
	/** Libellé dans la langue elle-même (ex: "中文", "Русский"). */
	nativeLabel: string;
	/** Libellé en français (debug + fallback admin). */
	frenchLabel: string;
	/** Direction d'écriture. */
	dir: Direction;
	/** Code pays ISO 3166-1 alpha-2 pour le drapeau du sélecteur. */
	flagIso: string;
	/**
	 * Valeur stockée par le TranslationWorker dans `ec_*.lang_code`
	 * (format historique "code: Label"). Sert au matching SQL côté lecture
	 * publique. La forme courte (BCP-47) est aussi supportée par OR.
	 */
	emdashValue: string;
}

/**
 * Catalogue complet — ordre = ordre d'affichage dans le sélecteur.
 * FR en premier (source de vérité), puis par poids éditorial / SEO régional.
 */
export const LOCALES: readonly Locale[] = [
	{ prefix: "fr", bcp47: "fr-FR",  nativeLabel: "Français",           frenchLabel: "Français",   dir: "ltr", flagIso: "FR", emdashValue: "fr: Français" },
	{ prefix: "en", bcp47: "en",     nativeLabel: "English",            frenchLabel: "Anglais",    dir: "ltr", flagIso: "GB", emdashValue: "en: Anglais" },
	{ prefix: "zh", bcp47: "zh-CN",  nativeLabel: "中文",                frenchLabel: "Chinois",    dir: "ltr", flagIso: "CN", emdashValue: "zh-CN: Chinois" },
	{ prefix: "ru", bcp47: "ru",     nativeLabel: "Русский",            frenchLabel: "Russe",      dir: "ltr", flagIso: "RU", emdashValue: "ru: Russe" },
	{ prefix: "ko", bcp47: "ko",     nativeLabel: "한국어",              frenchLabel: "Coréen",     dir: "ltr", flagIso: "KR", emdashValue: "ko: Coréen" },
	{ prefix: "es", bcp47: "es",     nativeLabel: "Español",            frenchLabel: "Espagnol",   dir: "ltr", flagIso: "ES", emdashValue: "es: Espagnol" },
	{ prefix: "ar", bcp47: "ar",     nativeLabel: "العربية",            frenchLabel: "Arabe",      dir: "rtl", flagIso: "SA", emdashValue: "ar: Arabe" },
	{ prefix: "hi", bcp47: "hi",     nativeLabel: "हिन्दी",               frenchLabel: "Hindi",      dir: "ltr", flagIso: "IN", emdashValue: "hi: Hindi" },
	{ prefix: "pt", bcp47: "pt",     nativeLabel: "Português",          frenchLabel: "Portugais",  dir: "ltr", flagIso: "PT", emdashValue: "pt: Portugais" },
	{ prefix: "bn", bcp47: "bn",     nativeLabel: "বাংলা",                frenchLabel: "Bengali",    dir: "ltr", flagIso: "BD", emdashValue: "bn: Bengali" },
	{ prefix: "ja", bcp47: "ja",     nativeLabel: "日本語",              frenchLabel: "Japonais",   dir: "ltr", flagIso: "JP", emdashValue: "ja: Japonais" },
	{ prefix: "de", bcp47: "de",     nativeLabel: "Deutsch",            frenchLabel: "Allemand",   dir: "ltr", flagIso: "DE", emdashValue: "de: Allemand" },
	{ prefix: "id", bcp47: "id",     nativeLabel: "Bahasa Indonesia",   frenchLabel: "Indonésien", dir: "ltr", flagIso: "ID", emdashValue: "id: Indonésien" },
	{ prefix: "tr", bcp47: "tr",     nativeLabel: "Türkçe",             frenchLabel: "Turc",       dir: "ltr", flagIso: "TR", emdashValue: "tr: Turc" },
	{ prefix: "vi", bcp47: "vi",     nativeLabel: "Tiếng Việt",         frenchLabel: "Vietnamien", dir: "ltr", flagIso: "VN", emdashValue: "vi: Vietnamien" },
] as const;

/** Locale par défaut — sert de fallback inconditionnel partout. */
export const DEFAULT_LOCALE: Locale = LOCALES[0];

/** Liste des préfixes (utile pour astro.config.mjs et la détection d'URL). */
export const LOCALE_PREFIXES: readonly LocalePrefix[] = LOCALES.map(l => l.prefix);

/** Préfixes hors FR (utilisés par le routing préfixé). */
export const NON_DEFAULT_PREFIXES: readonly LocalePrefix[] = LOCALES
	.filter(l => l.prefix !== DEFAULT_LOCALE.prefix)
	.map(l => l.prefix);

/** Map prefix → Locale (lookup O(1)). */
const LOCALE_BY_PREFIX = new Map<string, Locale>(
	LOCALES.map(l => [l.prefix, l])
);

/** Map BCP-47 → Locale (pour Accept-Language). */
const LOCALE_BY_BCP47 = new Map<string, Locale>(
	LOCALES.map(l => [l.bcp47.toLowerCase(), l])
);

/** Récupère une locale par son préfixe URL, ou undefined si inconnu. */
export function getLocaleByPrefix(prefix: string | null | undefined): Locale | undefined {
	if (!prefix) return undefined;
	return LOCALE_BY_PREFIX.get(prefix.toLowerCase());
}

/** Récupère une locale par son code BCP-47, ou undefined si inconnu. */
export function getLocaleByBcp47(bcp47: string | null | undefined): Locale | undefined {
	if (!bcp47) return undefined;
	return LOCALE_BY_BCP47.get(bcp47.toLowerCase());
}

/**
 * Détection souple : à partir d'un code reçu (URL, header Accept-Language,
 * cookie, paramètre, etc.), retourne la locale supportée la plus proche.
 *
 * Exemples :
 *   "en-US"  → en
 *   "zh-TW"  → zh   (on n'a que zh-CN, on rabat sur lui faute de mieux)
 *   "fr-CA"  → fr
 *   "xx"     → undefined
 */
export function matchLocale(raw: string | null | undefined): Locale | undefined {
	if (!raw) return undefined;
	const lower = raw.toLowerCase().trim();

	const exact = LOCALE_BY_BCP47.get(lower) ?? LOCALE_BY_PREFIX.get(lower);
	if (exact) return exact;

	const base = lower.split(/[-_]/)[0];
	const byPrefix = LOCALE_BY_PREFIX.get(base);
	if (byPrefix) return byPrefix;

	if (base === "zh") return LOCALE_BY_PREFIX.get("zh");
	if (base === "pt") return LOCALE_BY_PREFIX.get("pt");

	return undefined;
}

/**
 * Parse un header Accept-Language et retourne la première locale supportée.
 * Renvoie DEFAULT_LOCALE si aucune correspondance.
 *
 * Exemple : "ko-KR,ko;q=0.9,en;q=0.7,fr;q=0.5" → locale "ko"
 */
export function parseAcceptLanguage(header: string | null | undefined): Locale {
	if (!header) return DEFAULT_LOCALE;

	const parts = header.split(",")
		.map(p => {
			const [tag, ...rest] = p.trim().split(";");
			const qMatch = rest.join(";").match(/q=([0-9.]+)/);
			return { tag: tag.trim(), q: qMatch ? parseFloat(qMatch[1]) : 1 };
		})
		.filter(p => p.tag)
		.sort((a, b) => b.q - a.q);

	for (const part of parts) {
		const found = matchLocale(part.tag);
		if (found) return found;
	}
	return DEFAULT_LOCALE;
}

/**
 * Extrait la locale d'une URL (premier segment de path).
 * Retourne { locale, restPath } où restPath est le path sans préfixe.
 *
 * Exemples :
 *   "/ko/posts/abc"  → { locale: ko, restPath: "/posts/abc" }
 *   "/posts/abc"     → { locale: fr, restPath: "/posts/abc" }
 *   "/"              → { locale: fr, restPath: "/" }
 */
export function extractLocaleFromPath(pathname: string): { locale: Locale; restPath: string } {
	const match = pathname.match(/^\/([a-z]{2})(\/|$)/i);
	if (match) {
		const found = getLocaleByPrefix(match[1]);
		if (found && found.prefix !== "fr") {
			return {
				locale: found,
				restPath: pathname.slice(match[1].length + 1) || "/",
			};
		}
	}
	return { locale: DEFAULT_LOCALE, restPath: pathname };
}

/**
 * Construit l'URL préfixée pour une locale donnée.
 * FR n'est jamais préfixé (politique : FR à la racine).
 *
 * Exemples :
 *   localizePath("/posts/abc", fr) → "/posts/abc"
 *   localizePath("/posts/abc", ko) → "/ko/posts/abc"
 *   localizePath("/", ko)          → "/ko/"
 */
export function localizePath(path: string, locale: Locale): string {
	const clean = path.startsWith("/") ? path : `/${path}`;
	if (locale.prefix === DEFAULT_LOCALE.prefix) return clean;
	if (clean === "/") return `/${locale.prefix}/`;
	return `/${locale.prefix}${clean}`;
}
