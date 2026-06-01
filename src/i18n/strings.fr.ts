/**
 * src/i18n/strings.fr.ts — Source de vérité française pour toutes les chaînes UI
 *
 * RÈGLE : toute chaîne visible à l'utilisateur doit avoir sa clé ici.
 *         Le FR est écrit en clair par un humain, les 14 autres langues
 *         sont générées par Gemini dans D1 (table i18n_strings) à la demande
 *         depuis l'admin /_emdash/admin/plugins/gemini-ai.
 *
 * CONVENTION DE NOMMAGE : <zone>.<sous-zone>.<élément>
 *
 *   header.*      → barre de navigation supérieure
 *   footer.*      → pied de page
 *   home.*        → page d'accueil (plateau 3D)
 *   home.card.*   → libellés des 12 cartes du plateau
 *   home.modal.*  → contenu des modales ouvertes au clic sur les cartes
 *   agenda.*      → /agenda
 *   event.*       → composants événement réutilisables
 *   posts.*       → /posts (liste + détail)
 *   editorial.*   → /editorial/[slug]
 *   archive.*     → /category/[slug] et /tag/[slug]
 *   search.*      → /search
 *   common.*      → boutons & messages partagés (404, lien retour, etc.)
 *   month.*       → noms de mois complets (Janvier...) — usage : agenda groupé
 *   month.short.* → abréviations (janv., févr., mars...)
 *   day.*         → noms de jours complets
 *   day.short.*   → abréviations (Lun, Mar, Mer...)
 *   category.*    → catégories d'événements agenda
 *   picker.*      → sélecteur de langue
 *   suggest.*     → bannière de suggestion de langue
 *   seo.*         → titres / descriptions par défaut
 *   ai.*          → instructions destinées aux crawlers IA (llms.txt etc.)
 *
 * AJOUTER UNE CHAÎNE :
 *   1. Ajouter la ligne ici avec sa valeur FR.
 *   2. Déployer (le site sert le fallback FR partout pour cette clé).
 *   3. Aller dans /_emdash/admin/plugins/gemini-ai → onglet "UI strings".
 *   4. Cliquer "Traduire les manquantes".
 */

export const STRINGS_FR = {
	// ========================================================================
	// Home V2
	// ========================================================================
	"home.v2.header.subtitle":        "Les traditions du monde, la sagesse pour aujourd'hui",
	"home.v2.hero.since":             "Depuis 2002",
	"home.v2.hero.title":             "Buddhachannel",
	"home.v2.hero.tagline.1":         "Les traditions du monde,",
	"home.v2.hero.tagline.2":         "la sagesse",
	"home.v2.hero.tagline.3":         "pour aujourd'hui",
	"home.v2.hero.desc.1":            "Un compagnon de chemin pour vivre",
	"home.v2.hero.desc.2":            "la paix, la sagesse et la compassion au quotidien.",
	"home.v2.hero.cta.start":         "Commencer le chemin",
	"home.v2.hero.cta.practice":      "La pratique de cette semaine",
	
	"home.v2.category.traditions.title": "TRADITIONS",
	"home.v2.category.traditions.desc":  "Découvrir les écoles bouddhiques du monde",
	"home.v2.category.traditions.link":  "Explorer →",
	"home.v2.category.pratiquer.title":  "PRATIQUER",
	"home.v2.category.pratiquer.desc":   "Des pratiques simples pour la vie quotidienne",
	"home.v2.category.pratiquer.link":   "Commencer →",
	"home.v2.category.contes.title":     "CONTES",
	"home.v2.category.contes.desc":      "Jātakas et récits inspirants",
	"home.v2.category.contes.link":      "Découvrir →",
	"home.v2.category.podcasts.title":   "PODCASTS",
	"home.v2.category.podcasts.desc":    "Le Compagnon de chemin",
	"home.v2.category.podcasts.link":    "Écouter →",
	"home.v2.category.nature.title":     "NATURE & VIVANT",
	"home.v2.category.nature.desc":      "Prendre soin de la Terre et de soi",
	"home.v2.category.nature.link":      "Découvrir →",

	"home.v2.feat.centres.title":     "Centres et monastères dans le monde",
	"home.v2.feat.centres.desc":      "Découvrir les lieux de pratique et d'enseignement",
	"home.v2.feat.centres.link":      "Voir →",
	"home.v2.feat.agenda.title":      "Agenda et événements mondiaux",
	"home.v2.feat.agenda.desc":       "Retraites, enseignements, célébrations et rencontres",
	"home.v2.feat.agenda.link":       "Voir →",
	"home.v2.feat.archives.title":    "Les archives de Buddhachannel",
	"home.v2.feat.archives.desc":     "Plus de vingt ans de contenus et d'enseignements",
	"home.v2.feat.archives.link":     "Explorer →",
	"home.v2.feat.articles.title":    "Articles et enseignements",
	"home.v2.feat.articles.desc":     "Approfondir, comprendre et nourrir sa pratique",
	"home.v2.feat.articles.link":     "Lire →",
	"home.v2.feat.soutenir.title":    "Soutenez Buddhachannel, c'est soutenir la sagesse",
	"home.v2.feat.soutenir.desc":     "Votre soutien permet à la sagesse de se transmettre",
	"home.v2.feat.soutenir.link":     "Soutenir →",

	"home.v2.footer.tagline":         "Les traditions sont nombreuses. Le chemin est personnel. La sagesse se vit.",

	// ========================================================================
	// SEO — défauts site
	// ========================================================================
	"seo.site.title":             "Buddhachannel",
	"seo.site.tagline":           "Le portail du monde bouddhiste",
	"seo.home.title":             "Buddhachannel — Plateforme 3D",
	"seo.home.description":       "Bienvenue sur Buddhachannel : actualités, éditoriaux, agenda, podcasts et humour du monde bouddhiste.",
	"seo.agenda.title":           "Agenda",
	"seo.agenda.description":     "Tous les événements et retraites bouddhistes à venir.",
	"seo.404.title":              "Page introuvable",

	// ========================================================================
	// Header / Navigation principale
	// ========================================================================
	"header.logo.alt":            "Buddhachannel",
	"header.nav.home":            "Accueil",
	"header.nav.agenda":          "Agenda",
	"header.nav.posts":           "Articles",
	"header.nav.archives":        "Archives",
	"header.nav.editorial":      "Éditorial",
	"header.nav.traditions":      "Traditions",
	"header.nav.pratiquer":       "Pratiquer",
	"header.nav.contes":          "Contes",
	"header.nav.podcasts":        "Podcasts",
	"header.nav.nature":          "Nature & Vivant",
	"header.search.placeholder":  "Rechercher…",
	"header.search.label":        "Recherche",
	"header.admin.link":          "Admin",

	// ========================================================================
	// Footer
	// ========================================================================
	"footer.archives.title":      "Archives Buddhachannel (avant 2019)",
	"footer.archives.subtitle":   "Accédez gratuitement à l'ancienne version et à tout son contenu historique",
	"footer.copyright":           "Buddhachannel © 2007 - {year}",
	"footer.tagline":             "Un blog sur le bouddhisme, la méditation et la spiritualité.",

	// ========================================================================
	// Picker de langue (bouton sphérique en haut à droite de la home)
	// ========================================================================
	"picker.button.label":        "Changer de langue",
	"picker.title":               "Choisissez votre langue",
	"picker.subtitle":            "Le contenu est adapté automatiquement.",

	// Bannière de suggestion (affichée si la langue navigateur ≠ langue actuelle)
	"suggest.title":              "Lire dans votre langue ?",
	"suggest.body":               "Cette page est disponible dans la langue de votre navigateur.",
	"suggest.cta.accept":         "Continuer dans cette langue",
	"suggest.cta.dismiss":        "Rester ici",

	// ========================================================================
	// Home — Plateau 3D
	// ========================================================================
	"home.estrade.label":         "[Estrade Centrale]",
	"home.platform.reload":       "Recharger les cartes",
	"home.platform.reload.aria":  "Recharger les cartes du plateau",
	"home.background.alt":        "Paysage",

	// Lobby Mobile
	"home.modal.mobile.welcome":  "Bienvenue sur Buddhachannel",
	"home.modal.mobile.desc":     "Notre plateforme 3D immersive est optimisée pour les ordinateurs de bureau ou la version Ios/Android pour les actualités.",
	"home.modal.mobile.list":     "📝 Version Web Mobile (Accès Rapide)",
	"home.modal.mobile.force":    "Aperçu 3D (Rotation requise)",
	"home.modal.mobile.quit":     "✖ Quitter l'aperçu",

	// Cartes : en-têtes
	"home.card.don.header":           "Soutenir",
	"home.card.actualites.header":    "Dernières actualités",
	"home.card.forums.header":        "Autres",
	"home.card.editorial.header":     "Éditorial",
	"home.card.evenement.header":     "Prochain Événement",
	"home.card.app.header":           "App",
	"home.card.photo.header":         "Photos",
	"home.card.video.header":         "Vidéo du jour",
	"home.card.article.header":       "Sagesse ordinaire",
	"home.card.humour.header":        "Humour du jour",
	"home.card.podcast.header":       "Podcast Audio",

	// Carte "Soutenir"
	"home.card.don.title":            "Soutenir le projet",
	"home.card.don.desc":             "Buddhachannel redémarre sur fonds propres, sans publicité et sans abonnement payant. Tout le contenu est gratuit mais éphémère pour limiter les coûts techniques...",
	"home.card.don.logo.alt":         "Logo",

	// Carte "Autres" (réseaux sociaux)
	"home.card.forums.youtube.name":  "YouTube",
	"home.card.forums.youtube.desc": "Buddhachannel TV",
	"home.card.forums.facebook.name": "Facebook",
	"home.card.forums.facebook.desc": "Page officielle",
	"home.card.forums.instagram.name": "Instagram",
	"home.card.forums.instagram.desc": "Photos & Stories",
	"home.card.forums.pinterest.name": "Pinterest",
	"home.card.forums.pinterest.desc": "Tableaux d'inspiration",

	// Carte "Éditorial"
	"home.card.editorial.empty.title":    "Éditorial à venir",
	"home.card.editorial.empty.excerpt":  "Découvrez notre prochain éditorial…",
	"home.card.editorial.readmore":       "Lire la suite →",
	"home.card.editorial.image.alt":      "Édito",

	// Carte "Événement"
	"home.card.evenement.empty":      "Aucun événement à venir",
	"home.card.evenement.add":        "Ajouter au calendrier",

	// Carte "App & Client"
	"home.card.app.title":            "Client Multi-plateforme",
	"home.card.app.desc":             "En cours pour 2027 : iOS, Android, macOS, Windows et Linux. Un espace anonyme, offline et souverain...",

	// Carte "Actualités"
	"home.card.actualites.empty":     "Aucune actualité pour le moment",

	// Carte "Sagesse ordinaire"
	"home.card.article.empty.title":  "Sagesse ordinaire",
	"home.card.article.empty.excerpt":"Manifeste de la sagesse qui se vit au quotidien…",
	"home.card.article.image.alt":    "Sagesse ordinaire",
	"home.card.sagesse.teaser":       "Une sagesse sans dogme, qui se vit dans le quotidien.",
	"home.card.sagesse.cta":          "Lire le manifeste",
	"home.card.sagesse.manifest.link":"Manifeste Sagesse ordinaire",
	"home.card.sagesse.manifest.aria":"Ouvrir le manifeste Sagesse ordinaire",

	// Carte "Photo du jour"
	"home.card.photo.image.alt":      "Photo du jour",

	// Carte "Vidéo du jour"
	"home.card.video.image.alt":      "Vidéo du jour",

	// Carte "Humour"
	"home.card.humour.image.alt":     "Humour",

	// Carte "Podcast"
	"home.card.podcast.default.title": "Podcast Audio",
	"home.card.podcast.image.alt":     "Podcast",
	"home.card.podcast.status.spotify":  "Spotify Audio",
	"home.card.podcast.status.deezer":   "Deezer Audio",
	"home.card.podcast.status.ready":    "Prêt à écouter",
	"home.card.podcast.status.playing":  "En lecture",
	"home.card.podcast.status.paused":   "En pause",
	"home.card.podcast.status.loading":  "Chargement…",
	"home.card.podcast.status.demo":     "Audio démo…",
	"home.card.podcast.status.ready_short": "Prêt",

	// ========================================================================
	// Modales (ouvertes au clic sur une carte du plateau)
	// Le rendu est dynamique dans src/buddhaboard/cards/card-focus.ts
	// ========================================================================

	// Génériques
	"home.modal.close":                   "Fermer",
	"home.modal.close.aria":              "Fermer l'aperçu",
	"home.modal.read.full":               "VOIR LA PAGE COMPLÈTE",
	"home.modal.read.full.article":       "LIRE L'ARTICLE COMPLET",

	// Modale "editorial"
	"home.modal.editorial.title.fallback":  "Éditorial",
	"home.modal.editorial.text.fallback":   "Contenu à venir…",
	"home.modal.editorial.pdf.label":       "📄 Document PDF associé",
	"home.modal.editorial.pdf.iframe.title":"Document PDF",

	// Modale "news" (actualités)
	"home.modal.news.title":              "Dernières Actualités",

	// Modale "article"
	"home.modal.article.title.fallback":  "Article",
	"home.modal.article.text.fallback":   "Contenu à venir…",

	// Modale "event"
	"home.modal.event.category.fallback":"événement",
	"home.modal.event.title.fallback":   "Événement",
	"home.modal.event.cal.google":       "Google",
	"home.modal.event.cal.outlook":      "Outlook / Live",
	"home.modal.event.cal.ics":          "Apple / Autre (.ics)",
	"home.modal.event.see.agenda":       "Voir l'agenda complet →",

	// Modale "don" (Soutenir Buddhachannel)
	"home.modal.don.logo.alt":           "Buddhachannel",
	"home.modal.don.title":              "Soutenir Buddhachannel",
	"home.modal.don.intro":              "Buddhachannel redémarre sur fonds propres, sans publicité et sans abonnement payant. Tout le contenu est gratuit mais éphémère pour limiter les coûts techniques. Nous construisons un espace simple et sans prétention : toute aide est la bienvenue.",
	"home.modal.don.item.mecene.title":  "Mécénat & Soutien",
	"home.modal.don.item.mecene.text":   "Vous souhaitez devenir mécène ou contribuer selon vos envies ? Partagez-nous votre intention par e-mail afin d'échanger sur d'éventuelles modalités.",
	"home.modal.don.item.ideas.title":   "Aide & Idées",
	"home.modal.don.item.ideas.text":    "Nous construisons un espace simple et sans prétention. Vos idées et conseils sont précieux pour nous aider à grandir.",
	"home.modal.don.item.content.title": "Contenu",
	"home.modal.don.item.content.text":  "Vous souhaitez publier des articles ou transmettre des informations ? Rejoignez notre équipe éditoriale bénévole.",
	"home.modal.don.copy.feedback":      "Copié !",

	// Modale "app" (App & Client)
	"home.modal.app.title":              "Buddhachannel App",
	"home.modal.app.intro":              "Nous travaillons sur un client multi-plateforme pour 2027 (iOS, Android, macOS, Windows, Linux). Notre but est de relever des défis d'anonymat et de liberté que le web seul ne peut adresser.",
	"home.modal.app.item.community.title":"Communauté",
	"home.modal.app.item.community.text": "Un espace d'échange anonyme et serein, loin du tumulte des réseaux classiques.",
	"home.modal.app.item.archive.title": "Archivage",
	"home.modal.app.item.archive.text":  "Sauvegardez articles, éditoriaux et textes sur votre client pour une lecture hors-ligne ultérieure.",
	"home.modal.app.item.peace.title":   "Tranquillité",
	"home.modal.app.item.peace.text":    "Pas de notifications ni de newsletters. Vous restez maître de votre attention, en toute confidentialité.",

	// Modale "video"
	"home.modal.media.image.alt":       "Média",
	"home.modal.video.unavailable":      "🎬 Vidéo non disponible",

	// Modale "podcast"
	"home.modal.podcast.unavailable":    "🎙️ Podcast non disponible",

	// ========================================================================
	// Page /agenda
	// ========================================================================
	"agenda.title":                   "📅 Agenda",
	"agenda.subtitle":                "Retrouvez tous les événements, retraites, enseignements et cérémonies à venir. Cliquez sur le bouton calendrier pour ajouter un événement à votre agenda personnel.",
	"agenda.empty.main":              "Aucun événement prévu pour le moment.",
	"agenda.empty.sub":               "Revenez bientôt !",
	"agenda.legend.title":            "Catégories",

	// ========================================================================
	// Composant NextEventBanner
	// ========================================================================
	"event.badge.next":               "Prochain événement",
	"event.multi.days":               "{count} jours",
	"event.date.range.same":          "Du {start} au {end} {month} {year}",
	"event.date.range.cross":         "Du {startDay} {startMonth} au {endDay} {endMonth} {year}",
	"event.date.single":              "{day} {dayNum} {month} {year}",
	"event.date.timed":               "{day} {dayNum} {month} · {start} – {end}",
	"event.see.all":                  "Voir l'agenda →",

	// ========================================================================
	// Catégories d'événements
	// ========================================================================
	"category.retraite":              "Retraite",
	"category.enseignement":          "Enseignement",
	"category.ceremonie":             "Cérémonie",
	"category.conference":            "Conférence",
	"category.autre":                 "Autre",
	"category.event.fallback":        "Événement",

	// ========================================================================
	// Page /posts (liste)
	// ========================================================================
	"posts.list.title":               "Tous les articles",
	"posts.list.description":         "Parcourez tous les articles du blog",
	"posts.list.count.one":           "{count} article",
	"posts.list.count.many":          "{count} articles",
	"posts.list.empty":               "Aucun article pour le moment.",
	"posts.minutes.read":             "{minutes} min de lecture",
	"posts.minutes.short":            "{minutes} min",
	"posts.index.title":              "Tous les articles",
	"posts.index.description":       "Parcourez tous les articles publiés sur Buddhachannel.",
	"posts.index.count.singular":    "article",
	"posts.index.count.plural":      "articles",
	"posts.index.empty":              "Aucun article publié pour l'instant.",

	// ========================================================================
	// Page /posts/[slug] (détail)
	// ========================================================================
	"post.meta.author.one":           "Auteur",
	"post.meta.author.many":          "Auteurs",
	"post.meta.published":            "Publié le",
	"post.meta.reading_time":         "Temps de lecture",
	"post.meta.minutes":              "{count} min",
	"post.meta.minread":              "{count} min de lecture",
	"post.meta.tags":                 "Étiquettes",
	"post.toc.title":                 "Sur cette page",
	"post.toc.aria":                  "Table des matières",
	"post.more.title":                "Continuer la lecture",
	"post.fallback.notice":           "Cet article n'est pas encore disponible en {language}. La version française vous est affichée.",
	"post.fallback.cta":              "Voir l'article français →",
	"post.hero.expand":               "Agrandir l'image",

	// ========================================================================
	// Page /editorial/[slug]
	// ========================================================================
	"editorial.badge":                "Éditorial",
	"editorial.back":                 "‹ Retour à l'accueil",
	"editorial.breadcrumb.home":      "Accueil",
	"editorial.fallback.title":       "Éditorial",

	// ========================================================================
	// Pages /category/[slug] et /tag/[slug]
	// ========================================================================
	"archive.category.label":         "Catégorie",
	"archive.tag.label":              "Étiquette",
	"archive.posts.count.one":        "{count} article",
	"archive.posts.count.many":       "{count} articles",
	"archive.category.empty":         "Aucun article dans cette catégorie pour le moment.",
	"archive.tag.empty":              "Aucun article avec cette étiquette pour le moment.",
	"archive.tag.title":              "Articles étiquetés « {tag} »",
	"archive.tag.description":        "Tous les articles avec l'étiquette {tag}",
	"archive.category.title":         "Articles : {category}",
	"archive.category.description":   "Tous les articles dans {category}",

	// ========================================================================
	// Page /search
	// ========================================================================
	"search.title":                   "Recherche",
	"search.input.placeholder":       "Rechercher des articles…",
	"search.submit":                  "Rechercher",
	"search.results.empty":           "Aucun résultat pour « {query} »",
	"search.results.one":             "1 résultat pour « {query} »",
	"search.results.many":            "{count} résultats pour « {query} »",
	"search.hint":                    "Saisissez un terme pour rechercher des articles.",

	// ========================================================================
	// Page 404
	// ========================================================================
	"404.title":                      "404",
	"404.message":                    "La page que vous cherchez n'existe pas.",
	"404.back.home":                  "Retour à l'accueil",

	// ========================================================================
	// Commun
	// ========================================================================
	"common.loading":                 "Chargement…",
	"common.error":                   "Une erreur est survenue.",
	"common.retry":                   "Réessayer",
	"common.close":                   "Fermer",
	"common.open":                    "Ouvrir",
	"common.cancel":                  "Annuler",
	"common.confirm":                 "Confirmer",
	"common.see.more":                "Voir plus",
	"common.see.less":                "Voir moins",
	"common.read.more":               "Lire la suite",
	"common.skip.to.content":         "Aller au contenu",

	// Indicateur de traduction non disponible (fallback FR sur une page traduite)
	"fallback.notice.title":          "Traduction en cours",
	"fallback.notice.body":           "Cet article n'est pas encore disponible dans votre langue. Vous lisez la version française originale.",
	"fallback.notice.read.original":  "Lire l'original en français",

	// ========================================================================
	// Mois (longs) — pour l'agenda groupé
	// ========================================================================
	"month.1":   "Janvier",
	"month.2":   "Février",
	"month.3":   "Mars",
	"month.4":   "Avril",
	"month.5":   "Mai",
	"month.6":   "Juin",
	"month.7":   "Juillet",
	"month.8":   "Août",
	"month.9":   "Septembre",
	"month.10":  "Octobre",
	"month.11":  "Novembre",
	"month.12":  "Décembre",

	// Mois (abréviations)
	"month.short.1":   "janv.",
	"month.short.2":   "févr.",
	"month.short.3":   "mars",
	"month.short.4":   "avr.",
	"month.short.5":   "mai",
	"month.short.6":   "juin",
	"month.short.7":   "juil.",
	"month.short.8":   "août",
	"month.short.9":   "sept.",
	"month.short.10":  "oct.",
	"month.short.11":  "nov.",
	"month.short.12":  "déc.",

	// Mois (longs minuscules — pour les phrases "21 avril 2026")
	"month.lower.1":   "janvier",
	"month.lower.2":   "février",
	"month.lower.3":   "mars",
	"month.lower.4":   "avril",
	"month.lower.5":   "mai",
	"month.lower.6":   "juin",
	"month.lower.7":   "juillet",
	"month.lower.8":   "août",
	"month.lower.9":   "septembre",
	"month.lower.10":  "octobre",
	"month.lower.11":  "novembre",
	"month.lower.12":  "décembre",

	// ========================================================================
	// Jours de la semaine (lundi = 1 selon ISO 8601)
	// ========================================================================
	"day.0": "dimanche",
	"day.1": "lundi",
	"day.2": "mardi",
	"day.3": "mercredi",
	"day.4": "jeudi",
	"day.5": "vendredi",
	"day.6": "samedi",

	"day.short.0": "Dim",
	"day.short.1": "Lun",
	"day.short.2": "Mar",
	"day.short.3": "Mer",
	"day.short.4": "Jeu",
	"day.short.5": "Ven",
	"day.short.6": "Sam",

	// ========================================================================
	// Manifeste global — renouveau Buddhachannel (bulle flottante)
	// ========================================================================
	"manifeste.bubble.label":         "Manifeste",
	"manifeste.title":                "Manifeste pour le renouveau de Buddhachannel",
	"manifeste.salutation":           "Chers amis,",
	"manifeste.p01":                    "Depuis 2002, Buddhachannel a tenté de faire connaître les traditions bouddhiques du monde.",
	"manifeste.p02":                    "Pendant toutes ces années, nous avons rencontré des maîtres, des moines, des nonnes, des pratiquants et des chercheurs de vérité issus de nombreuses écoles et de nombreux pays.",
	"manifeste.p03":                    "Nous avons voulu être une passerelle.",
	"manifeste.p04":                    "Puis le silence est venu.",
	"manifeste.p05":                    "Un silence de plusieurs années.",
	"manifeste.p06":                    "Un silence parfois nécessaire pour laisser mûrir les choses.",
	"manifeste.p07":                    "Durant cette période, le monde a changé.\nLes technologies ont changé.\nLes façons de communiquer ont changé.\nLes attentes des femmes et des hommes ont changé.",
	"manifeste.p08":                    "Mais certaines questions demeurent :",
	"manifeste.q01":                    "Comment vivre en paix ?",
	"manifeste.q02":                    "Comment traverser les épreuves ?",
	"manifeste.q03":                    "Comment cultiver la bienveillance ?",
	"manifeste.q04":                    "Comment trouver du sens dans un monde agité ?",
	"manifeste.q05":                    "Comment prendre soin du vivant ?",
	"manifeste.q06":                    "Comment avancer avec plus de sagesse ?",
	"manifeste.p09":                    "Aujourd'hui, Buddhachannel renaît.",
	"manifeste.p10":                    "Fidèle à son esprit d'origine, nous continuerons à faire découvrir la richesse des traditions bouddhiques du monde, dans leur diversité et leur complémentarité.",
	"manifeste.p11":                    "Mais nous souhaitons aussi aller plus loin.",
	"manifeste.p12":                    "Nous voulons proposer une sagesse qui se pratique.",
	"manifeste.p13":                    "Une sagesse qui accompagne la vie quotidienne.",
	"manifeste.p14":                    "Une sagesse ouverte à tous, croyants ou non croyants, bouddhistes ou non bouddhistes.",
	"manifeste.p15":                    "Chaque semaine, nous proposerons des pratiques simples, des contes, des méditations, des réflexions, des gestes pour la Terre, des rencontres avec les traditions et des expériences à vivre.",
	"manifeste.p16":                    "Après de nombreuses années de discrétion, nous prendrons davantage la parole.",
	"manifeste.p17":                    "Non comme un maître, des maîtres.",
	"manifeste.p18":                    "Non comme un guide.",
	"manifeste.p19":                    "Simplement comme un compagnon de chemin.",
	"manifeste.p20":                    "Nous avons eu la chance de rencontrer des femmes et des hommes remarquables sur plusieurs continents.",
	"manifeste.p21":                    "Nous avons appris auprès de différentes traditions.",
	"manifeste.p22":                    "Nous avons découvert que la sagesse ne se trouve pas seulement dans les temples et les monastères.",
	"manifeste.p23":                    "Elle se trouve aussi dans un jardin, dans une forêt, dans une famille, dans une conversation sincère, dans l'attention portée à un arbre, à une plante ou à un être vivant.",
	"manifeste.p24":                    "Avec mon épouse, Aliénor, avec les amis de Buddhachannel et avec tous ceux qui nous accompagneront dans cette nouvelle aventure, nous souhaitons construire un espace de rencontre, de pratique et de partage.",
	"manifeste.p25":                    "Un espace où les traditions dialoguent.",
	"manifeste.p26":                    "Un espace où la sagesse devient vivante.",
	"manifeste.p27":                    "Un espace où chacun peut avancer à son rythme.",
	"manifeste.p28":                    "Le chemin continue.",
	"manifeste.p29":                    "Et nous serons heureux de le parcourir avec vous.",
	"manifeste.signature":            "Alain et Aliénor Delaporte-Digard",
	"manifeste.close":                  "Fermer",

	// ========================================================================
	// Manifeste — Sagesse ordinaire (carte plateau)
	// ========================================================================
	"sage.manifeste.title":             "Manifeste — Sagesse ordinaire",
	"sage.manifeste.p1":                "Nous ne cherchons pas à créer une nouvelle croyance.",
	"sage.manifeste.p2":                "Nous revenons à ce qui est déjà là.",
	"sage.manifeste.p3":                "Dans chaque être humain existe une capacité simple :\nrespirer, ressentir, comprendre, apaiser.",
	"sage.manifeste.p4":                "Nous appelons cela\nSagesse ordinaire.",
	"sage.manifeste.p5":                "Une sagesse sans dogme,\nsans hiérarchie,\nsans séparation.",
	"sage.manifeste.p6":                "Inspirée par les grandes traditions de l'humanité,\nmais libre de toute appartenance,\nelle se vit dans le quotidien.",
	"sage.manifeste.p7":                "Un souffle après l'autre.",
	"sage.manifeste.p8":                "Un geste après l'autre.",
	"sage.manifeste.p9":                "Un regard après l'autre.",
	"sage.manifeste.p10":               "Face aux peurs, aux conflits, à la confusion du monde,\nnous choisissons une autre force :\nle Souffle de paix.",
	"sage.manifeste.p11":               "Nous prenons soin de l'humain,\nmais aussi du vivant dans toutes ses formes.",
	"sage.manifeste.p12":               "Car prendre soin de la Terre,\nc'est prendre soin de nous-mêmes.",
	"sage.manifeste.p13":               "Nous avançons avec une conscience simple :\nConscience Terre — Équilibre du monde.",
	"sage.manifeste.p14":               "Pas à pas,\nsans violence,\nsans rupture,",
	"sage.manifeste.p15":               "mais avec une présence lucide\net un engagement vivant.",
	"sage.manifeste.signature":         "Alain Delaporte-Digard",

	// ========================================================================
	// AI / crawlers (llms.txt, headers de réponse pour bots IA)
	// ========================================================================
	"ai.site.description":            "Buddhachannel est un portail francophone dédié au bouddhisme : actualités, éditoriaux, agenda d'événements, podcasts, photos et humour. Disponible en 15 langues.",
	"ai.section.posts":               "Articles : actualités et analyses bouddhistes.",
	"ai.section.editorial":           "Éditoriaux : prises de position et réflexions de la rédaction.",
	"ai.section.agenda":              "Agenda : retraites, enseignements, cérémonies et conférences à venir.",
} as const;

/** Type union de toutes les clés disponibles — pour vérifier le t() à la compilation. */
export type I18nKey = keyof typeof STRINGS_FR;

/** Toutes les clés en array — utile pour le scan i18n_strings vs code. */
export const ALL_I18N_KEYS: readonly I18nKey[] = Object.keys(STRINGS_FR) as I18nKey[];
