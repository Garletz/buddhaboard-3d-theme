/**
 * src/i18n/resolve.ts — Résolution de locale pour SSR
 *
 * Ordre de résolution (du plus fort au plus faible) :
 *
 *   1. URL  — préfixe explicite "/en/...", "/zh/...", etc.
 *             → autorité absolue (l'utilisateur a déjà choisi)
 *   2. Cookie `bc_lang` — choix utilisateur mémorisé
 *             → autorité forte
 *   3. Bot / crawler IA → DEFAULT_LOCALE (fr)
 *             → on ne redirige jamais un bot, on lui sert le contenu de la
 *             route demandée, point. C'est le sitemap qui les guide.
 *   4. Header `Accept-Language` + `CF-IPCountry` (signal mou)
 *             → `suggestedLocale` ; le middleware redirige automatiquement
 *             si aucun cookie et pas d'URL préfixée (sinon bannière de secours).
 *   5. DEFAULT_LOCALE (fr) — repli inconditionnel
 *
 * En sortie on a TOUJOURS deux informations :
 *   - `locale`           : la locale effective de la page (sert au rendu)
 *   - `suggestedLocale`  : la locale qu'on aurait choisie automatiquement
 *                          (sert à afficher la bannière "Lire dans votre
 *                          langue ?" si elle diffère de `locale`)
 *
 * Pas de redirection dans cette couche — le middleware ne fait que peupler
 * `Astro.locals.i18n` pour que toutes les pages aient le même contexte.
 */

import type { AstroCookies } from "astro";
import {
	DEFAULT_LOCALE,
	type Locale,
	extractLocaleFromPath,
	getLocaleByPrefix,
	parseAcceptLanguage,
	matchLocale,
} from "./locales";

// ---------------------------------------------------------------------------
// Détection des bots & crawlers IA
// ---------------------------------------------------------------------------

/**
 * Liste des user-agents traités comme "bots" — on leur sert toujours la
 * locale de l'URL, jamais de redirection, jamais de bannière de suggestion.
 *
 * Inclut les crawlers IA modernes (politique : on autorise tout le monde,
 * cf. discussion produit). Si on veut bloquer un crawler, ça se fait
 * dans /robots.txt, pas ici.
 */
const BOT_UA_PATTERNS: readonly RegExp[] = [
	// Bots classiques
	/googlebot/i,
	/bingbot/i,
	/duckduckbot/i,
	/yandexbot/i,
	/baiduspider/i,
	/yeti/i, // Naver
	/slurp/i, // Yahoo
	/applebot/i,
	/facebookexternalhit/i,
	/twitterbot/i,
	/linkedinbot/i,
	/discordbot/i,
	/telegrambot/i,
	/whatsapp/i,
	/embedly/i,

	// Crawlers IA (2024+)
	/gptbot/i,             // OpenAI
	/chatgpt-user/i,       // ChatGPT browse
	/oai-searchbot/i,      // OpenAI SearchGPT
	/claudebot/i,          // Anthropic
	/claude-web/i,
	/anthropic-ai/i,
	/perplexitybot/i,
	/perplexity-user/i,
	/google-extended/i,    // Bard / Gemini
	/applebot-extended/i,
	/bytespider/i,         // ByteDance / TikTok
	/cohere-ai/i,
	/mistralai/i,
	/youbot/i,
	/diffbot/i,
	/ccbot/i,              // Common Crawl
	/meta-externalagent/i,
	/amazonbot/i,

	// Génériques
	/\bcrawl(er)?\b/i,
	/\bbot\b/i,
	/\bspider\b/i,
	/headlesschrome/i,
	/phantomjs/i,
	/puppeteer/i,
];

/** Indique si un user-agent est un bot/crawler connu. */
export function isBotUserAgent(ua: string | null | undefined): boolean {
	if (!ua) return false;
	return BOT_UA_PATTERNS.some((re) => re.test(ua));
}

// ---------------------------------------------------------------------------
// Cookie "bc_lang"
// ---------------------------------------------------------------------------

export const LOCALE_COOKIE = "bc_lang";

/** Durée de vie du cookie : 1 an. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function readLocaleCookie(cookies: AstroCookies | undefined): Locale | undefined {
	if (!cookies) return undefined;
	const raw = cookies.get(LOCALE_COOKIE)?.value;
	if (!raw) return undefined;
	return getLocaleByPrefix(raw) ?? matchLocale(raw);
}

// ---------------------------------------------------------------------------
// Contexte i18n attaché à Astro.locals
// ---------------------------------------------------------------------------

export interface I18nContext {
	/** Locale effective utilisée pour le rendu de la page. */
	locale: Locale;
	/**
	 * Locale "suggérée" déduite du navigateur/IP, indépendante de l'URL.
	 * Si elle diffère de `locale`, on affiche la bannière de suggestion.
	 */
	suggestedLocale: Locale;
	/** True si la requête provient d'un bot/crawler — pas de bannière. */
	isBot: boolean;
	/**
	 * Chemin sans préfixe de locale (utile pour construire les URLs
	 * alternates / canonical / hreflang).
	 * Ex: "/posts/abc" pour les deux requêtes "/" et "/en/" sur la home.
	 */
	pathWithoutLocale: string;
	/**
	 * True si le path original avait un préfixe explicite (ex: /en/...).
	 * False si on est sur la racine ou un path FR sans préfixe.
	 */
	hadExplicitPrefix: boolean;
}

// ---------------------------------------------------------------------------
// Résolution
// ---------------------------------------------------------------------------

export interface ResolveInput {
	/** URL courante (Astro.url ou Request.url). */
	pathname: string;
	/** Cookies Astro (peut être undefined hors middleware). */
	cookies?: AstroCookies;
	/** Header Accept-Language brut. */
	acceptLanguage?: string | null;
	/** Header User-Agent brut. */
	userAgent?: string | null;
	/** Header CF-IPCountry (ISO 3166-1 alpha-2) — Cloudflare uniquement. */
	cfCountry?: string | null;
}

/** Mapping pays → locale par défaut (signal très faible, dernière chance). */
const COUNTRY_TO_LOCALE: Record<string, string> = {
	CN: "zh", HK: "zh", TW: "zh", MO: "zh", SG: "zh",
	RU: "ru", BY: "ru", KZ: "ru",
	KR: "ko",
	JP: "ja",
	DE: "de", AT: "de", CH: "de",
	ES: "es", MX: "es", AR: "es", CO: "es", CL: "es", PE: "es",
	PT: "pt", BR: "pt", AO: "pt", MZ: "pt",
	SA: "ar", AE: "ar", EG: "ar", MA: "ar", DZ: "ar", TN: "ar", QA: "ar", KW: "ar", IQ: "ar",
	IN: "hi",
	BD: "bn",
	ID: "id",
	TR: "tr",
	VN: "vi",
	US: "en", GB: "en", CA: "en", AU: "en", NZ: "en", IE: "en",
	FR: "fr", BE: "fr", LU: "fr", SN: "fr", CI: "fr",
};

function localeFromCountry(country: string | null | undefined): Locale | undefined {
	if (!country) return undefined;
	const prefix = COUNTRY_TO_LOCALE[country.toUpperCase()];
	return prefix ? getLocaleByPrefix(prefix) : undefined;
}

/**
 * Fonction principale : résout la locale pour une requête.
 * Retourne un I18nContext prêt à être stocké dans Astro.locals.
 */
export function resolveI18n(input: ResolveInput): I18nContext {
	const { pathname, cookies, acceptLanguage, userAgent, cfCountry } = input;

	// 1. URL — autorité absolue
	const fromUrl = extractLocaleFromPath(pathname);

	// Bots — pas de suggestion, pas de cookie
	const isBot = isBotUserAgent(userAgent);

	// 2-4. Locale "suggérée" (utilisée pour la bannière uniquement)
	let suggestedLocale: Locale;
	if (isBot) {
		suggestedLocale = fromUrl.locale;
	} else {
		const fromCookie = readLocaleCookie(cookies);
		if (fromCookie) {
			suggestedLocale = fromCookie;
		} else {
			const fromHeader = parseAcceptLanguage(acceptLanguage);
			if (fromHeader !== DEFAULT_LOCALE || !cfCountry) {
				suggestedLocale = fromHeader;
			} else {
				suggestedLocale = localeFromCountry(cfCountry) ?? DEFAULT_LOCALE;
			}
		}
	}

	return {
		locale: fromUrl.locale,
		suggestedLocale,
		isBot,
		pathWithoutLocale: fromUrl.restPath,
		hadExplicitPrefix: fromUrl.locale.prefix !== DEFAULT_LOCALE.prefix,
	};
}

/**
 * Helper Astro : extrait le contexte i18n depuis Astro.locals avec un
 * fallback safe si le middleware n'a pas (encore) tourné.
 *
 * Usage SSR :
 *   const { locale, suggestedLocale } = getI18nContext(Astro);
 */
export function getI18nContext(astro: { locals: App.Locals; url: URL; request: Request; cookies: AstroCookies }): I18nContext {
	const fromLocals = (astro.locals as { i18n?: I18nContext })?.i18n;
	if (fromLocals) return fromLocals;

	return resolveI18n({
		pathname: astro.url.pathname,
		cookies: astro.cookies,
		acceptLanguage: astro.request.headers.get("accept-language"),
		userAgent: astro.request.headers.get("user-agent"),
		cfCountry: astro.request.headers.get("cf-ipcountry"),
	});
}
