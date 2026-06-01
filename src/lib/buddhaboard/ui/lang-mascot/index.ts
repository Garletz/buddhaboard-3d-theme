/**
 * lang-mascot/index.ts — v3 (Rive)
 *
 * Chat animé (Rive) qui glisse sur les cordes de drapeaux.
 * Le fichier .riv est dans public/cat-interaction.riv.
 *
 * États utilisés depuis la state machine du chat :
 *   idle         → mouse tracking = true (le chat regarde autour)
 *   walk         → Right track top/bottom = true (avec scaleX pour la direction)
 *   jump         → fire "Click"
 *   land         → fire "Unclick"
 */

import { Rive, Layout, Fit, Alignment } from "@rive-app/canvas";
import Matter from "matter-js";
import type { LOCALES } from "../../../i18n/locales";

/* ── Types ────────────────────────────────────────────── */

type Pt = { x: number; y: number };

export interface FlagEntry {
	el: HTMLDivElement;
	body: Matter.Body;
	ropeLink: Matter.Body;
	constraint: Matter.Constraint;
	enabled: boolean;
}

export interface RopeSim {
	def: { id: string; flags: readonly (typeof LOCALES)[number][] };
	bodies: Matter.Body[];
	flags: FlagEntry[];
	edgeAnchor: Matter.Body;
	platformAnchor: Matter.Body;
	restPoints: Pt[];
	visible: boolean;
}

/* ── Constantes ──────────────────────────────────────── */

/** Taille d'affichage CSS du canvas Rive (px) */
const CAT_W        = 72;
const CAT_H        = 72;
const STATE_MACHINE = "State Machine 1";
const ROPE_SPEED   = 260;   // px/s
const MIN_TRAVEL_MS = 280;
const MAX_TRAVEL_MS = 2400;
const ARC_LIFT     = 60;
const ARC_PTS      = 20;

/* ── État module ─────────────────────────────────────── */

let _canvas: HTMLCanvasElement | null = null;
let _rive: Rive | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _inputs = new Map<string, any>();
let _riveReady    = false;
let _activeFlag: FlagEntry | null = null;
let _ropeOf       = new Map<FlagEntry, RopeSim>();
let _allFlags: FlagEntry[] = [];
let _travelling   = false;
let _animRafId    = 0;
let _handlers: Array<{ el: Element; type: string; fn: EventListener }> = [];
let _reducedMotion = false;

/* ── Navigation ──────────────────────────────────────── */

function getActivePrefix(): string {
	return (window as any).__BC_I18N__?.prefix ?? "fr";
}

function buildTargetPath(prefix: string): string {
	const raw: string =
		(window as any).__BC_I18N__?.pathWithoutLocale ??
		document.querySelector<HTMLElement>(".lang-picker")?.dataset.pathWithoutLocale ??
		"/";
	const clean = raw.startsWith("/") ? raw : `/${raw}`;
	if (prefix === "fr") return clean || "/";
	if (clean === "/" || clean === "") return `/${prefix}/`;
	return `/${prefix}${clean}`;
}

function setLangCookie(prefix: string): void {
	const picker = document.querySelector<HTMLElement>(".lang-picker");
	const name   = picker?.dataset.cookieName    ?? "bc_lang";
	const age    = parseInt(picker?.dataset.cookieMaxAge ?? "31536000", 10);
	const secure = location.protocol === "https:" ? "; Secure" : "";
	document.cookie = `${name}=${prefix}; path=/; max-age=${age}; SameSite=Lax${secure}`;
}

/* ── Rive — contrôle de la state machine ────────────── */

function setBool(name: string, val: boolean): void {
	const inp = _inputs.get(name);
	if (inp && "value" in inp) inp.value = val;
}

function fireTrigger(name: string): void {
	const inp = _inputs.get(name);
	if (inp && typeof inp.fire === "function") inp.fire();
}

function resetTracks(): void {
	setBool("Right track top",    false);
	setBool("Left track bottom",  false);
	setBool("Right track bottom", false);
	setBool("mouse tracking",     false);
}

type AnimState = "idle" | "walk" | "jump" | "land";

function setAnimState(state: AnimState, isTopRope = true): void {
	if (!_riveReady) return;
	resetTracks();
	switch (state) {
		case "idle":
			setBool("mouse tracking", true);
			break;
		case "walk":
			setBool(isTopRope ? "Right track top" : "Right track bottom", true);
			break;
		case "jump":
			fireTrigger("Click");
			break;
		case "land":
			fireTrigger("Unclick");
			break;
	}
}

/* ── Direction (flip horizontal via transform) ───────── */

function setDirection(dir: 1 | -1): void {
	if (!_canvas) return;
	// On combine le translate de positionnement + le flip
	// -78% au lieu de -100% pour compenser l'espace vide en bas de l'artboard Rive
	const flip = dir === 1 ? "" : " scaleX(-1)";
	_canvas.style.transform = `translate(-50%, -78%)${flip}`;
}

/* ── Position DOM ────────────────────────────────────── */

function setPos(pt: Pt): void {
	if (!_canvas) return;
	_canvas.style.left = `${pt.x}px`;
	_canvas.style.top  = `${pt.y}px`;
}

/* ── Calculs de chemin (identique v2) ────────────────── */

function ptDist(a: Pt, b: Pt): number {
	return Math.hypot(b.x - a.x, b.y - a.y);
}

function pathLen(pts: Pt[]): number {
	let d = 0;
	for (let i = 1; i < pts.length; i++) d += ptDist(pts[i - 1], pts[i]);
	return d;
}

function easeInOut(t: number): number {
	return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function ropeSegment(rope: RopeSim, fromIdx: number, toIdx: number): Pt[] {
	const step = fromIdx <= toIdx ? 1 : -1;
	const pts: Pt[] = [];
	for (let i = fromIdx; step > 0 ? i <= toIdx : i >= toIdx; i += step) {
		const b = rope.bodies[i];
		pts.push({ x: b.position.x, y: b.position.y });
	}
	return pts;
}

function arcBetween(a: Pt, b: Pt, lift: number, n: number): Pt[] {
	const pts: Pt[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		pts.push({
			x: a.x + t * (b.x - a.x),
			y: a.y + t * (b.y - a.y) - lift * Math.sin(Math.PI * t),
		});
	}
	return pts;
}

function getTravelSegments(
	srcFlag: FlagEntry, srcRope: RopeSim,
	tgtFlag: FlagEntry, tgtRope: RopeSim,
): { isArc: boolean; paths: Pt[][] } {
	const srcIdx = srcRope.bodies.indexOf(srcFlag.ropeLink);
	const tgtIdx = tgtRope.bodies.indexOf(tgtFlag.ropeLink);

	if (srcRope === tgtRope) {
		return { isArc: false, paths: [ropeSegment(srcRope, srcIdx, tgtIdx)] };
	}

	const srcPlatPt  = { ...srcRope.platformAnchor.position };
	const srcEdgePt  = { ...srcRope.edgeAnchor.position };
	const tgtPlatPt  = { ...tgtRope.platformAnchor.position };
	const tgtEdgePt  = { ...tgtRope.edgeAnchor.position };
	const srcPlatIdx = srcRope.bodies.length - 1;

	const dSPtoT = Math.min(ptDist(srcPlatPt, tgtPlatPt), ptDist(srcPlatPt, tgtEdgePt));
	const dSEtoT = Math.min(ptDist(srcEdgePt, tgtPlatPt), ptDist(srcEdgePt, tgtEdgePt));
	const { srcJunctionIdx, srcJunctionPt } = dSPtoT <= dSEtoT
		? { srcJunctionIdx: srcPlatIdx, srcJunctionPt: srcPlatPt }
		: { srcJunctionIdx: 0,          srcJunctionPt: srcEdgePt };

	const { tgtJunctionIdx, tgtJunctionPt } = ptDist(srcJunctionPt, tgtPlatPt) <= ptDist(srcJunctionPt, tgtEdgePt)
		? { tgtJunctionIdx: tgtRope.bodies.length - 1, tgtJunctionPt: tgtPlatPt }
		: { tgtJunctionIdx: 0,                         tgtJunctionPt: tgtEdgePt };

	return {
		isArc: true,
		paths: [
			ropeSegment(srcRope, srcIdx, srcJunctionIdx),
			arcBetween(srcJunctionPt, tgtJunctionPt, ARC_LIFT, ARC_PTS),
			ropeSegment(tgtRope, tgtJunctionIdx, tgtIdx),
		]
	};
}

/* ── Animation de chemin ─────────────────────────────── */

function runSegment(pts: Pt[], onDone: () => void): void {
	if (pts.length >= 2) {
		const dx = pts[pts.length - 1].x - pts[0].x;
		// Si la distance est suffisante, on oriente le chat
		if (Math.abs(dx) > 1) setDirection(dx >= 0 ? 1 : -1);
	}
	animatePath(pts, onDone);
}

function animatePath(pts: Pt[], onDone: () => void): void {
	cancelAnimationFrame(_animRafId);
	if (pts.length === 0) { onDone(); return; }

	const len = pathLen(pts);
	const dur = Math.max(MIN_TRAVEL_MS, Math.min(MAX_TRAVEL_MS, (len / ROPE_SPEED) * 1000));
	const t0  = performance.now();
	const last = pts.length - 1;

	function tick(now: number): void {
		const raw   = Math.min(1, (now - t0) / dur);
		const eased = easeInOut(raw);
		const pos   = eased * last;
		const i     = Math.min(Math.floor(pos), last - 1);
		const frac  = pos - i;
		const a = pts[i], b = pts[Math.min(i + 1, last)];
		setPos({ x: a.x + frac * (b.x - a.x), y: a.y + frac * (b.y - a.y) });
		if (raw < 1) {
			_animRafId = requestAnimationFrame(tick);
		} else {
			setPos(pts[last]);
			onDone();
		}
	}
	_animRafId = requestAnimationFrame(tick);
}

/* ── Voyage principal ────────────────────────────────── */

function travelTo(targetFlag: FlagEntry): void {
	if (_travelling) return;
	
	// Si on clique sur le drapeau où est DÉJÀ le chat : petite animation surprise !
	if (targetFlag === _activeFlag) {
		setAnimState("jump");
		setTimeout(() => setAnimState("land"), 300);
		setTimeout(() => setAnimState("idle"), 600);
		return;
	}

	const srcFlag = _activeFlag;
	if (!srcFlag) return;

	const srcRope = _ropeOf.get(srcFlag);
	const tgtRope = _ropeOf.get(targetFlag);
	if (!srcRope || !tgtRope) return;

	_travelling = true;
	_activeFlag?.el.classList.remove("prayer-flag--active-locale");

	const prefix = (targetFlag as any)._localePrefix as string | undefined;
	const { isArc, paths } = getTravelSegments(srcFlag, srcRope, targetFlag, tgtRope);

	/* Réduit-motion : déplacement immédiat */
	if (_reducedMotion) {
		_activeFlag = targetFlag;
		targetFlag.el.classList.add("prayer-flag--active-locale");
		const lnk = targetFlag.ropeLink;
		setPos({ x: lnk.position.x, y: lnk.position.y });
		_travelling = false;
		if (prefix) { setLangCookie(prefix); location.href = buildTargetPath(prefix); }
		return;
	}

	const srcIsTop = srcRope.def.id.includes("top");
	const tgtIsTop = tgtRope.def.id.includes("top");

	const onFinalDone = () => {
		/* Atterrissage final */
		setAnimState("land", tgtIsTop);
		_activeFlag = targetFlag;
		targetFlag.el.classList.add("prayer-flag--active-locale");

		setTimeout(() => {
			setAnimState("idle");
			setDirection(1);
			_travelling = false;
			if (prefix) { setLangCookie(prefix); location.href = buildTargetPath(prefix); }
		}, 320);
	};

	if (!isArc) {
		// Même corde : on marche simplement jusqu'au bout
		setAnimState("walk", srcIsTop);
		runSegment(paths[0], onFinalDone);
	} else {
		// Changement de corde en 4 phases :
		// 1. Marche jusqu'au bout de la corde actuelle
		setAnimState("walk", srcIsTop);
		runSegment(paths[0], () => {
			// 2. Arrivé au bout : on s'arrête et on charge le saut
			setAnimState("jump");
			setTimeout(() => {
				// 3. Vol parabolique (l'arc)
				runSegment(paths[1], () => {
					// 4. Arrivé sur la nouvelle corde : on marche jusqu'au drapeau
					setAnimState("walk", tgtIsTop);
					runSegment(paths[2], onFinalDone);
				});
			}, 450); // Le ralenti / arrêt de 450ms en bout de corde !
		});
	}
}

/* ── Gestionnaires de clic sur l'image du drapeau ───── */

function setupClickHandlers(): void {
	_allFlags.forEach((flag) => {
		const crest = flag.el.querySelector<HTMLElement>(".prayer-flag__crest");
		if (!crest) return;

		const onDown = (e: Event) => { e.stopPropagation(); };
		const onUp   = (e: Event) => { e.stopPropagation(); travelTo(flag); };

		crest.addEventListener("pointerdown", onDown);
		crest.addEventListener("pointerup",   onUp);
		_handlers.push(
			{ el: crest, type: "pointerdown", fn: onDown as EventListener },
			{ el: crest, type: "pointerup",   fn: onUp   as EventListener },
		);
	});
}

/* ── syncMascot (chaque frame) ───────────────────────── */

export function syncMascot(): void {
	if (_travelling || !_canvas || !_activeFlag) return;
	const lnk = _activeFlag.ropeLink;
	_canvas.style.left = `${lnk.position.x}px`;
	_canvas.style.top  = `${lnk.position.y}px`;
}

/* ── initLangMascot ──────────────────────────────────── */

export function initLangMascot(
	_engine: Matter.Engine,
	ropes: RopeSim[],
	_layer: HTMLElement,
): void {
	_reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const activePrefix = getActivePrefix();

	_allFlags = [];
	_ropeOf   = new Map();
	for (const rope of ropes) {
		rope.def.flags.forEach((loc, fi) => {
			const flag = rope.flags[fi];
			if (!flag?.enabled) return;
			(flag as any)._localePrefix = loc.prefix;
			_allFlags.push(flag);
			_ropeOf.set(flag, rope);
		});
	}

	const initial = _allFlags.find((f) => (f as any)._localePrefix === activePrefix) ?? _allFlags[0];
	if (!initial) { console.warn("[LangMascot] Aucun drapeau actif."); return; }

	const domRoot = document.getElementById("prayer-flags-dom");
	if (!domRoot) return;

	/* Canvas Rive */
	const canvas = document.createElement("canvas");
	canvas.id = "lang-mascot";
	canvas.setAttribute("aria-hidden", "true");
	// Taille CSS
	canvas.style.width  = `${CAT_W}px`;
	canvas.style.height = `${CAT_H}px`;
	
	// Interaction directe avec le chat
	canvas.addEventListener("pointerdown", (e) => {
		e.stopPropagation();
		if (_travelling) return;
		setAnimState("jump");
		setTimeout(() => setAnimState("land"), 300);
		setTimeout(() => setAnimState("idle"), 600);
	});
	
	domRoot.appendChild(canvas);
	_canvas = canvas;

	/* Position initiale (au-dessus du drapeau actif) */
	_activeFlag = initial;
	initial.el.classList.add("prayer-flag--active-locale");
	const lnk = initial.ropeLink;
	setPos({ x: lnk.position.x, y: lnk.position.y });

	/* Charger Rive */
	_rive = new Rive({
		src: "/cat-interaction.riv",
		canvas,
		autoplay: true,
		stateMachines: STATE_MACHINE,
		layout: new Layout({
			fit:       Fit.Contain,
			alignment: Alignment.BottomCenter,
		}),
		onLoad: () => {
			_rive!.resizeDrawingSurfaceToCanvas();
			_riveReady = true;

			/* Indexer les inputs par nom */
			const inputs = _rive!.stateMachineInputs(STATE_MACHINE) ?? [];
			inputs.forEach((inp) => _inputs.set(inp.name, inp));

			/* État idle : le chat regarde autour */
			setAnimState("idle");
		},
		onLoadError: (e: unknown) => {
			console.error("[LangMascot] Rive load error:", e);
		},
	});

	setupClickHandlers();
}

/* ── destroyMascot ───────────────────────────────────── */

export function destroyMascot(): void {
	cancelAnimationFrame(_animRafId);
	for (const { el, type, fn } of _handlers) el.removeEventListener(type, fn);
	_handlers = [];
	_allFlags.forEach((f) => f.el.classList.remove("prayer-flag--active-locale"));
	_allFlags   = [];
	_ropeOf     = new Map();
	_activeFlag = null;
	_travelling = false;
	_riveReady  = false;
	_inputs.clear();

	try { _rive?.cleanup(); } catch { /* ignore */ }
	_rive  = null;
	_canvas?.remove();
	_canvas = null;
}
