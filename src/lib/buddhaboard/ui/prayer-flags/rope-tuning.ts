/**
 * Réglages fins des ancres de cordes (px / % relatifs au plateau).
 * Sauvegardés en localStorage — n'affectent pas le CSS du plateau.
 */
export type RopeTuning = {
	/** Coin haut : inset horizontal (% largeur plateau) */
	topCornerInsetPct: number;
	topCornerY: number;
	/** Flanc bas : profondeur sous la jonction (px max) + ratio */
	flankDepthMax: number;
	flankDepthRatio: number;
	flankYOffset: number;
	flankX: number;
	/** Bord écran */
	edgeMargin: number;
	edgeTopLiftPct: number;
	edgeBottomYOffset: number;
	/** Affaissement corde (0–1) */
	sagTop: number;
	sagBottom: number;
};

/** Valeurs de la capture du 25/05/2026 (panneau R). */
export const ROPE_TUNING_DEFAULTS: RopeTuning = {
	topCornerInsetPct: 8,
	topCornerY: -10,
	flankDepthMax: 72,
	flankDepthRatio: 0.32,
	flankYOffset: -20,
	flankX: -6,
	edgeMargin: 51,
	edgeTopLiftPct: 24,
	edgeBottomYOffset: 0,
	sagTop: 0.28,
	sagBottom: 0.24,
};

const STORAGE_KEY = "bc-prayer-flags-tuning";

let current: RopeTuning = { ...ROPE_TUNING_DEFAULTS };

export function getRopeTuning(): RopeTuning {
	return current;
}

export function setRopeTuning(partial: Partial<RopeTuning>): RopeTuning {
	current = { ...current, ...partial };
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
	} catch {
		/* ignore */
	}
	return current;
}

export function loadRopeTuning(): RopeTuning {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (raw) {
			current = { ...ROPE_TUNING_DEFAULTS, ...JSON.parse(raw) };
		}
	} catch {
		current = { ...ROPE_TUNING_DEFAULTS };
	}
	return current;
}

export function resetRopeTuning(): RopeTuning {
	current = { ...ROPE_TUNING_DEFAULTS };
	try {
		localStorage.removeItem(STORAGE_KEY);
	} catch {
		/* ignore */
	}
	return current;
}
