/**
 * Sky Menu — composant flottant en haut du plateau.
 * Le HTML est embarqué via Vite (`?raw`) ; pas de fetch runtime.
 *
 * Multilingue : après injection du HTML statique, on patche les liens
 * pour utiliser le préfixe de locale courant (via window.__BC_I18N__)
 * et les libellés traduits (via window.__bcT()).
 */
import html from './sky-menu.html?raw';

/** Archives historiques — sous-domaine dédié */
const ARCHIVES_URL = 'https://archive.buddhachannel.tv';

/**
 * Construit un path localisé à partir d'un path canonique et d'un préfixe.
 * FR n'est jamais préfixé (politique : FR à la racine).
 */
function localize(path: string, prefix: string): string {
    if (!prefix || prefix === 'fr') return path;
    if (path === '/') return `/${prefix}/`;
    return `/${prefix}${path}`;
}

export function mountSkyMenu(container: HTMLElement | null) {
    if (!container) return;
    container.innerHTML = html;

    // Lecture du contexte i18n injecté par index.astro
    const i18n = (window as any).__BC_I18N__;
    const prefix: string = i18n?.prefix || 'fr';
    const t = (window as any).__bcT || ((k: string) => k);

    // Mapping : href canonique → clé i18n pour le libellé
    const linkMap: Record<string, string> = {
        '/agenda': 'header.nav.agenda',
        '/posts':  'header.nav.posts',
    };

    container.querySelectorAll<HTMLAnchorElement>('.sky-menu__link').forEach((a) => {
        const canonical = a.getAttribute('href') || '/';

        // Lien externe (Archives) — pas de localisation, nouvel onglet
        if (a.classList.contains('sky-menu__link--external') || canonical.startsWith('http')) {
            a.href = ARCHIVES_URL;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.textContent = t('header.nav.archives');
            return;
        }

        a.href = localize(canonical, prefix);
        const key = linkMap[canonical];
        if (key) {
            a.textContent = t(key);
        }
    });

    // Patch aussi le logo pour qu'il redirige vers la home localisée
    const logo = container.querySelector<HTMLImageElement>('.sky-menu__logo');
    if (logo?.parentElement?.tagName !== 'A') {
        // Le logo n'est pas dans un <a>, on wrappe ou on ajoute un listener
        logo?.addEventListener('click', () => {
            window.location.href = localize('/', prefix);
        });
        if (logo) logo.style.cursor = 'pointer';
    }
}
