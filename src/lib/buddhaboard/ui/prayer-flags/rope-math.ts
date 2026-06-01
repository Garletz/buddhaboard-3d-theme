/** Courbe cubique + échantillonnage + tracé lisse pour cordes. */

export type Pt = { x: number; y: number };

export function sagControls(a: Pt, b: Pt, sag: number): { c1: Pt; c2: Pt } {
	const mx = (a.x + b.x) / 2;
	const my = (a.y + b.y) / 2;
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const len = Math.hypot(dx, dy) || 1;
	let nx = -dy / len;
	let ny = dx / len;
	if (ny < 0) {
		nx = -nx;
		ny = -ny;
	}
	const downMix = 0.68;
	const px = nx * (1 - downMix);
	const py = ny * (1 - downMix) + downMix;
	const plen = Math.hypot(px, py) || 1;
	const drop = sag * len * 0.42;
	const belly = { x: mx + (px / plen) * drop, y: my + (py / plen) * drop };
	return {
		c1: {
			x: a.x + (b.x - a.x) * 0.28 + (belly.x - mx) * 0.6,
			y: a.y + (b.y - a.y) * 0.28 + (belly.y - my) * 0.6,
		},
		c2: {
			x: a.x + (b.x - a.x) * 0.72 + (belly.x - mx) * 0.6,
			y: a.y + (b.y - a.y) * 0.72 + (belly.y - my) * 0.6,
		},
	};
}

export function cubicPoint(a: Pt, c1: Pt, c2: Pt, b: Pt, t: number): Pt {
	const u = 1 - t;
	const u2 = u * u;
	const u3 = u2 * u;
	const t2 = t * t;
	const t3 = t2 * t;
	return {
		x: u3 * a.x + 3 * u2 * t * c1.x + 3 * u * t2 * c2.x + t3 * b.x,
		y: u3 * a.y + 3 * u2 * t * c1.y + 3 * u * t2 * c2.y + t3 * b.y,
	};
}

export function sampleRope(a: Pt, b: Pt, sag: number, segments: number): Pt[] {
	const { c1, c2 } = sagControls(a, b, sag);
	return Array.from({ length: segments + 1 }, (_, i) => {
		const t = i / segments;
		return cubicPoint(a, c1, c2, b, t);
	});
}

export function dist(a: Pt, b: Pt): number {
	return Math.hypot(b.x - a.x, b.y - a.y);
}

export function ropeLength(points: Pt[]): number {
	let len = 0;
	for (let i = 1; i < points.length; i++) len += dist(points[i - 1], points[i]);
	return len;
}

/** Trace une corde lisse (spline) à travers les maillons Matter. */
export function strokeSmoothRope(
	ctx: CanvasRenderingContext2D,
	pts: Pt[],
	color: string,
	width = 1.5,
): void {
	if (pts.length < 2) return;
	ctx.beginPath();
	ctx.moveTo(pts[0].x, pts[0].y);
	if (pts.length === 2) {
		ctx.lineTo(pts[1].x, pts[1].y);
	} else {
		for (let i = 0; i < pts.length - 1; i++) {
			const p0 = pts[Math.max(0, i - 1)];
			const p1 = pts[i];
			const p2 = pts[i + 1];
			const p3 = pts[Math.min(pts.length - 1, i + 2)];
			const cp1x = p1.x + (p2.x - p0.x) / 6;
			const cp1y = p1.y + (p2.y - p0.y) / 6;
			const cp2x = p2.x - (p3.x - p1.x) / 6;
			const cp2y = p2.y - (p3.y - p1.y) / 6;
			ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
		}
	}
	ctx.strokeStyle = color;
	ctx.lineWidth = width;
	ctx.lineCap = "round";
	ctx.lineJoin = "round";
	ctx.stroke();
}
