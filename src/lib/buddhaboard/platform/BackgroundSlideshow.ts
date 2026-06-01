/**
 * Essai — diaporama de fonds statiques (ne remplace pas BackgroundManager).
 * Ordre : 1 → 2 → 4 → 5, 12 s par image, fondu en boucle.
 */

const SLIDES = ["/1.png", "/2.png", "/4.png", "/5.png"] as const;
const INTERVAL_MS = 12_000;

export class BackgroundSlideshow {
	private container: HTMLElement | null = null;
	private slides: [HTMLImageElement, HTMLImageElement] | null = null;
	private index = 0;
	private activeSlot: 0 | 1 = 0;
	private timer: ReturnType<typeof setInterval> | null = null;
	private alt = "";

	constructor() {
		this.container = document.getElementById("background");
		if (!this.container) return;
		this.alt =
			this.container.querySelector(".background__image")?.getAttribute("alt") ??
			"Fond d'écran Buddhachannel";
		this.init();
	}

	private init(): void {
		if (!this.container) return;

		this.container.querySelectorAll(".background__image, video").forEach((el) => el.remove());

		const a = this.createSlide(SLIDES[0], true);
		const b = this.createSlide(SLIDES[1] ?? SLIDES[0], false);
		this.slides = [a, b];
		this.container.append(a, b);

		this.index = 0;
		this.activeSlot = 0;
		this.preload(SLIDES[2] ?? SLIDES[0]);
		this.preload(SLIDES[3] ?? SLIDES[0]);

		this.timer = setInterval(() => this.advance(), INTERVAL_MS);
		console.log("[BackgroundSlideshow] Essai actif —", SLIDES.join(" → "), `(${INTERVAL_MS / 1000}s)`);
	}

	private createSlide(src: string, visible: boolean): HTMLImageElement {
		const img = document.createElement("img");
		img.className = "background__image background__slide";
		img.src = src;
		img.alt = this.alt;
		img.decoding = "async";
		img.loading = "eager";
		if (visible) img.classList.add("background__slide--active");
		return img;
	}

	private preload(src: string): void {
		const img = new Image();
		img.src = src;
	}

	private advance(): void {
		if (!this.slides) return;

		const nextIndex = (this.index + 1) % SLIDES.length;
		const inactiveSlot = (1 - this.activeSlot) as 0 | 1;
		const inactive = this.slides[inactiveSlot];
		const active = this.slides[this.activeSlot];

		inactive.src = SLIDES[nextIndex];
		inactive.classList.add("background__slide--active");
		active.classList.remove("background__slide--active");

		this.index = nextIndex;
		this.activeSlot = inactiveSlot;

		const preloadIndex = (nextIndex + 1) % SLIDES.length;
		this.preload(SLIDES[preloadIndex]);
	}

	destroy(): void {
		if (this.timer) {
			clearInterval(this.timer);
			this.timer = null;
		}
		this.slides = null;
		this.container = null;
	}
}
