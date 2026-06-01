/**
 * Cordes de drapeaux — Matter.js
 * Corde souple, ancres sur le plateau 3D, drapeaux tirables.
 */
import Matter from "matter-js";
import { LOCALES, type Locale } from "../../../../i18n/locales";
import { dist, ropeLength, sampleRope, strokeSmoothRope, type Pt } from "./rope-math";
import { getRopeTuning, loadRopeTuning } from "./rope-tuning";
import { initPrayerFlagsTuner } from "./prayer-flags-tuner";
import { eventBus } from "../../core/EventBus";
import { initLangMascot, syncMascot, destroyMascot } from "../lang-mascot/index";

const PRAYER_COLORS = ["#3d6db5", "#f8f4ec", "#c93a3a", "#3d8b4f", "#e8b84a"] as const;
const SEGMENTS = 22;
const STRING_LEN = 12;
const MIN_FLAG_SPACING = 76;
const FLAG_HANG = 38;
const REST_FORCE = 0.000028;
const MAX_REST_FORCE = 0.0018;
const MAX_BODY_SPEED = 10;
const RESIZE_DEBOUNCE_MS = 120;
const MIN_ROPE_SPAN_X = 180;
const MIN_SCENE_H_BOTTOM = 640;

const { Engine, Runner, Bodies, Composite, Constraint, Body, Events } = Matter;

type PlatformAnchors = {
	leftTop: Pt;
	leftBottom: Pt;
	rightTop: Pt;
	rightBottom: Pt;
};

type RopeDef = {
	id: string;
	side: "left" | "right";
	platformKey: keyof PlatformAnchors;
	flags: readonly Locale[];
	sag: number;
	colorOffset: number;
	isTop: boolean;
};

const LEFT_LOCALES = LOCALES.slice(0, 8);
const RIGHT_LOCALES = LOCALES.slice(8);

const ROPES: RopeDef[] = [
	{ id: "left-top", side: "left", platformKey: "leftTop", flags: LEFT_LOCALES.slice(0, 4), sag: 0.28, colorOffset: 0, isTop: true },
	{ id: "left-bottom", side: "left", platformKey: "leftBottom", flags: LEFT_LOCALES.slice(4, 8), sag: 0.24, colorOffset: 4, isTop: false },
	{ id: "right-top", side: "right", platformKey: "rightTop", flags: RIGHT_LOCALES.slice(0, 4), sag: 0.32, colorOffset: 8, isTop: true },
	{ id: "right-bottom", side: "right", platformKey: "rightBottom", flags: RIGHT_LOCALES.slice(4, 7), sag: 0.28, colorOffset: 12, isTop: false },
];

type FlagEntry = {
	el: HTMLDivElement;
	body: Matter.Body;
	ropeLink: Matter.Body;
	constraint: Matter.Constraint;
	enabled: boolean;
};

type RopeSim = {
	def: RopeDef;
	bodies: Matter.Body[];
	constraints: Matter.Constraint[];
	flags: FlagEntry[];
	edgeAnchor: Matter.Body;
	platformAnchor: Matter.Body;
	restPoints: Pt[];
	visible: boolean;
};

let active = false;
let rafId = 0;
let engine: Matter.Engine | null = null;
let runner: Matter.Runner | null = null;
let dragFlag: FlagEntry | null = null;
let onPointerMove: ((e: PointerEvent) => void) | null = null;
let onPointerUp: ((e: PointerEvent) => void) | null = null;
let layer: HTMLElement | null = null;
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let ropes: RopeSim[] = [];
let resizeObs: ResizeObserver | null = null;
let onResize: (() => void) | null = null;
let resizeTimer: ReturnType<typeof setTimeout> | null = null;
let reducedMotion = false;
let layoutStable = false;
let onBeforeUpdate: (() => void) | null = null;
let onAfterUpdate: (() => void) | null = null;
let sceneEl: HTMLElement | null = null;

function flagUrl(iso: string): string {
	return `https://flagcdn.com/w80/${iso.toLowerCase()}.png`;
}

function getScene(): HTMLElement | null {
	return document.getElementById("scene");
}

/** Ancres plateau + offsets réglables (touche R). Le plateau lui-même = panneau H. */
function getPlatformAnchors(scene: HTMLElement): PlatformAnchors | null {
	const top = document.querySelector(".platform__top");
	const wrapper = document.querySelector(".platform-wrapper");
	if (!top) return null;

	const tune = getRopeTuning();
	const sr = scene.getBoundingClientRect();
	const tr = top.getBoundingClientRect();
	const wr = wrapper?.getBoundingClientRect();
	const rel = (x: number, y: number): Pt => ({ x: x - sr.left, y: y - sr.top });

	const cornerInsetX = Math.max(4, (tr.width * tune.topCornerInsetPct) / 100);
	const topCornerY = tr.top + Math.max(4, tr.height * 0.05) + tune.topCornerY;

	const junctionY = tr.bottom - 2;
	const visibleBelow = wr ? Math.min(wr.bottom, sr.bottom) - junctionY : sr.height - junctionY;
	const flankDepth = Math.min(tune.flankDepthMax, Math.max(28, visibleBelow * tune.flankDepthRatio));
	const flankCenterY = junctionY + flankDepth * 0.52 + tune.flankYOffset;
	const leftEdgeMidY = (tr.top + tr.bottom) / 2;
	const flankY = Math.min(flankCenterY, leftEdgeMidY + 18);

	return {
		leftTop: rel(tr.left + cornerInsetX, topCornerY),
		leftBottom: rel(tr.left + tune.flankX, flankY),
		rightTop: rel(tr.right - cornerInsetX, topCornerY),
		rightBottom: rel(tr.right - tune.flankX, flankY),
	};
}

function edgePoint(scene: HTMLElement, side: "left" | "right", platformPt: Pt, isTop: boolean): Pt {
	const tune = getRopeTuning();
	const r = scene.getBoundingClientRect();
	const x = side === "left" ? tune.edgeMargin : r.width - tune.edgeMargin;

	if (isTop) {
		return {
			x,
			y: Math.max(48, platformPt.y - (r.height * tune.edgeTopLiftPct) / 100),
		};
	}

	const y = Math.min(
		r.height - 72,
		Math.max(platformPt.y - 24, platformPt.y + tune.edgeBottomYOffset),
	);
	return { x, y };
}

function sagForRope(def: RopeDef): number {
	const tune = getRopeTuning();
	return def.isTop ? tune.sagTop : tune.sagBottom;
}

/** La corde a-t-elle assez de place et des ancres visibles ? */
function shouldShowRope(scene: HTMLElement, def: RopeDef, platform: PlatformAnchors): boolean {
	const sr = scene.getBoundingClientRect();
	const pt = platform[def.platformKey];
	const margin = 48;

	if (pt.x < margin || pt.x > sr.width - margin) return false;
	if (pt.y < margin || pt.y > sr.height - margin) return false;

	const edgeX = def.side === "left" ? 14 : sr.width - 14;
	if (Math.abs(pt.x - edgeX) < MIN_ROPE_SPAN_X) return false;

	if (!def.isTop) {
		if (sr.height < MIN_SCENE_H_BOTTOM) return false;
		if (pt.y > sr.height - 100) return false;
		if (pt.y < platform.leftTop.y + 50) return false;
	}

	return true;
}

function setRopeVisible(rope: RopeSim, visible: boolean): void {
	rope.visible = visible;
	for (const flag of rope.flags) {
		flag.el.style.visibility = visible && flag.enabled ? "visible" : "hidden";
		if (!visible) Body.setStatic(flag.body, true);
		else if (flag.enabled) Body.setStatic(flag.body, false);
	}
}

function flagIndices(count: number, segments: number): number[] {
	if (count <= 1) return [Math.floor(segments / 2)];
	const start = 3;
	const end = segments - 3;
	return Array.from({ length: count }, (_, i) => {
		const t = i / (count - 1);
		return Math.round(start + t * (end - start));
	});
}

function maxVisibleFlags(ropePts: Pt[], maxCount: number): number {
	const len = ropeLength(ropePts);
	const fit = Math.floor(len / MIN_FLAG_SPACING);
	return Math.max(1, Math.min(maxCount, fit));
}

function createFlagEl(loc: Locale, fabric: string, delay: string): HTMLDivElement {
	const el = document.createElement("div");
	el.className = "prayer-flag";
	el.style.setProperty("--fabric", fabric);
	el.style.setProperty("--wave-delay", delay);
	el.innerHTML = `
		<span class="prayer-flag__string"></span>
		<div class="prayer-flag__banner">
			<div class="prayer-flag__crest">
				<img class="prayer-flag__img" src="${flagUrl(loc.flagIso)}" alt="" width="40" height="28" loading="lazy" decoding="async" />
			</div>
			<span class="prayer-flag__label" dir="${loc.dir}" lang="${loc.bcp47}">${loc.nativeLabel}</span>
		</div>
	`;
	return el;
}

function buildRope(world: Matter.World, scene: HTMLElement, def: RopeDef, platform: PlatformAnchors, domRoot: HTMLElement): RopeSim {
	const platformPt = platform[def.platformKey];
	const edge = edgePoint(scene, def.side, platformPt, def.isTop);
	const restPoints = sampleRope(edge, platformPt, sagForRope(def), SEGMENTS);
	const visibleCount = maxVisibleFlags(restPoints, def.flags.length);

	const bodies: Matter.Body[] = [];
	const constraints: Matter.Constraint[] = [];

	for (let i = 0; i < restPoints.length; i++) {
		const isEnd = i === 0 || i === restPoints.length - 1;
		const p = restPoints[i];
		const body = Bodies.circle(p.x, p.y, 1.8, {
			isStatic: isEnd,
			frictionAir: isEnd ? 0.02 : 0.1,
			restitution: 0,
			density: 0.0008,
			collisionFilter: { group: -1, category: 0, mask: 0 },
			label: isEnd ? "anchor" : "rope-link",
		});
		(body as Matter.Body & { rest?: Pt }).rest = { ...p };
		bodies.push(body);
	}

	for (let i = 0; i < bodies.length - 1; i++) {
		constraints.push(
			Constraint.create({
				bodyA: bodies[i],
				bodyB: bodies[i + 1],
				length: dist(restPoints[i], restPoints[i + 1]),
				stiffness: 0.48,
				damping: 0.14,
			}),
		);
	}

	const indices = flagIndices(visibleCount, SEGMENTS);
	const flags: FlagEntry[] = [];

	def.flags.forEach((loc, fi) => {
		const fabric = PRAYER_COLORS[(def.colorOffset + fi) % PRAYER_COLORS.length];
		const el = createFlagEl(loc, fabric, `${fi * 0.35}s`);
		domRoot.appendChild(el);

		const enabled = fi < visibleCount;
		const linkIdx = enabled ? (indices[fi] ?? Math.floor(SEGMENTS / 2)) : 0;
		const link = bodies[linkIdx];
		const lp = restPoints[linkIdx];

		const flagBody = Bodies.circle(lp.x, lp.y + STRING_LEN + FLAG_HANG, 3, {
			frictionAir: 0.16,
			restitution: 0,
			density: 0.002,
			collisionFilter: { group: 0, category: 0, mask: 0 },
			isSensor: true,
			label: "prayer-flag",
		});

		const flagConstraint = Constraint.create({
			bodyA: link,
			bodyB: flagBody,
			pointA: { x: 0, y: 0 },
			pointB: { x: 0, y: 0 },
			length: STRING_LEN + FLAG_HANG - 6,
			stiffness: 0.035,
			damping: 0.18,
		});

		if (!enabled) {
			el.style.display = "none";
			Body.setStatic(flagBody, true);
		}

		flags.push({ el, body: flagBody, ropeLink: link, constraint: flagConstraint, enabled });
		Composite.add(world, [flagBody, flagConstraint]);
	});

	Composite.add(world, [...bodies, ...constraints]);

	return {
		def,
		bodies,
		constraints,
		flags,
		edgeAnchor: bodies[0],
		platformAnchor: bodies[bodies.length - 1],
		restPoints,
		visible: true,
	};
}

function zeroMotion(body: Matter.Body): void {
	Body.setVelocity(body, { x: 0, y: 0 });
	Body.setAngularVelocity(body, 0);
}

function clampSpeed(body: Matter.Body): void {
	if (body.speed > MAX_BODY_SPEED) {
		const s = MAX_BODY_SPEED / body.speed;
		Body.setVelocity(body, { x: body.velocity.x * s, y: body.velocity.y * s });
	}
}

function clampToScene(body: Matter.Body): void {
	if (!layer) return;
	const pad = 60;
	const w = layer.clientWidth;
	const h = layer.clientHeight;
	const { x, y } = body.position;
	const nx = Math.max(-pad, Math.min(w + pad, x));
	const ny = Math.max(-pad, Math.min(h + pad, y));
	if (nx !== x || ny !== y) {
		Body.setPosition(body, { x: nx, y: ny });
		zeroMotion(body);
	}
}

function applyRestForces(): void {
	if (reducedMotion || !layoutStable || dragFlag) return;
	for (const rope of ropes) {
		if (!rope.visible) continue;
		for (const body of rope.bodies) {
			const rest = (body as Matter.Body & { rest?: Pt }).rest;
			if (!rest || body.isStatic) continue;
			const dx = rest.x - body.position.x;
			const dy = rest.y - body.position.y;
			let fx = dx * REST_FORCE;
			let fy = dy * REST_FORCE;
			const mag = Math.hypot(fx, fy);
			if (mag > MAX_REST_FORCE) {
				const s = MAX_REST_FORCE / mag;
				fx *= s;
				fy *= s;
			}
			Body.applyForce(body, body.position, { x: fx, y: fy });
		}
	}
}

function stabilizeBodies(): void {
	for (const rope of ropes) {
		for (const body of [...rope.bodies, ...rope.flags.filter((f) => f.enabled).map((f) => f.body)]) {
			if (body.isStatic && body !== dragFlag?.body) continue;
			clampSpeed(body);
			clampToScene(body);
		}
	}
}

function ropeDrawPoints(rope: RopeSim): Pt[] {
	if (!layoutStable && rope.restPoints.length === rope.bodies.length) {
		return rope.restPoints;
	}
	return rope.bodies.map((b) => ({ x: b.position.x, y: b.position.y }));
}

function flagAnchorPoint(rope: RopeSim, flag: FlagEntry, dragging: boolean): Pt {
	if (dragging) return { x: flag.body.position.x, y: flag.body.position.y };
	if (!layoutStable) {
		const idx = rope.bodies.indexOf(flag.ropeLink);
		const rest = idx >= 0 ? rope.restPoints[idx] : null;
		if (rest) return { x: rest.x, y: rest.y };
	}
	return { x: flag.ropeLink.position.x, y: flag.ropeLink.position.y };
}

function drawRopes(): void {
	if (!ctx || !canvas) return;
	const dpr = window.devicePixelRatio || 1;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	ctx.clearRect(0, 0, w * dpr, h * dpr);
	ctx.save();
	ctx.scale(dpr, dpr);

	for (const rope of ropes) {
		if (!rope.visible) continue;
		const pts = ropeDrawPoints(rope);
		const color = rope.def.side === "right" ? "#6b5344" : "#5c4638";
		strokeSmoothRope(ctx, pts, color, 1.45);

		const edge = pts[0];
		const plat = pts[pts.length - 1];
		for (const [p, fill, r] of [
			[edge, "#4a382c", 3.5],
			[plat, "#a88420", 4.5],
		] as const) {
			ctx.beginPath();
			ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
			ctx.fillStyle = fill;
			ctx.fill();
			ctx.strokeStyle = "rgba(255,248,232,0.9)";
			ctx.lineWidth = 1.2;
			ctx.stroke();
		}
	}
	ctx.restore();
}

function syncDom(): void {
	for (const rope of ropes) {
		for (const flag of rope.flags) {
			if (!flag.enabled) continue;
			const dragging = dragFlag === flag;
			flag.el.classList.toggle("prayer-flag--dragging", dragging);

			const anchor = flagAnchorPoint(rope, flag, dragging);
			const ax = anchor.x;
			const ay = anchor.y;
			flag.el.style.left = `${ax}px`;
			flag.el.style.top = `${ay}px`;
			flag.el.style.transform = dragging ? "translate(-50%, -52%)" : "translate(-50%, 0)";

			if (!dragging && flag.body) {
				const sway = Math.sin(performance.now() / 900 + ax * 0.02) * 1.2;
				const banner = flag.el.querySelector(".prayer-flag__banner") as HTMLElement | null;
				if (banner) banner.style.transform = `rotate(${sway}deg)`;
			}
		}
	}
}

function layerPoint(e: PointerEvent): Pt {
	const rect = layer!.getBoundingClientRect();
	return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function setupFlagPointerDrag(): void {
	if (!layer) return;

	for (const rope of ropes) {
		for (const flag of rope.flags) {
			if (!flag.enabled) continue;

			flag.el.addEventListener("pointerdown", (e) => {
				if (!layoutStable) return;
				e.preventDefault();
				e.stopPropagation();
				dragFlag = flag;
				Body.setStatic(flag.body, false);
				const p = layerPoint(e);
				Body.setPosition(flag.body, p);
				zeroMotion(flag.body);
				layer?.classList.add("prayer-flags-layer--dragging");
				try {
					flag.el.setPointerCapture(e.pointerId);
				} catch {
					/* ignore */
				}
			});
		}
	}

	onPointerMove = (e: PointerEvent) => {
		if (!dragFlag) return;
		const p = layerPoint(e);
		Body.setPosition(dragFlag.body, p);
		zeroMotion(dragFlag.body);
	};

	onPointerUp = () => {
		if (dragFlag) {
			Body.setStatic(dragFlag.body, false);
			dragFlag = null;
		}
		layer?.classList.remove("prayer-flags-layer--dragging");
	};

	window.addEventListener("pointermove", onPointerMove);
	window.addEventListener("pointerup", onPointerUp);
	window.addEventListener("pointercancel", onPointerUp);
}

function loop(): void {
	drawRopes();
	syncDom();
	syncMascot();
	rafId = requestAnimationFrame(loop);
}

function updateRopeConstraintLengths(rope: RopeSim, points: Pt[]): void {
	for (let i = 0; i < rope.constraints.length; i++) {
		rope.constraints[i].length = dist(points[i], points[i + 1]);
	}
}

function resetRopeLayout(rope: RopeSim, scene: HTMLElement, platform: PlatformAnchors): void {
	const show = shouldShowRope(scene, rope.def, platform);
	setRopeVisible(rope, show);
	if (!show) return;

	const platformPt = platform[rope.def.platformKey];
	const edge = edgePoint(scene, rope.def.side, platformPt, rope.def.isTop);
	const points = sampleRope(edge, platformPt, sagForRope(rope.def), SEGMENTS);
	rope.restPoints = points;

	const visibleCount = maxVisibleFlags(points, rope.def.flags.length);

	/* Gel pendant le recalage — évite l’explosion Matter si les longueurs de contraintes ne matchent plus */
	for (let i = 1; i < rope.bodies.length - 1; i++) {
		Body.setStatic(rope.bodies[i], true);
	}
	for (const f of rope.flags) {
		if (f.enabled) Body.setStatic(f.body, true);
	}

	Body.setPosition(rope.edgeAnchor, edge);
	Body.setPosition(rope.platformAnchor, platformPt);
	zeroMotion(rope.edgeAnchor);
	zeroMotion(rope.platformAnchor);
	(rope.edgeAnchor as Matter.Body & { rest?: Pt }).rest = { ...edge };
	(rope.platformAnchor as Matter.Body & { rest?: Pt }).rest = { ...platformPt };

	rope.bodies.forEach((b, i) => {
		const p = points[i];
		Body.setPosition(b, p);
		zeroMotion(b);
		(b as Matter.Body & { rest?: Pt }).rest = { ...p };
	});

	updateRopeConstraintLengths(rope, points);

	const indices = flagIndices(visibleCount, SEGMENTS);
	rope.flags.forEach((f, fi) => {
		const enabled = fi < visibleCount;
		f.enabled = enabled;
		f.el.style.display = enabled ? "" : "none";
		f.el.style.visibility = enabled ? "visible" : "hidden";

		if (!enabled) {
			Body.setStatic(f.body, true);
			return;
		}

		const idx = indices[fi] ?? 0;
		f.ropeLink = rope.bodies[idx];
		const lp = points[idx];
		const pos = { x: lp.x, y: lp.y + STRING_LEN + FLAG_HANG };
		Body.setPosition(f.body, pos);
		zeroMotion(f.body);
		Body.setStatic(f.body, false);
	});

	for (let i = 1; i < rope.bodies.length - 1; i++) {
		Body.setStatic(rope.bodies[i], false);
		zeroMotion(rope.bodies[i]);
	}
}

function fullLayoutReset(force = false): void {
	if (!sceneEl || (!layoutStable && !force)) return;
	const platform = getPlatformAnchors(sceneEl);
	if (!platform) return;
	for (const rope of ropes) resetRopeLayout(rope, sceneEl, platform);
}

function applyLayoutNow(): void {
	if (!sceneEl) return;
	resizeCanvas();
	try {
		fullLayoutReset(true);
	} catch (err) {
		console.error("[PrayerFlags] Erreur layout:", err);
	}
	drawRopes();
	syncDom();
}

function scheduleLayoutReset(): void {
	if (!sceneEl || !layer) return;

	if (window.matchMedia("(max-width: 1100px)").matches) {
		layer.style.display = "none";
		return;
	}
	layer.style.display = "";

	if (dragFlag) {
		Body.setStatic(dragFlag.body, false);
		dragFlag = null;
		layer.classList.remove("prayer-flags-layer--dragging");
	}

	layoutStable = false;
	if (runner && engine) Runner.stop(runner);

	/* Recalage immédiat (visuel) — le debounce ne relance que la physique */
	applyLayoutNow();

	if (resizeTimer) clearTimeout(resizeTimer);
	resizeTimer = setTimeout(() => {
		requestAnimationFrame(() => {
			applyLayoutNow();
			layoutStable = true;
			if (runner && engine) Runner.run(runner, engine);
			resizeTimer = null;
		});
	}, RESIZE_DEBOUNCE_MS);
}

function resizeCanvas(): void {
	if (!canvas || !layer) return;
	const r = layer.getBoundingClientRect();
	const dpr = window.devicePixelRatio || 1;
	canvas.width = Math.floor(r.width * dpr);
	canvas.height = Math.floor(r.height * dpr);
	canvas.style.width = `${r.width}px`;
	canvas.style.height = `${r.height}px`;
}

function destroy(): void {
	active = false;
	cancelAnimationFrame(rafId);
	resizeObs?.disconnect();
	resizeObs = null;
	if (onResize) {
		window.removeEventListener("resize", onResize);
		window.visualViewport?.removeEventListener("resize", onResize);
	}
	onResize = null;
	if (resizeTimer) clearTimeout(resizeTimer);
	resizeTimer = null;
	layoutStable = false;
	dragFlag = null;
	if (onPointerMove) window.removeEventListener("pointermove", onPointerMove);
	if (onPointerUp) {
		window.removeEventListener("pointerup", onPointerUp);
		window.removeEventListener("pointercancel", onPointerUp);
	}
	onPointerMove = null;
	onPointerUp = null;
	destroyMascot();
	if (runner && engine) Runner.stop(runner);
	if (engine) {
		if (onBeforeUpdate) Events.off(engine, "beforeUpdate", onBeforeUpdate);
		if (onAfterUpdate) Events.off(engine, "afterUpdate", onAfterUpdate);
		onBeforeUpdate = null;
		onAfterUpdate = null;
		Composite.clear(engine.world, false);
		Engine.clear(engine);
	}
	engine = null;
	runner = null;
	ropes = [];
	sceneEl = null;
	document.getElementById("prayer-flags-dom")?.replaceChildren();
	layer?.classList.remove("prayer-flags-layer--ready", "prayer-flags-layer--dragging");
}

function buildStaticFallback(domRoot: HTMLElement, scene: HTMLElement): void {
	const platform = getPlatformAnchors(scene);
	if (!platform) return;

	const fakeRopes: RopeSim[] = [];
	for (const def of ROPES) {
		const platformPt = platform[def.platformKey];
		const edge = edgePoint(scene, def.side, platformPt, def.isTop);
		const points = sampleRope(edge, platformPt, sagForRope(def), SEGMENTS);
		fakeRopes.push({
			def,
			bodies: points.map((p) => ({ position: p }) as Matter.Body),
			constraints: [],
			flags: [],
			edgeAnchor: { position: points[0] } as Matter.Body,
			platformAnchor: { position: points[points.length - 1] } as Matter.Body,
			restPoints: points,
			visible: shouldShowRope(scene, def, platform),
		});
	}
	ropes = fakeRopes;
	drawRopes();

	for (const def of ROPES) {
		if (!shouldShowRope(scene, def, platform)) continue;
		const platformPt = platform[def.platformKey];
		const edge = edgePoint(scene, def.side, platformPt, def.isTop);
		const points = sampleRope(edge, platformPt, sagForRope(def), SEGMENTS);
		const visible = maxVisibleFlags(points, def.flags.length);
		const indices = flagIndices(visible, SEGMENTS);
		def.flags.forEach((loc, fi) => {
			if (fi >= visible) return;
			const p = points[indices[fi] ?? 0];
			const fabric = PRAYER_COLORS[(def.colorOffset + fi) % PRAYER_COLORS.length];
			const el = createFlagEl(loc, fabric, `${fi * 0.35}s`);
			el.style.left = `${p.x}px`;
			el.style.top = `${p.y}px`;
			el.style.transform = "translate(-50%, 0)";
			domRoot.appendChild(el);
		});
	}
}

export function initPrayerFlags(): void {
	if (active) return;
	if (window.matchMedia("(max-width: 1100px)").matches) return;

	loadRopeTuning();

	layer = document.getElementById("prayer-flags-layer");
	canvas = document.getElementById("prayer-flags-canvas") as HTMLCanvasElement | null;
	const domRoot = document.getElementById("prayer-flags-dom");
	sceneEl = getScene();
	if (!layer || !canvas || !domRoot || !sceneEl) {
		console.warn("[PrayerFlags] DOM manquant (layer, canvas, dom ou #scene).");
		return;
	}

	reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	ctx = canvas.getContext("2d");
	if (!ctx) return;

	const platform = getPlatformAnchors(sceneEl);
	if (!platform) {
		console.warn("[PrayerFlags] Ancres plateau introuvables (.platform__top).");
		return;
	}

	active = true;
	resizeCanvas();

	if (reducedMotion) {
		buildStaticFallback(domRoot, sceneEl);
		layer.classList.add("prayer-flags-layer--ready");
		return;
	}

	engine = Engine.create({
		gravity: { x: 0, y: 0.12 },
		positionIterations: 12,
		velocityIterations: 10,
		constraintIterations: 4,
	});
	const world = engine.world;

	for (const def of ROPES) {
		ropes.push(buildRope(world, sceneEl, def, platform, domRoot));
	}

	onBeforeUpdate = () => applyRestForces();
	onAfterUpdate = () => stabilizeBodies();
	Events.on(engine, "beforeUpdate", onBeforeUpdate);
	Events.on(engine, "afterUpdate", onAfterUpdate);

	setupFlagPointerDrag();

	runner = Runner.create();
	layoutStable = true;
	Runner.run(runner, engine);
	try {
		fullLayoutReset();
	} catch (err) {
		console.error("[PrayerFlags] Erreur layout initial:", err);
	}
	loop();
	layer.classList.add("prayer-flags-layer--ready");

	// Mascotte de langue — boule posée sur le drapeau actif
	try {
		initLangMascot(engine, ropes, layer);
	} catch (err) {
		console.warn("[PrayerFlags] LangMascot non chargé:", err);
	}

	const platformEl = document.querySelector(".platform__top");
	const platformRoot = document.getElementById("platform");
	onResize = () => scheduleLayoutReset();
	resizeObs = new ResizeObserver(onResize);
	resizeObs.observe(sceneEl);
	if (platformEl) resizeObs.observe(platformEl);
	const wrapper = document.querySelector(".platform-wrapper");
	if (wrapper) resizeObs.observe(wrapper);
	if (platformRoot) resizeObs.observe(platformRoot);
	window.addEventListener("resize", onResize);
	window.visualViewport?.addEventListener("resize", onResize);

	eventBus.on("PRAYER_FLAGS_RELAYOUT", () => {
		if (active && sceneEl) scheduleLayoutReset();
	});

	try {
		initPrayerFlagsTuner();
	} catch (err) {
		console.warn("[PrayerFlags] Tuner non chargé (cordes OK):", err);
	}
}

export function destroyPrayerFlags(): void {
	destroy();
}
