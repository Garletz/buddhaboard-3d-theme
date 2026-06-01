/* =============================================
   APERÇU CARTE — GSAP : ouverture fluide ; fermeture = disparition du clone
   + fondu du voile (pas d’animation de « retour » vers la carte plateau).
   ============================================= */

import gsap from 'gsap';
import { eventBus } from '../core/EventBus';
import { SOCIAL_LINKS } from "$lib/social-links";

/**
 * Helper i18n pour les modales générées par ce fichier en JS pur.
 * Le payload est injecté côté serveur par pages/index.astro dans
 * `<script id="bc-i18n-payload">` et exposé via window.__bcT.
 *
 * Fallback : retourne la clé telle quelle si le payload n'est pas chargé
 * (utile si ce script tourne hors de la home).
 */
function bcT(key: string, params?: Record<string, string | number>): string {
    const t = typeof window !== 'undefined' ? (window as any).__bcT : null;
    return t ? t(key, params) : key;
}

function bcLocaleBcp47(): string {
    if (typeof window === 'undefined') return 'fr-FR';
    const payload = (window as any).__BC_I18N__;
    return payload?.locale || 'fr-FR';
}

function bcAgendaHref(): string {
    if (typeof window === 'undefined') return '/agenda';
    const payload = (window as any).__BC_I18N__;
    return payload?.agendaHref || '/agenda';
}

const reduceMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const EASE = {
    envIn: 'power2.out',
    hero: 'expo.out',
    heroIn: 'power3.out',
    out: 'power3.inOut',
};

const DUR = {
    openEnv: 0.55,
    openHero: 1.05,
    openFast: 0.12,
    close: 0.85,
    closeHero: 0.72,
};

let rootLayer: HTMLElement | null = null;
let active = false;
let sourceCard: HTMLElement | null = null;
let closeBtn: HTMLButtonElement | null = null;
let escapeHandler: ((e: KeyboardEvent) => void) | null = null;
let onResizeHandler: (() => void) | null = null;
let resizeRaf: number | null = null;
let openTimeline: gsap.core.Timeline | null = null;

function ensureRoot() {
    if (rootLayer) return rootLayer;
    rootLayer = document.createElement('div');
    rootLayer.id = 'card-focus-root';
    rootLayer.className = 'card-focus-root';
    rootLayer.setAttribute('aria-hidden', 'true');
    rootLayer.innerHTML = `
        <div class="card-focus-aura" aria-hidden="true"></div>
        <div class="card-focus-backdrop" aria-hidden="true"></div>
        <div class="card-focus-vignette" aria-hidden="true"></div>
        <div class="card-focus-layer-cards">
            <div class="card-focus-stage"></div>
        </div>
        <button type="button" class="card-focus-close" aria-label="${bcT('home.modal.close.aria')}">✕</button>
    `;
    document.body.appendChild(rootLayer);
    closeBtn = rootLayer.querySelector('.card-focus-close') as HTMLButtonElement;
    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            close();
        });
    }
    const backdrop = rootLayer.querySelector('.card-focus-backdrop');
    if (backdrop) {
        backdrop.addEventListener('click', () => close());
    }
    return rootLayer;
}

function stripCloneControls(clone: HTMLElement) {
    clone
        .querySelectorAll('.card-move-btn, .card-resize-btn, .resizer')
        .forEach((n) => n.remove());
}

function setParallax(on: boolean) {
    if (typeof window !== 'undefined' && (window as any).Platform && (window as any).Platform.setParallax) {
        try {
            (window as any).Platform.setParallax(on);
        } catch (_) { }
    }
}

/**
 * Enrich the clone's content area based on data-modal-type.
 * Replaces the card's small preview with a full-featured modal layout.
 */
function enrichCloneContent(clone: HTMLElement, sourceCard: HTMLElement, type: string) {
    const contentEl = clone.querySelector('.drag-card__content');
    if (!contentEl) return;

    const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    if (type === 'editorial') {
        const title = sourceCard.getAttribute('data-modal-title') || '';
        const date = sourceCard.getAttribute('data-modal-date') || '';
        const excerpt = sourceCard.getAttribute('data-modal-excerpt') || '';
        const pdf = sourceCard.getAttribute('data-modal-pdf') || '';

        contentEl.innerHTML = `
            <div class="modal-editorial">
                <h2 class="modal-editorial__title">${escapeHtml(title) || bcT('home.modal.editorial.title.fallback')}</h2>
                ${date ? `<time class="modal-editorial__date">${escapeHtml(date)}</time>` : ''}
                <div class="modal-editorial__divider"></div>
                <p class="modal-editorial__text">${escapeHtml(excerpt) || bcT('home.modal.editorial.text.fallback')}</p>
                ${pdf ? `
                    <div class="modal-editorial__pdf">
                        <div class="modal-editorial__pdf-label">${bcT('home.modal.editorial.pdf.label')}</div>
                        <iframe src="${escapeHtml(pdf)}" class="modal-editorial__pdf-embed" title="${bcT('home.modal.editorial.pdf.iframe.title')}"></iframe>
                    </div>
                ` : ''}
            </div>
        `;
    } else if (type === 'news') {
        const items = Array.from(sourceCard.querySelectorAll('.news-item'));
        contentEl.innerHTML = `
            <div class="modal-news">
                <h2 class="modal-news__header" style="color: var(--bc-orange, #F7941D); font-size: 24px; font-weight: 800; margin-bottom: 24px; text-transform: uppercase;">${bcT('home.modal.news.title')}</h2>
                <div class="modal-news__list" style="display: flex; flex-direction: column; gap: 20px;">
                    ${items.map(item => {
                        const date = item.querySelector('.news-date')?.textContent || '';
                        const title = item.querySelector('.news-title')?.textContent || '';
                        const excerpt = item.querySelector('.news-excerpt')?.textContent || '';
                        const href = item.querySelector('.news-link')?.getAttribute('href') || '#';
                        return `
                            <div class="modal-news__item" style="padding: 16px; background: rgba(247, 148, 29, 0.05); border-radius: 12px; display: flex; align-items: center; justify-content: space-between; gap: 20px; transition: background 0.3s;">
                                <div style="flex: 1;">
                                    <div style="font-size: 11px; color: #999; margin-bottom: 4px; font-weight: 700;">${escapeHtml(date)}</div>
                                    <h3 style="font-size: 18px; font-weight: 700; color: #1f1a14; margin: 0 0 4px 0;">${escapeHtml(title)}</h3>
                                    <p style="font-size: 13px; color: #666; margin: 0; line-height: 1.4;">${escapeHtml(excerpt)}</p>
                                </div>
                                <a href="${escapeHtml(href)}" class="modal-news__item-btn" style="width: 44px; height: 44px; background: var(--bc-orange, #F7941D); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; text-decoration: none; font-size: 20px; transition: transform 0.3s, box-shadow 0.3s; flex-shrink: 0;">
                                    →
                                </a>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    } else if (type === 'event') {
        const raw = sourceCard.getAttribute('data-modal-event') || '';
        const icsUrl = sourceCard.getAttribute('data-modal-ics') || '';
        let evt: any = {};
        try { evt = JSON.parse(raw); } catch (_) { }

        const catColors: Record<string, string> = {
            retraite: '#D4A017', enseignement: '#3B82F6', ceremonie: '#8B5CF6',
            conference: '#059669', autre: '#6B7280',
        };
        const catColor = catColors[evt.category] || catColors.autre;

        const bcp47 = bcLocaleBcp47();
        const fmtDate = (iso: string) => {
            try {
                return new Date(iso).toLocaleDateString(bcp47, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
            } catch (_) { return iso; }
        };

        // Catégorie : on cherche d'abord category.{slug} (traduit), sinon fallback "événement".
        const catKey = evt.category ? `category.${evt.category}` : '';
        const translated = catKey ? bcT(catKey) : '';
        const catLabel = (translated && translated !== catKey)
            ? translated
            : (evt.category || bcT('home.modal.event.category.fallback'));

        contentEl.innerHTML = `
            <div class="modal-event">
                <span class="modal-event__badge" style="background: ${catColor};">${escapeHtml(catLabel)}</span>
                <h2 class="modal-event__title">${escapeHtml(evt.title || bcT('home.modal.event.title.fallback'))}</h2>
                <div class="modal-event__meta">
                    <div class="modal-event__meta-row">📅 <strong>${fmtDate(evt.startDate)}</strong></div>
                    ${evt.endDate && evt.endDate !== evt.startDate ? `<div class="modal-event__meta-row">→ ${fmtDate(evt.endDate)}</div>` : ''}
                    ${evt.location ? `<div class="modal-event__meta-row">📍 ${escapeHtml(evt.location)}</div>` : ''}
                </div>
                ${evt.description ? `
                    <div class="modal-event__divider"></div>
                    <p class="modal-event__desc">${escapeHtml(evt.description)}</p>
                ` : ''}
                <div class="modal-event__actions">
                    <div style="display: flex; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; justify-content: center;">
                        <a href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(evt.title)}&dates=${evt.startDate.replace(/[-:]/g, '').split('.')[0]}Z/${(evt.endDate || evt.startDate).replace(/[-:]/g, '').split('.')[0]}Z&details=${encodeURIComponent(evt.description || '')}&location=${encodeURIComponent(evt.location || '')}" 
                           target="_blank" class="modal-event__cal-btn google" style="background: #4285F4; color: white; border: none;">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="margin-right: 6px;"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11zM7 11h5v5H7z"/></svg>
                            ${bcT('home.modal.event.cal.google')}
                        </a>
                        <a href="https://outlook.live.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(evt.title)}&startdt=${evt.startDate}&enddt=${evt.endDate || evt.startDate}&body=${encodeURIComponent(evt.description || '')}&location=${encodeURIComponent(evt.location || '')}" 
                           target="_blank" class="modal-event__cal-btn outlook" style="background: #0078d4; color: white; border: none;">
                            ${bcT('home.modal.event.cal.outlook')}
                        </a>
                        ${icsUrl ? `<a href="${escapeHtml(icsUrl)}" download="evenement.ics" class="modal-event__cal-btn ics" style="background: var(--bc-orange, #F7941D); color: white; border: none;">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
                            ${bcT('home.modal.event.cal.ics')}
                        </a>` : ''}
                    </div>
                    <a href="${bcAgendaHref()}" class="modal-event__agenda-btn">${bcT('home.modal.event.see.agenda')}</a>
                </div>
            </div>
        `;
    } else if (type === 'article') {
        const title = sourceCard.getAttribute('data-modal-title') || '';
        const date = sourceCard.getAttribute('data-modal-date') || '';
        const excerpt = sourceCard.getAttribute('data-modal-excerpt') || '';

        // Retirer le flex row de la mini-carte — sinon la modale desktop garde un layout étroit
        contentEl.removeAttribute('style');

        // Keep the image from the clone if it exists
        const videoEl = clone.querySelector('.drag-card__video');
        const imgEl = clone.querySelector('.article-thumb img, .drag-card__video img');
        const imgSrc = imgEl?.getAttribute('src') || '';

        contentEl.innerHTML = `
            <div class="modal-article">
                ${imgSrc ? `<img src="${imgSrc}" alt="" class="modal-article__hero" />` : ''}
                <h2 class="modal-article__title">${escapeHtml(title) || bcT('home.modal.article.title.fallback')}</h2>
                ${date ? `<time class="modal-article__date">${escapeHtml(date)}</time>` : ''}
                <div class="modal-article__divider"></div>
                <p class="modal-article__text">${escapeHtml(excerpt) || bcT('home.modal.article.text.fallback')}</p>
                ${sourceCard.id === 'article' ? `
                <button type="button" class="modal-article__sage-manifest" data-sage-manifest>
                    ${escapeHtml(bcT('home.card.sagesse.manifest.link'))}
                </button>` : ''}
            </div>
        `;

        // Remove the small thumbnail if it was cloned
        if (videoEl) videoEl.remove();
    } else if (type === 'don') {
        contentEl.innerHTML = `
            <div class="modal-don">
                <div class="modal-don__intro">
                    <img src="/logosimple.png" alt="${bcT('home.modal.don.logo.alt')}" class="modal-don__logo" />
                    <h2 class="modal-don__title">${bcT('home.modal.don.title')}</h2>
                    <p class="modal-don__text">${bcT('home.modal.don.intro')}</p>
                </div>
                
                <div class="modal-don__grid">
                    <div class="modal-don__item">
                        <div class="modal-don__item-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                            </svg>
                        </div>
                        <h3 class="modal-don__item-title">${bcT('home.modal.don.item.mecene.title')}</h3>
                        <p class="modal-don__item-text">${bcT('home.modal.don.item.mecene.text')}</p>
                        <button class="modal-don__copy-btn" data-copy="info@buddhachannel.tv">
                            <span>info@buddhachannel.tv</span>
                            <svg class="modal-don__copy-icon" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                        </button>
                    </div>
                    
                    <div class="modal-don__item">
                        <div class="modal-don__item-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <circle cx="12" cy="12" r="5"></circle>
                                <line x1="12" y1="1" x2="12" y2="3"></line>
                                <line x1="12" y1="21" x2="12" y2="23"></line>
                                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                                <line x1="1" y1="12" x2="3" y2="12"></line>
                                <line x1="21" y1="12" x2="23" y2="12"></line>
                                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                            </svg>
                        </div>
                        <h3 class="modal-don__item-title">${bcT('home.modal.don.item.ideas.title')}</h3>
                        <p class="modal-don__item-text">${bcT('home.modal.don.item.ideas.text')}</p>
                        <button class="modal-don__copy-btn" data-copy="info@buddhachannel.tv">
                            <span>info@buddhachannel.tv</span>
                            <svg class="modal-don__copy-icon" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                        </button>
                    </div>
                    
                    <div class="modal-don__item">
                        <div class="modal-don__item-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </div>
                        <h3 class="modal-don__item-title">${bcT('home.modal.don.item.content.title')}</h3>
                        <p class="modal-don__item-text">${bcT('home.modal.don.item.content.text')}</p>
                        <button class="modal-don__copy-btn" data-copy="info@buddhachannel.tv">
                            <span>info@buddhachannel.tv</span>
                            <svg class="modal-don__copy-icon" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        `;
    } else if (type === 'app') {
        contentEl.innerHTML = `
            <div class="modal-don">
                <div class="modal-don__intro">
                    <div style="font-size: 40px; margin-bottom: 12px;">🚧</div>
                    <h2 class="modal-don__title">${bcT('home.modal.app.title')}</h2>
                    <p class="modal-don__text">${bcT('home.modal.app.intro')}</p>
                </div>
                <div class="modal-don__grid">
                    <div class="modal-don__item">
                        <div class="modal-don__item-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                <circle cx="9" cy="7" r="4"></circle>
                            </svg>
                        </div>
                        <h3 class="modal-don__item-title">${bcT('home.modal.app.item.community.title')}</h3>
                        <p class="modal-don__item-text">${bcT('home.modal.app.item.community.text')}</p>
                    </div>
                    
                    <div class="modal-don__item">
                        <div class="modal-don__item-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                <polyline points="7 10 12 15 17 10"></polyline>
                            </svg>
                        </div>
                        <h3 class="modal-don__item-title">${bcT('home.modal.app.item.archive.title')}</h3>
                        <p class="modal-don__item-text">${bcT('home.modal.app.item.archive.text')}</p>
                    </div>
                    
                    <div class="modal-don__item">
                        <div class="modal-don__item-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                        </div>
                        <h3 class="modal-don__item-title">${bcT('home.modal.app.item.peace.title')}</h3>
                        <p class="modal-don__item-text">${bcT('home.modal.app.item.peace.text')}</p>
                    </div>
                </div>
            </div>`;
    } else if (type === 'social') {
        contentEl.innerHTML = `
            <div class="modal-social">
                <h2 class="modal-social__title">${bcT('home.card.forums.header')}</h2>
                <div class="modal-social__grid">
                    <a href="${SOCIAL_LINKS.youtube}" target="_blank" rel="noopener" class="modal-social__link modal-social__link--youtube">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                        <span class="modal-social__name">${bcT('home.card.forums.youtube.name')}</span>
                        <span class="modal-social__desc">${bcT('home.card.forums.youtube.desc')}</span>
                    </a>
                    <a href="${SOCIAL_LINKS.facebook}" target="_blank" rel="noopener" class="modal-social__link modal-social__link--facebook">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                        <span class="modal-social__name">${bcT('home.card.forums.facebook.name')}</span>
                        <span class="modal-social__desc">${bcT('home.card.forums.facebook.desc')}</span>
                    </a>
                    <a href="${SOCIAL_LINKS.instagram}" target="_blank" rel="noopener" class="modal-social__link modal-social__link--instagram">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                        <span class="modal-social__name">${bcT('home.card.forums.instagram.name')}</span>
                        <span class="modal-social__desc">${bcT('home.card.forums.instagram.desc')}</span>
                    </a>
                    <a href="${SOCIAL_LINKS.pinterest}" target="_blank" rel="noopener" class="modal-social__link modal-social__link--pinterest">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 01.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z"/></svg>
                        <span class="modal-social__name">${bcT('home.card.forums.pinterest.name')}</span>
                        <span class="modal-social__desc">${bcT('home.card.forums.pinterest.desc')}</span>
                    </a>
                </div>
            </div>
        `;
    } else if (type === 'media') {
        const imgEl = sourceCard.querySelector('img');
        const imgSrc = imgEl?.getAttribute('src') || '';
        const captionEl = sourceCard.querySelector('.drag-card__content > div:last-child');
        const caption = captionEl?.textContent || '';
        
        contentEl.innerHTML = `
            <div class="modal-media" style="display: flex; flex-direction: column; align-items: center; gap: 24px; padding: 10px; height: 100%; justify-content: center;">
                ${imgSrc ? `
                    <div style="width: 100%; flex: 1; display: flex; align-items: center; justify-content: center; overflow: hidden;">
                        <img src="${imgSrc}" alt="${bcT('home.modal.media.image.alt')}" style="max-width: 100%; max-height: 100%; object-fit: contain; display: block; border-radius: 4px;" />
                    </div>
                ` : ''}
                ${caption ? `<div style="font-style: italic; font-size: 14px; color: #666; text-align: center; max-width: 90%; line-height: 1.5;">${escapeHtml(caption)}</div>` : ''}
            </div>
        `;
    } else if (type === 'video') {
        const iframe = sourceCard.querySelector('iframe');
        let src = iframe?.getAttribute('src') || '';
        
        // Autoplay logic (attempt with sound since triggered by user click)
        if (src && !src.includes('autoplay=1')) {
            src += (src.includes('?') ? '&' : '?') + 'autoplay=1';
        }

        contentEl.innerHTML = `
            <div class="modal-video" style="width: 100%; height: 100%; display: flex; flex-direction: column; background: #000; border-radius: 4px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.5);">
                ${src ? `
                    <iframe src="${src}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen style="width: 100%; height: 100%; border: none;"></iframe>
                ` : `<div style="display:flex; align-items:center; justify-content:center; height:100%; color:white;">${bcT('home.modal.video.unavailable')}</div>`}
            </div>
        `;
    } else if (type === 'podcast') {
        const podcastType = sourceCard.getAttribute('data-podcast-type') || '';
        const podcastUrl = sourceCard.getAttribute('data-podcast-url') || '';
        
        // Pause background player if it exists and is playing
        if ((window as any).ytInvisiblePodcastPlayer && typeof (window as any).ytInvisiblePodcastPlayer.pause === 'function') {
            try {
                (window as any).ytInvisiblePodcastPlayer.pause();
            } catch (e) {
                console.error("Error pausing background player:", e);
            }
        }

        contentEl.innerHTML = `
            <div class="modal-podcast" style="width: 100%; height: 100%; display: flex; flex-direction: column; background: #121212; border-radius: 4px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.5);">
                ${podcastType === 'spotify' ? `
                    <iframe style="border-radius: 8px; background: transparent;" src="${escapeHtml(podcastUrl)}" width="100%" height="100%" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
                ` : podcastType === 'deezer' ? `
                    <iframe title="deezer-widget" src="${escapeHtml(podcastUrl)}" width="100%" height="100%" frameborder="0" allowtransparency="true" allow="encrypted-media; clipboard-write" style="border-radius: 8px;"></iframe>
                ` : podcastType === 'youtube' ? `
                    <iframe src="${escapeHtml(podcastUrl)}?autoplay=1" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen style="width: 100%; height: 100%; border: none; border-radius: 8px;"></iframe>
                ` : `<div style="display:flex; align-items:center; justify-content:center; height:100%; color:white;">${bcT('home.modal.podcast.unavailable')}</div>`}
            </div>
        `;
    }

    // Add copy-to-clipboard listener
    setTimeout(() => {
        contentEl.querySelectorAll('.modal-don__copy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const text = (btn as HTMLElement).dataset.copy || '';
                navigator.clipboard.writeText(text).then(() => {
                    const originalText = btn.querySelector('span')?.innerText;
                    if (btn.querySelector('span')) {
                        btn.querySelector('span')!.innerText = bcT('home.modal.don.copy.feedback');
                        setTimeout(() => {
                            if (btn.querySelector('span')) btn.querySelector('span')!.innerText = originalText || text;
                        }, 2000);
                    }
                });
            });
        });
    }, 100);
}

/** Délais stagger proportionnels à la distance depuis la carte active (effet « onde »). */
function staggerByDistance(focusedCard: HTMLElement, nodes: HTMLElement[], spread = 0.0011, maxDelay = 0.38) {
    const fr = focusedCard.getBoundingClientRect();
    const fx = fr.left + fr.width / 2;
    const fy = fr.top + fr.height / 2;

    return (i: number, target: HTMLElement) => {
        const r = target.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const d = Math.hypot(cx - fx, cy - fy);
        return Math.min(d * spread, maxDelay);
    };
}

function killOpenTimeline() {
    if (openTimeline) {
        openTimeline.kill();
        openTimeline = null;
    }
}

function clearSiblingWillChange() {
    document.querySelectorAll('.platform-fade-sibling').forEach((el) => {
        (el as HTMLElement).style.removeProperty('will-change');
    });
}

function open(card: HTMLElement) {
    if (active || !card || card.classList.contains('estrade-block')) return;

    const modalTypeEarly = card.getAttribute('data-modal-type');
    if (modalTypeEarly === 'sagesse') {
        (window as any).openSageManifeste?.();
        return;
    }

    const fast = reduceMotion();

    eventBus.emit('CARD_FOCUSED', { id: card.id });

    active = true;
    sourceCard = card;
    setParallax(false);
    document.body.classList.add('card-focus-active');

    const layer = ensureRoot();
    const stage = layer.querySelector('.card-focus-stage');
    const backdrop = layer.querySelector('.card-focus-backdrop');
    const vignette = layer.querySelector('.card-focus-vignette');
    const aura = layer.querySelector('.card-focus-aura');
    layer.classList.add('card-focus-root--open');
    layer.setAttribute('aria-hidden', 'false');

    const rect = card.getBoundingClientRect();
    const clone = card.cloneNode(true) as HTMLElement;
    clone.classList.add('drag-card--focus-clone');
    stripCloneControls(clone);

    // Retirer le shield iframe dans le clone pour permettre l'interaction vidéo
    clone.querySelectorAll('.iframe-click-shield').forEach(s => s.remove());

    // ── Enriched modal content based on data-modal-type ──
    const modalType = card.getAttribute('data-modal-type');
    if (modalType) {
        enrichCloneContent(clone, card, modalType);
    }

    // Ajouter un bouton "Voir la suite" si la carte a un data-href
    const href = card.getAttribute('data-href');
    if (href) {
        const linkBtn = document.createElement('a');
        linkBtn.href = href;
        linkBtn.className = 'card-focus-read-more';
        
        // Custom labels for editorial/article
        if (modalType === 'editorial' || modalType === 'article') {
            linkBtn.innerHTML = `${bcT('home.modal.read.full.article')} <span style="margin-left: 8px;">→</span>`;
        } else {
            linkBtn.innerHTML = `${bcT('home.modal.read.full')} <span style="margin-left: 8px;">→</span>`;
        }

        linkBtn.style.background = 'var(--bc-orange, #F7941D)';
        linkBtn.style.color = 'white';
        linkBtn.style.fontWeight = '800';
        linkBtn.style.letterSpacing = '1px';
        linkBtn.style.padding = '12px';
        linkBtn.style.fontSize = '12px';
        linkBtn.style.textAlign = 'center';
        linkBtn.style.textDecoration = 'none';
        linkBtn.style.display = 'block';
        linkBtn.style.transition = 'background 0.3s';
        clone.appendChild(linkBtn);
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Default sizing
    const isSpecial = ['don', 'app', 'event', 'article', 'editorial', 'news', 'media', 'video'].includes(modalType || '');
    let endW = Math.min(isSpecial ? 1200 : 1080, vw * (isSpecial ? 0.98 : 0.95));
    let aspectH = rect.height * (endW / Math.max(rect.width, 1));
    let endH = Math.min(Math.max(aspectH, isSpecial ? 620 : 220), vh * (isSpecial ? 0.96 : 0.90));

    // Intelligence for MEDIA (Photo/Humour) - adapt modal to image ratio
    if (modalType === 'media') {
        const img = card.querySelector('img');
        if (img && img.naturalWidth && img.naturalHeight) {
            const imgRatio = img.naturalWidth / img.naturalHeight;
            const maxW = vw * 0.94;
            const maxH = vh * 0.94;

            if (imgRatio > vw / vh) {
                // Landscape: limit by width
                endW = Math.min(img.naturalWidth, maxW);
                endH = endW / imgRatio;
            } else {
                // Portrait: limit by height
                endH = Math.min(img.naturalHeight, maxH);
                endW = endH * imgRatio;
            }
            // Add a small margin for the caption if it exists
            const hasCaption = card.querySelector('.drag-card__content div');
            if (hasCaption) endH += 40;
        }
    }

    // Intelligence for VIDEO - stay in 16/9 if possible
    if (modalType === 'video') {
        endW = Math.min(1280, vw * 0.95);
        endH = endW * (9 / 16);
        if (endH > vh * 0.9) {
            endH = vh * 0.9;
            endW = endH * (16 / 9);
        }
    }

    // Article : modale éditoriale (image + texte côte à côte sur desktop)
    if (modalType === 'article') {
        endW = Math.min(920, vw * 0.92);
        endH = Math.min(Math.max(vh * 0.72, 480), vh * 0.9);
    }

    const endLeft = (vw - endW) / 2;
    const endTop = (vh - endH) / 2;

    gsap.set(clone, {
        position: 'fixed',
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        margin: 0,
        zIndex: 10,
        x: 0,
        y: 0,
        rotateX: 0,
        rotateY: 0,
        rotateZ: 0,
        skewX: 0,
        skewY: 0,
        transform: 'none',
        filter: 'none',
    });

    if (stage) {
        stage.innerHTML = '';
        stage.appendChild(clone);
    }

    gsap.set(card, { opacity: 0, pointerEvents: 'none', visibility: 'hidden' });
    gsap.set([backdrop, vignette, aura], { opacity: 0 });
    gsap.set(closeBtn, { scale: 0.92, opacity: 0, y: -12 });

    const others = Array.from(document.querySelectorAll('.drag-card')).filter((c) => c !== card) as HTMLElement[];
    others.forEach((c) => {
        c.classList.add('platform-fade-sibling');
        c.style.willChange = 'opacity, transform';
    });

    const sky = document.querySelector('.sky-menu-wrapper');
    const pillars = document.querySelector('.action-pillars');
    const bg = document.getElementById('background');
    const bgImg = bg?.querySelector('.background__image');
    const wrap = document.getElementById('platform-wrapper');

    [sky, pillars, bg, bgImg, wrap, ...others].forEach((el) => {
        if (el) gsap.killTweensOf(el);
    });
    killOpenTimeline();

    const dEnv = fast ? DUR.openFast : DUR.openEnv;
    const dHero = fast ? DUR.openFast : DUR.openHero;
    const easeHero = fast ? 'none' : EASE.hero;

    const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
            openTimeline = null;
            clearSiblingWillChange();
        },
    });
    openTimeline = tl;

    tl.addLabel('env', 0)
        .to(backdrop, { opacity: 1, duration: dEnv, ease: EASE.envIn }, 'env')
        .to(
            vignette,
            { opacity: fast ? 0.18 : 0.26, duration: dEnv * 1.05, ease: EASE.envIn },
            'env'
        )
        .to(
            aura,
            { opacity: fast ? 0.22 : 0.35, duration: dEnv * 1.2, ease: EASE.envIn },
            'env+=0.04'
        );

    if (sky) {
        tl.fromTo(
            sky,
            { y: 0, opacity: 1 },
            {
                y: fast ? 0 : -56,
                opacity: fast ? 0.6 : 0,
                duration: dEnv * 0.95,
                ease: EASE.envIn,
            },
            'env'
        );
    }
    if (pillars) {
        tl.fromTo(
            pillars,
            { y: 0, opacity: 1 },
            {
                y: fast ? 0 : 96,
                opacity: fast ? 0.6 : 0,
                duration: dEnv * 0.95,
                ease: EASE.envIn,
            },
            'env+=0.02'
        );
    }

    if (bg) {
        tl.to(
            bg,
            {
                opacity: fast ? 1 : 0.88,
                duration: dEnv,
                ease: EASE.envIn,
            },
            'env'
        );
    }
    if (bgImg) {
        tl.to(
            bgImg,
            {
                scale: fast ? 1 : 1.05,
                duration: dEnv * 1.1,
                ease: EASE.envIn,
                transformOrigin: '50% 60%',
            },
            'env'
        );
    }

    if (wrap) {
        tl.to(
            wrap,
            {
                y: fast ? 0 : 16,
                opacity: fast ? 1 : 0.94,
                scale: fast ? 1 : 0.992,
                duration: dEnv * 1.05,
                ease: EASE.envIn,
                transformOrigin: '50% 95%',
            },
            'env+=0.03'
        );
    }

    const stFn = fast ? 0 : staggerByDistance(card, others);

    tl.fromTo(
        others,
        { opacity: 1, y: 0 },
        {
            opacity: fast ? 0.5 : 0.38,
            y: fast ? 0 : 10,
            duration: dEnv * 1.1,
            ease: EASE.envIn,
            stagger: fast ? 0 : stFn,
        },
        'env+=0.05'
    );

    tl.addLabel('hero', fast ? 0 : 'env+=0.06').fromTo(
        clone,
        {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 8px 0 #dcc890, 0 14px 20px rgba(0,0,0,0.15)',
        },
        {
            left: endLeft,
            top: endTop,
            width: endW,
            height: endH,
            duration: dHero,
            ease: easeHero,
            boxShadow:
                '0 6px 0 rgba(190, 165, 110, 0.55), 0 52px 130px rgba(0,0,0,0.38), 0 0 0 1px rgba(255,255,255,0.45) inset, 0 0 100px rgba(251,235,194,0.18)',
        },
        'hero'
    );

    tl.to(
        closeBtn,
        {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: fast ? 0.05 : 0.42,
            ease: 'power3.out',
        },
        fast ? 0 : 'hero+=0.28'
    );

    escapeHandler = (e) => {
        if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', escapeHandler);

    const quickDims = gsap.quickTo(clone, 'width', { duration: 0.45, ease: 'power3.out' });
    const quickHeight = gsap.quickTo(clone, 'height', { duration: 0.45, ease: 'power3.out' });
    const quickLeft = gsap.quickTo(clone, 'left', { duration: 0.45, ease: 'power3.out' });
    const quickTop = gsap.quickTo(clone, 'top', { duration: 0.45, ease: 'power3.out' });

    onResizeHandler = () => {
        if (!active || !clone?.isConnected) return;
        if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            const nw = Math.min(1080, w * 0.95);
            const nh = Math.min(
                Math.max(rect.height * (nw / Math.max(rect.width, 1)), 220),
                h * 0.90
            );
            const nl = (w - nw) / 2;
            const nt = (h - nh) / 2;
            quickDims(nw);
            quickHeight(nh);
            quickLeft(nl);
            quickTop(nt);
        });
    };
    window.addEventListener('resize', onResizeHandler, { passive: true });
}

function close() {
    if (!active || !sourceCard) return;
    const fast = reduceMotion();
    const card = sourceCard;

    killOpenTimeline();

    const layer = rootLayer;
    const stage = layer?.querySelector('.card-focus-stage');
    const clone = stage?.querySelector('.drag-card--focus-clone');
    const backdrop = layer?.querySelector('.card-focus-backdrop');
    const vignette = layer?.querySelector('.card-focus-vignette');
    const aura = layer?.querySelector('.card-focus-aura');

    if (document.removeEventListener && escapeHandler) {
        document.removeEventListener('keydown', escapeHandler);
        escapeHandler = null;
    }
    if (onResizeHandler) {
        window.removeEventListener('resize', onResizeHandler);
        onResizeHandler = null;
    }

    const others = Array.from(document.querySelectorAll('.platform-fade-sibling')) as HTMLElement[];

    const sky = document.querySelector('.sky-menu-wrapper');
    const pillars = document.querySelector('.action-pillars');
    const bg = document.getElementById('background');
    const bgImg = bg?.querySelector('.background__image');
    const wrap = document.getElementById('platform-wrapper');

    if (!clone || !layer) {
        gsap.set(card, { opacity: 1, pointerEvents: '', visibility: '' });
        _clearFocusEnvStyles();
        _finishCleanup(card, others);
        if (layer) {
            layer.classList.remove('card-focus-root--open');
            layer.setAttribute('aria-hidden', 'true');
        }
        return;
    }

    [sky, pillars, bg, bgImg, wrap, ...others, clone, backdrop, vignette, aura, closeBtn].forEach(
        (el) => {
            if (el) gsap.killTweensOf(el);
        }
    );

    /* Pas d’animation « retour » vers la carte : on réaffiche la carte au plateau tout de suite,
       puis on ferme seulement le voile (évite les bugs de tween géométrique). */
    clone.remove();
    gsap.set(card, { opacity: 1, pointerEvents: '', visibility: '' });

    const dur = fast ? 0.05 : 0.22;

    const tl = gsap.timeline({
        defaults: { overwrite: 'auto' },
        onComplete: () => {
            _clearFocusEnvStyles();
            _finishCleanup(card, others);
            if (layer) {
                layer.classList.remove('card-focus-root--open');
                layer.setAttribute('aria-hidden', 'true');
            }
        },
    });

    tl.to(closeBtn, { opacity: 0, scale: 0.88, duration: dur * 0.75, ease: 'power2.in' }, 0)
        .to([backdrop, vignette, aura], { opacity: 0, duration: dur, ease: 'power2.inOut' }, 0)
        .to(
            others,
            { opacity: 1, y: 0, duration: dur * 1.05, ease: 'power2.out', stagger: 0 },
            0
        );

    if (sky) {
        tl.to(sky, { y: 0, opacity: 1, duration: dur * 1.1, ease: 'power2.out' }, 0);
    }
    if (pillars) {
        tl.to(pillars, { y: 0, opacity: 1, duration: dur * 1.1, ease: 'power2.out' }, 0);
    }
    if (bg) {
        tl.to(bg, { opacity: 1, duration: dur * 0.95, ease: 'power2.out' }, 0);
    }
    if (bgImg) {
        tl.to(
            bgImg,
            {
                scale: 1,
                duration: dur * 1.05,
                ease: 'power2.out',
                transformOrigin: '50% 60%',
            },
            0
        );
    }
    if (wrap) {
        tl.to(
            wrap,
            {
                y: 0,
                opacity: 1,
                scale: 1,
                duration: dur * 1.1,
                ease: 'power3.out',
                transformOrigin: '50% 95%',
            },
            0
        );
    }
}

/** Retire les styles inline GSAP du décor si une fermeture partielle les laissait coincés. */
function _clearFocusEnvStyles() {
    const sky = document.querySelector('.sky-menu-wrapper');
    const pillars = document.querySelector('.action-pillars');
    const bg = document.getElementById('background');
    const bgImg = bg?.querySelector('.background__image');
    const wrap = document.getElementById('platform-wrapper');
    [sky, pillars, bg, bgImg, wrap].forEach((el) => {
        if (el) gsap.set(el, { clearProps: 'opacity,transform,filter' });
    });
}

function _finishCleanup(card: HTMLElement, others: HTMLElement[]) {
    others.forEach((c) => {
        c.classList.remove('platform-fade-sibling');
        c.style.removeProperty('will-change');
        gsap.set(c, { clearProps: 'opacity,transform,filter' });
    });
    document.body.classList.remove('card-focus-active');
    setParallax(true);
    active = false;
    sourceCard = null;
}

export function initCardFocus() {
    const platform = document.getElementById('platform-top');
    if (!platform || platform.dataset.cardFocusInit) return;
    platform.dataset.cardFocusInit = '1';

    platform.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;

        // Shield iframe : clic sur le shield → ouvrir la carte en focus
        const shield = target.closest('.iframe-click-shield') as HTMLElement | null;
        if (shield) {
            const card = shield.closest('.drag-card:not(.estrade-block)') as HTMLElement | null;
            if (card) {
                e.preventDefault();
                e.stopPropagation();
                open(card);
                return;
            }
        }

        const card = target.closest('.drag-card:not(.estrade-block)') as HTMLElement | null;
        if (!card) return;
        if (target.closest('.card-move-btn, .card-resize-btn')) return;
        if (target.closest('a[href], button, input, textarea, select, label')) return;
        if (card.dataset.suppressFocusClick === '1') {
            delete card.dataset.suppressFocusClick;
            return;
        }
        e.preventDefault();
        e.stopPropagation();
        open(card);
    });

    if (typeof window !== 'undefined') {
        (window as any).CardFocus = { open, close };
    }
}

export default { initCardFocus, open, close };
