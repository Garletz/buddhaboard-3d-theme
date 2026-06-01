/**
 * Recharge les cartes du plateau (sans recharger la page).
 * Sauvegarde le HTML SSR au premier chargement, et le restaure au reload.
 * Joue la séquence sonore en même temps (le clic utilisateur débloque l'audio).
 */
import Animations from '../cards/animations';
import { unlockAudio } from '../audio/audio-context';
import { store } from '../core/Store';
import Physics from './physics';

const SSR_SNAPSHOT_KEY = 'bc_platform_ssr_html';

/** Sauvegarde du HTML SSR initial pour pouvoir le restaurer au reload */
let savedPlatformHTML: string | null = null;

function getDefaultPlatformHTML(): string | null {
    try {
        const fromSession = sessionStorage.getItem(SSR_SNAPSHOT_KEY);
        if (fromSession) return fromSession;
    } catch {
        /* ignore */
    }
    return savedPlatformHTML;
}

export function savePlatformHTML(): void {
    const platform = document.getElementById('platform-top');
    if (!platform) return;
    if (!savedPlatformHTML) {
        savedPlatformHTML = platform.innerHTML;
    }
    try {
        sessionStorage.setItem(SSR_SNAPSHOT_KEY, platform.innerHTML);
    } catch {
        /* ignore */
    }
}

export async function reloadPlatformCards() {
    await unlockAudio();
    const platform = document.getElementById('platform-top');
    const defaultHTML = getDefaultPlatformHTML();
    if (!platform || !defaultHTML) return;

    // Effacer les dispositions manuelles (localStorage + mémoire)
    store.clearLayout();

    // Restaurer le HTML SSR du serveur (snapshot pris avant localStorage)
    platform.innerHTML = defaultHTML;

    // Ré-enregistrer les positions par défaut pour les prochains chargements
    store.syncFromDOM(platform);

    if (typeof window.Draggable !== 'undefined' && window.Draggable.init) {
        window.Draggable.init();
    }
    Physics.updateAllElevations?.();

    const regularCards = [
        ...platform.querySelectorAll('.drag-card:not(.estrade-block)'),
    ];
    Animations.playCardsEntranceWithSounds(regularCards);
}

export function setupReloadButton(selector = '#platform-reload-cards') {
    const btn = document.querySelector(selector);
    if (!btn) return;
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        reloadPlatformCards().catch((err) =>
            console.error('[Platform reload]', err)
        );
    });
}
