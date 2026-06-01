/**
 * Card Toolbox — palette latérale pour ajouter des cartes / exporter la config.
 *
 * Usage :
 *   import { mountCardToolbox } from '@/ui/card-toolbox/index';
 *   mountCardToolbox(document.body, { onAddCard, onExportConfig });
 *
 * Ne dépend d’aucune globale ; les actions sont des callbacks injectés.
 */
import { eventBus } from '../../core/EventBus';
import html from './card-toolbox.html?raw';

export function mountCardToolbox(container, { onAddCard, onExportConfig } = {}) {
    if (!container) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    const node = wrap.firstElementChild as HTMLElement;
    container.prepend(node);

    node.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        const closeBtn = target.closest('.toolbox-close');
        if (closeBtn) {
            node.classList.add('card-toolbox--hidden');
            return;
        }

        const addBtn = target.closest('[data-add-card]') as HTMLElement;
        if (addBtn) {
            const id = addBtn.dataset.addCard;
            onAddCard?.(id, addBtn);
            return;
        }
        const actionBtn = target.closest('[data-action]') as HTMLElement;
        if (actionBtn) {
            const action = actionBtn.dataset.action;
            if (action === 'export-config') onExportConfig?.(actionBtn);
        }
    });

    eventBus.on('CARD_VANISHED', () => {
        node.classList.remove('card-toolbox--hidden');
    });

    return node;
}
