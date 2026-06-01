import { eventBus } from './EventBus';

export interface CardState {
  id: string;
  slug: string;
  x: number;
  y: number;
  z: number;
  width?: number;
  height?: number;
  type?: string;
}

export interface AppState {
  cards: Record<string, CardState>;
  focusedCardId: string | null;
}

class Store {
  private state: AppState = {
    cards: {},
    focusedCardId: null,
  };

  constructor() {
    eventBus.on('LAYOUT_UPDATED', () => this.saveToLocalStorage());
  }

  getState() {
    return this.state;
  }

  loadFromLocalStorage() {
    try {
      const saved = localStorage.getItem('buddhachannel_layout');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Basic validation
        if (parsed && typeof parsed === 'object' && parsed.cards) {
          this.state.cards = parsed.cards;
        }
      }
    } catch (e) {
      console.error('Failed to load layout from local storage', e);
    }
  }

  private saveToLocalStorage() {
    try {
      localStorage.setItem('buddhachannel_layout', JSON.stringify({
        cards: this.state.cards
      }));
    } catch (e) {
      console.error('Failed to save layout to local storage', e);
    }
  }

  getCard(id: string): CardState | null {
    return this.state.cards[id] || null;
  }

  addCard(card: CardState) {
    this.state.cards[card.id] = card;
    this.notifyLayoutUpdated();
  }

  updateCardPosition(id: string, x: number, y: number, z: number = 0) {
    if (this.state.cards[id]) {
      this.state.cards[id].x = x;
      this.state.cards[id].y = y;
      this.state.cards[id].z = z;
      this.notifyLayoutUpdated();
    }
  }

  removeCard(id: string) {
    if (this.state.cards[id]) {
      delete this.state.cards[id];
      this.notifyLayoutUpdated();
    }
  }

  setFocusedCard(id: string | null) {
    this.state.focusedCardId = id;
    if (id) {
        eventBus.emit('CARD_FOCUSED', { id });
    }
  }

  /** Vide le layout sauvegardé sans recharger la page. */
  clearLayout() {
    this.state = {
      cards: {},
      focusedCardId: null,
    };
    try {
      localStorage.removeItem('buddhachannel_layout');
    } catch (e) {
      console.error('Failed to clear layout from local storage', e);
    }
  }

  /** Lit left/top/width/height/z depuis style inline ou attribut style="". */
  private readCardLayout(cardEl: HTMLElement) {
    const styleAttr = cardEl.getAttribute('style') || '';
    const read = (prop: 'left' | 'top' | 'width' | 'height' | 'zIndex'): number => {
      const live = prop === 'zIndex' ? cardEl.style.zIndex : (cardEl.style as Record<string, string>)[prop];
      if (live) {
        return prop === 'zIndex'
          ? parseInt(live, 10) || 0
          : parseFloat(live) || 0;
      }
      const re = new RegExp(`${prop}\\s*:\\s*([^;]+)`, 'i');
      const m = styleAttr.match(re);
      if (!m) return 0;
      const v = m[1].trim();
      return prop === 'zIndex' ? parseInt(v, 10) || 0 : parseFloat(v) || 0;
    };
    return {
      x: read('left'),
      y: read('top'),
      z: read('zIndex'),
      width: read('width'),
      height: read('height'),
    };
  }

  /** Ré-enregistre toutes les cartes visibles depuis le DOM (positions inline SSR). */
  syncFromDOM(platform: HTMLElement) {
    this.state.cards = {};
    platform.querySelectorAll('.drag-card').forEach((el) => {
      const cardEl = el as HTMLElement;
      const id = cardEl.id || cardEl.getAttribute('data-slug') || 'unknown';
      const layout = this.readCardLayout(cardEl);
      this.state.cards[id] = {
        id,
        slug: cardEl.getAttribute('data-slug') || id,
        ...layout,
      };
    });
    this.saveToLocalStorage();
  }

  reset() {
      this.clearLayout();
      if (typeof window !== 'undefined') {
          window.location.reload();
      }
  }

  private notifyLayoutUpdated() {
    eventBus.emit('LAYOUT_UPDATED', undefined);
  }
}

export const store = new Store();
