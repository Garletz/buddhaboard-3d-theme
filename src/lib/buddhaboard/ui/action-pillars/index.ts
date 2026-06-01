import html from './action-pillars.html?raw';

/**
 * Construit un path localisé à partir d'un path canonique et d'un préfixe.
 * FR n'est jamais préfixé (politique : FR à la racine).
 */
function localize(path: string, prefix: string): string {
    if (!prefix || prefix === 'fr') return path;
    if (path === '/') return `/${prefix}/`;
    return `/${prefix}${path}`;
}

export function mountActionPillars(container: any) {
    if (!container) return;
    container.innerHTML = html;

    // Lecture du préfixe locale courant
    const i18n = (window as any).__BC_I18N__;
    const prefix: string = i18n?.prefix || 'fr';

    const pYellow = container.querySelector('.action-pillar--yellow');
    const pBlue = container.querySelector('.action-pillar--blue');
    const pOrange = container.querySelector('.action-pillar--orange');
    const pPink = container.querySelector('.action-pillar--pink');

    if (pYellow) {
        pYellow.addEventListener('click', (e: MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            window.location.href = localize('/agenda', prefix);
        });
    }

    if (pBlue) {
        pBlue.addEventListener('click', (e: MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            const card = document.getElementById('app-mobile');
            if (card && (window as any).CardFocus) {
                (window as any).CardFocus.open(card);
            }
        });
    }

    if (pOrange) {
        pOrange.addEventListener('click', (e: MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            const card = document.getElementById('app-mobile');
            if (card && (window as any).CardFocus) {
                (window as any).CardFocus.open(card);
            }
        });
    }

    if (pPink) {
        pPink.addEventListener('click', (e: MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            const card = document.getElementById('don');
            if (card && (window as any).CardFocus) {
                (window as any).CardFocus.open(card);
            }
        });
    }
}

