/**
 * Panneau de réglage des cordes — touche [R] (comme [H] pour le plateau).
 */
import { eventBus } from "../../core/EventBus";
import {
	getRopeTuning,
	loadRopeTuning,
	resetRopeTuning,
	setRopeTuning,
	type RopeTuning,
	ROPE_TUNING_DEFAULTS,
} from "./rope-tuning";

type TunerParam = {
	key: keyof RopeTuning;
	label: string;
	min: number;
	max: number;
	step: number;
	unit: string;
};

const PARAMS: TunerParam[] = [
	{ key: "topCornerInsetPct", label: "Coin haut — inset X %", min: 0, max: 20, step: 0.5, unit: "%" },
	{ key: "topCornerY", label: "Coin haut — Y +px", min: -30, max: 40, step: 1, unit: "px" },
	{ key: "flankX", label: "Flanc — X +px", min: -20, max: 30, step: 1, unit: "px" },
	{ key: "flankYOffset", label: "Flanc — Y +px", min: -50, max: 80, step: 1, unit: "px" },
	{ key: "flankDepthMax", label: "Flanc — prof. max px", min: 20, max: 120, step: 2, unit: "px" },
	{ key: "flankDepthRatio", label: "Flanc — ratio prof.", min: 0.1, max: 0.6, step: 0.02, unit: "" },
	{ key: "edgeMargin", label: "Bord écran — marge X", min: 4, max: 60, step: 1, unit: "px" },
	{ key: "edgeTopLiftPct", label: "Corde haute — lift Y %", min: 5, max: 40, step: 1, unit: "%" },
	{ key: "edgeBottomYOffset", label: "Corde basse — Y bord +px", min: -40, max: 40, step: 1, unit: "px" },
	{ key: "sagTop", label: "Affaissement haut", min: 0.05, max: 0.5, step: 0.01, unit: "" },
	{ key: "sagBottom", label: "Affaissement bas", min: 0.05, max: 0.5, step: 0.01, unit: "" },
];

let panel: HTMLElement | null = null;
let visible = false;

function applyAndRelayout(): void {
	eventBus.emit("PRAYER_FLAGS_RELAYOUT", undefined);
}

function mountPanel(): void {
	if (panel) return;
	loadRopeTuning();
	const t = getRopeTuning();

	panel = document.createElement("div");
	panel.id = "prayer-flags-tuner";
	panel.className = "hidden";
	panel.innerHTML = `
		<div class="pft-header">
			<span>🪢 Réglage cordes</span>
			<button type="button" id="pft-close" title="Fermer (R)">×</button>
		</div>
		<p class="pft-hint">Le plateau se règle avec <kbd>H</kbd>. Ici : ancres des cordes uniquement.</p>
		<div class="pft-controls"></div>
		<div class="pft-footer">
			<button type="button" id="pft-copy">📋 Copier JSON</button>
			<button type="button" id="pft-reset">↺ Reset</button>
		</div>
		<pre id="pft-output" class="pft-output"></pre>
	`;

	const style = document.createElement("style");
	style.textContent = `
		#prayer-flags-tuner { position: fixed; top: 10px; right: 340px; width: 300px; max-height: 92vh; overflow-y: auto;
			background: rgba(15,22,18,0.94); backdrop-filter: blur(12px); border: 1px solid rgba(180,220,160,0.15);
			border-radius: 12px; color: #e8ebe4; font-family: system-ui, sans-serif; font-size: 12px; z-index: 99998;
			box-shadow: 0 8px 32px rgba(0,0,0,0.45); }
		#prayer-flags-tuner.hidden { display: none; }
		.pft-header { display: flex; justify-content: space-between; align-items: center; padding: 10px 12px;
			border-bottom: 1px solid rgba(255,255,255,0.08); font-weight: 600; }
		#pft-close { background: none; border: none; color: #888; font-size: 18px; cursor: pointer; }
		.pft-hint { margin: 0; padding: 8px 12px; font-size: 11px; color: #9ab; line-height: 1.4; }
		.pft-hint kbd { background: rgba(255,255,255,0.1); padding: 1px 5px; border-radius: 3px; }
		.pft-controls { padding: 6px 12px 10px; }
		.pft-row { margin-bottom: 7px; }
		.pft-row label { display: block; font-size: 10px; color: #9aa; text-transform: uppercase; margin-bottom: 2px; }
		.pft-row input[type=range] { width: 100%; accent-color: #c9e4b8; }
		.pft-val { font-family: Consolas, monospace; font-size: 11px; color: #c9e4b8; float: right; }
		.pft-footer { display: flex; gap: 6px; padding: 8px 12px; border-top: 1px solid rgba(255,255,255,0.08); }
		.pft-footer button { flex: 1; padding: 6px; background: rgba(180,220,160,0.12); border: 1px solid rgba(180,220,160,0.25);
			border-radius: 6px; color: #c9e4b8; cursor: pointer; font-size: 11px; }
		.pft-output { display: none; margin: 0; padding: 8px 12px; font-size: 10px; color: #8f8; white-space: pre-wrap; }
	`;
	document.head.appendChild(style);

	const controls = panel.querySelector(".pft-controls")!;
	PARAMS.forEach((p) => {
		const row = document.createElement("div");
		row.className = "pft-row";
		const val = t[p.key];
		row.innerHTML = `
			<label for="pft-${p.key}">${p.label} <span class="pft-val" id="pft-val-${p.key}">${val}${p.unit}</span></label>
			<input type="range" id="pft-${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${val}">
		`;
		controls.appendChild(row);
		const slider = row.querySelector("input") as HTMLInputElement;
		const valueEl = row.querySelector(".pft-val")!;
		slider.addEventListener("input", () => {
			const v = parseFloat(slider.value);
			valueEl.textContent = `${v}${p.unit}`;
			setRopeTuning({ [p.key]: v });
			applyAndRelayout();
		});
	});

	document.body.appendChild(panel);
	panel.querySelector("#pft-close")!.addEventListener("click", togglePrayerFlagsTuner);
	panel.querySelector("#pft-reset")!.addEventListener("click", () => {
		resetRopeTuning();
		PARAMS.forEach((p) => {
			const slider = document.getElementById(`pft-${p.key}`) as HTMLInputElement;
			const valueEl = document.getElementById(`pft-val-${p.key}`)!;
			const v = ROPE_TUNING_DEFAULTS[p.key];
			slider.value = String(v);
			valueEl.textContent = `${v}${p.unit}`;
		});
		applyAndRelayout();
	});
	panel.querySelector("#pft-copy")!.addEventListener("click", () => {
		const json = JSON.stringify(getRopeTuning(), null, 2);
		navigator.clipboard.writeText(json).catch(() => {});
		const out = document.getElementById("pft-output")!;
		out.style.display = "block";
		out.textContent = json;
		setTimeout(() => {
			out.style.display = "none";
		}, 5000);
	});
}

export function togglePrayerFlagsTuner(): void {
	if (!panel) mountPanel();
	visible = !visible;
	panel!.classList.toggle("hidden", !visible);
}

export function initPrayerFlagsTuner(): void {
	loadRopeTuning();
	mountPanel();
	document.addEventListener("keydown", (e) => {
		if (e.key !== "r" && e.key !== "R") return;
		if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
		togglePrayerFlagsTuner();
	});
	console.log("[PrayerFlagsTuner] Touche [R] pour régler les cordes (plateau = [H]).");
}
