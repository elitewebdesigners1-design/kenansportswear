import * as THREE from 'three';
import { buildGrid } from './garment';

/*
  Tailored pair-of-pants surface shared by the football shorts and the
  tracksuit trousers.

  One analytic surface F(u, w) describes the whole garment:
  - u runs around the garment. On the hip, u 0 is centre front, 0.25 the
    right side seam, 0.5 centre back and 0.75 the left side seam. Below the
    crotch the two halves become the right leg (u 0..0.5) and the left leg
    (u 0.5..1); u 0 and 0.5 are the inner leg seam, u 0.25 / 0.75 the outer.
  - w runs from the waist (0) to the hem (1).
  The hip cross-section blends into the two leg rings toward the crotch, so
  the cloth turns from the seat into the thighs with a real crotch instead of
  two tubes pushed into a skirt. Both leg rings run in the same direction as
  the hip, so the cloth never twists. The hip grid and the two leg grids
  sample this same function, so their shared edge has identical positions
  and normals: no cracks and no visible seam.
*/

const TAU = Math.PI * 2;
const q = (value: number, power: number) => Math.sign(value) * Math.abs(value) ** power;
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const gauss = (x: number, sigma: number) => Math.exp(-((x / sigma) ** 2));

type Key = [number, number];

/* Catmull-Rom through profile keys [y, value] with y in descending order.
   The slope stays continuous at every key, so the cloth has no shading rings. */
function curve(keys: Key[], y: number): number {
  const n = keys.length;
  if (y >= keys[0][0]) return keys[0][1];
  if (y <= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && y < keys[i + 1][0]) i += 1;
  const at = (index: number) => keys[Math.min(n - 1, Math.max(0, index))];
  const p0 = at(i - 1);
  const p1 = at(i);
  const p2 = at(i + 1);
  const p3 = at(i + 2);
  const span = p1[0] - p2[0];
  const t = (p1[0] - y) / span;
  const m1 = ((p2[1] - p0[1]) / (p0[0] - p2[0])) * span;
  const m2 = ((p3[1] - p1[1]) / (p1[0] - p3[0])) * span;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * p1[1] +
    (t3 - 2 * t2 + t) * m1 +
    (-2 * t3 + 3 * t2) * p2[1] +
    (t3 - t2) * m2
  );
}

type TrouserFit = {
  waistTopY: number;
  waistY: number;
  crotchY: number;
  hemY: number;
  blendStartY: number;
  bandTopY: number;
  /* 'full' reads the leg profile at the real height of every row (thigh, knee,
     calf, ankle keys apply). The shorts keep their current constant leg ring. */
  legProfile: 'full' | 'ring';
  legCx: (y: number) => number;
  hip: (angle: number, y: number, target: THREE.Vector3) => THREE.Vector3;
  leg: (side: number, angle: number, y: number, target: THREE.Vector3) => THREE.Vector3;
};

const tA = new THREE.Vector3();
const tB = new THREE.Vector3();
const tC = new THREE.Vector3();
const tD = new THREE.Vector3();
const tE = new THREE.Vector3();
const tF = new THREE.Vector3();
const tHip = new THREE.Vector3();
const tRadial = new THREE.Vector3();

function createTrouser(fit: TrouserFit) {
  const span = fit.hemY - fit.waistY;
  const yOf = (w: number) => fit.waistY + span * w;
  const wOf = (y: number) => (y - fit.waistY) / span;
  const wCrotch = wOf(fit.crotchY);
  const wBand = wOf(fit.bandTopY);

  /* One point of the garment. Above the crotch the hip ellipse blends into
     the leg ring, so the seat rolls into the thighs. */
  const point = (u: number, w: number, target: THREE.Vector3) => {
    const y = yOf(w);
    const uu = ((u % 1) + 1) % 1;
    const side = uu < 0.5 ? 1 : -1;
    const ul = uu < 0.5 ? uu : uu - 0.5;
    /* Leg ring angle: 0 outer side, 90 deg front, 180 deg inner, 270 deg back.
       Both legs run the same way round as the hip, so the blend does not twist. */
    const angle = side > 0 ? Math.PI * (1 - 4 * ul) : -Math.PI * (1 - 4 * ul);
    fit.leg(side, angle, fit.legProfile === 'full' ? y : Math.max(y, fit.crotchY), target);
    target.y = y;
    if (y <= fit.crotchY) return target;
    const k = smooth((fit.blendStartY - y) / (fit.blendStartY - fit.crotchY));
    if (k <= 0) return fit.hip(TAU * uu, y, target);
    fit.hip(TAU * uu, y, tHip);
    return target.lerpVectors(tHip, target, k);
  };

  /* Direction away from the garment axis at a point, used to keep every
     normal and every triangle facing outward. */
  const radial = (u: number, w: number, p: THREE.Vector3) => {
    const y = yOf(w);
    if (y <= fit.crotchY) {
      const uu = ((u % 1) + 1) % 1;
      const side = uu < 0.5 ? 1 : -1;
      return tRadial.set(p.x - side * fit.legCx(y), 0, p.z);
    }
    return tRadial.set(p.x, 0, p.z);
  };

  const rawNormal = (u: number, w: number, target: THREE.Vector3) => {
    const dw = 2e-3;
    const eps = 1e-4;
    point(u, Math.min(1, w + dw), tA);
    point(u, Math.max(0, w - dw), tB);
    tA.sub(tB);
    point(u + eps, w, tC);
    point(u - eps, w, tD);
    tC.sub(tD);
    return target.crossVectors(tA, tC);
  };

  const normal = (u: number, w: number, target: THREE.Vector3) => {
    point(u, w, tF);
    rawNormal(u, w, target);
    const r = radial(u, w, tF);
    if (target.lengthSq() > 1e-9 && r.lengthSq() > 1e-8 && target.dot(r) < 0) target.negate();
    if (target.lengthSq() < 1e-9) {
      /* Pinch at the crotch point: face outward from the leg axis. */
      if (r.lengthSq() > 1e-8) target.copy(r);
      else target.set(0, -1, 0);
    }
    return target.normalize();
  };

  const geometry = (
    u0: number,
    u1: number,
    w0: number,
    w1: number,
    uSeg: number,
    wSeg: number,
    offset = 0,
    localUv = false,
  ) => {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();

    /* Keep the triangle winding matched to the outward normals on this grid. */
    point((u0 + u1) / 2, (w0 + w1) / 2, tF);
    const flip = rawNormal((u0 + u1) / 2, (w0 + w1) / 2, tE).dot(radial((u0 + u1) / 2, (w0 + w1) / 2, tF)) < 0;

    for (let j = 0; j <= wSeg; j += 1) {
      const w = w0 + (w1 - w0) * (j / wSeg);
      for (let i = 0; i <= uSeg; i += 1) {
        const u = u0 + (u1 - u0) * (i / uSeg);
        point(u, w, p);
        normal(u, w, n);
        if (offset !== 0) p.addScaledVector(n, offset);
        positions.push(p.x, p.y, p.z);
        normals.push(n.x, n.y, n.z);
        uvs.push(localUv ? i / uSeg : u, localUv ? j / wSeg : w);
      }
    }
    const indices: number[] = [];
    const row = uSeg + 1;
    for (let j = 0; j < wSeg; j += 1) {
      for (let i = 0; i < uSeg; i += 1) {
        const a = j * row + i;
        const b = (j + 1) * row + i;
        const c = (j + 1) * row + i + 1;
        const d = j * row + i + 1;
        if (flip) indices.push(a, d, b, b, d, c);
        else indices.push(a, b, d, b, c, d);
      }
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    result.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    result.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    result.setIndex(indices);
    result.computeBoundingSphere();
    return result;
  };

  /* Elastic waistband: rounded top edge, slightly proud of the cloth, with
     the gathered waist ring of the garment as its base. */
  const waistband = () =>
    buildGrid(
      (u, t, target) => {
        point(u, 0, target);
        const angle = TAU * u;
        const swell = 0.986 + 0.030 * smooth(t / 0.16) - 0.014 * smooth((t - 0.16) / 0.84);
        const gather = 1 + 0.005 * Math.sin(t * Math.PI) * Math.sin(angle * 12 + 0.5);
        const s = swell * gather;
        target.set(
          target.x * s,
          fit.waistTopY + (fit.waistY - fit.waistTopY) * t,
          target.z * s,
        );
        return target;
      },
      96,
      8,
      0,
      1,
      0,
      1,
    );

  return {
    fit,
    yOf,
    wOf,
    point,
    normal,
    wCrotch,
    wBand,
    buildHip: () => geometry(0, 1, 0, wCrotch, 96, 22),
    buildLeg: (side: number) =>
      geometry(side > 0 ? 0 : 0.5, side > 0 ? 0.5 : 1, wCrotch, wBand, 48, 56),
    buildBand: (side: number, offset = 0.0035) =>
      geometry(side > 0 ? 0 : 0.5, side > 0 ? 0.5 : 1, wBand, 1, 48, 5, offset),
    waistband,
    /* Print area that follows the cloth, with 0..1 UV for the label texture. */
    patch: (u0: number, u1: number, y0: number, y1: number, offset = 0.0045) => {
      const w0 = wOf(y0);
      const w1 = wOf(y1);
      const uSeg = Math.max(8, Math.ceil(Math.abs(u1 - u0) * 180));
      const wSeg = Math.max(6, Math.ceil(Math.abs(w1 - w0) * 96));
      return geometry(u0, u1, w0, w1, uSeg, wSeg, offset, true);
    },
    /* Point on the front of the hip at a given x, pushed out by lift. */
    front: (x: number, y: number, lift: number, keys: Key[]) => {
      const rx = curve(keys, y);
      const angle = Math.sign(x) * Math.asin(Math.min(1, Math.pow(Math.abs(x) / Math.max(0.2, rx), 1 / 0.86)));
      const p = point(angle / TAU, wOf(y), new THREE.Vector3());
      p.z += lift;
      return p;
    },
  };
}

/* ---------------- Tracksuit trousers ---------------- */

/* Trouser proportions, tuned against the shorts: the pelvis is only a little
   wider than the thighs, and the legs keep athletic volume from thigh to calf
   before a gradual taper to the ankle cuff. */
const PANTS = {
  waistTopY: -0.985,
  waistY: -1.1,
  crotchY: -1.69,
  hemY: -3.005,
  /* The seat rolls into the legs over the short rise below the hip bones, so
     the print stays clean over the hip and the crotch crease stays local. */
  blendStartY: -1.5,
  bandTopY: -2.885,
};

/* Pelvis: waist 0.50 half width, hip bones 0.548, then straight into the thighs. */
const P_RX: Key[] = [
  [-1.1, 0.5],
  [-1.24, 0.53],
  [-1.42, 0.548],
  [-1.56, 0.54],
  [-1.655, 0.505],
];
const P_RZ: Key[] = [
  [-1.1, 0.235],
  [-1.24, 0.268],
  [-1.42, 0.288],
  [-1.56, 0.282],
  [-1.655, 0.268],
];
/* Legs: thigh 0.25 radius at the crotch (outer edge 0.50, level with the pelvis),
   knee 0.188, calf 0.194, ankle cuff 0.136. The leg centres move outward
   quickly below the crotch, so the inner legs part at once and leave a wide
   opening between them. Outer edges stay close to the pelvis width. */
const P_LEG_RX: Key[] = [
  [-1.69, 0.25],
  [-1.76, 0.236],
  [-1.84, 0.232],
  [-2.02, 0.218],
  [-2.22, 0.202],
  [-2.36, 0.188],
  [-2.52, 0.194],
  [-2.7, 0.176],
  [-2.83, 0.154],
  [-2.885, 0.136],
  [-3.005, 0.114],
];
const P_LEG_RZ: Key[] = [
  [-1.69, 0.238],
  [-1.84, 0.222],
  [-2.02, 0.21],
  [-2.22, 0.196],
  [-2.36, 0.186],
  [-2.52, 0.192],
  [-2.7, 0.174],
  [-2.83, 0.15],
  [-2.885, 0.132],
  [-3.005, 0.11],
];
const P_LEG_CX: Key[] = [
  [-1.69, 0.25],
  [-1.76, 0.268],
  [-1.84, 0.274],
  [-2.02, 0.278],
  [-2.22, 0.28],
  [-2.36, 0.28],
  [-2.52, 0.28],
  [-2.7, 0.278],
  [-2.83, 0.276],
  [-2.885, 0.274],
  [-3.005, 0.272],
];

const pantsFit: TrouserFit = {
  ...PANTS,
  legProfile: 'full',
  legCx: (y) => curve(P_LEG_CX, y),
  hip: (angle, y, target) => {
    const rx = curve(P_RX, y);
    const rz = curve(P_RZ, y);
    /* Elastic gathers at the waist that fade down the seat. */
    const fade = smooth((PANTS.waistY - y) / 0.32);
    const gather =
      1 + (0.011 * Math.sin(angle * 18) + 0.006 * Math.sin(angle * 9 + 1.1)) * Math.pow(1 - fade, 2.4);
    /* Full seat at the back. */
    const back = Math.max(0, -Math.cos(angle));
    const seat = 1 + 0.032 * back * gauss(y + 1.44, 0.24);
    target.set(q(Math.sin(angle), 0.86) * rx * gather, y, q(Math.cos(angle), 0.86) * rz * gather * seat);
    return target;
  },
  leg: (side, angle, y, target) => {
    const rx = curve(P_LEG_RX, y);
    const rz = curve(P_LEG_RZ, y);
    const cx = curve(P_LEG_CX, y);
    const back = Math.max(0, -Math.sin(angle));
    /* Soft folds around the knee, deeper behind it, gathered above the cuff. */
    const knee = gauss(y + 2.36, 0.16);
    const cuffZone = smooth((-2.715 - y) / 0.17);
    const folds =
      1 +
      knee *
        (0.011 * Math.sin((y + 2.36) * 30 + 1.1 + side * 0.7 + 0.9 * Math.sin(angle * 2)) +
          0.004 * Math.sin(angle * 3 + side)) +
      knee * back * 0.008 * Math.sin((y + 2.36) * 40 + side * 0.9) +
      cuffZone * (0.009 * Math.sin(angle * 5 + side * 0.8 + y * 5) + 0.004 * Math.sin(angle * 3 - 1.2)) +
      0.002 * gauss(y + 2.52, 0.22) * Math.sin(angle * 2 + side);
    const x = q(Math.cos(angle), 0.92) * rx * folds;
    const z = q(Math.sin(angle), 0.94) * rz * folds;
    target.set(side * (cx + x), y, z);
    return target;
  },
};

const pants = createTrouser(pantsFit);

export const buildPantsHip = () => pants.buildHip();
export const buildPantsWaistband = () => pants.waistband();
export const buildPantsLeg = (side: number) => pants.buildLeg(side);
export const buildPantsCuff = (side: number) => pants.buildBand(side, 0.004);
export const buildPantsNumberPatch = (side: number) =>
  side > 0 ? pants.patch(0.158, 0.242, -1.86, -2.08) : pants.patch(0.758, 0.842, -1.86, -2.08);

/* Two drawstring cords hang from the front of the waistband. */
export function buildPantsDrawstring(sideSign: number) {
  const points = [
    pants.front(sideSign * 0.03, -1.07, 0.018, P_RX),
    pants.front(sideSign * 0.05, -1.15, 0.026, P_RX),
    pants.front(sideSign * 0.056, -1.24, 0.026, P_RX),
    pants.front(sideSign * 0.042, -1.32, 0.022, P_RX),
  ];
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal'), 28, 0.008, 8, false);
}

/* ---------------- Football shorts ---------------- */

const SHORTS = {
  waistTopY: -1.0,
  waistY: -1.1,
  crotchY: -1.645,
  hemY: -2.16,
  blendStartY: -1.4,
  bandTopY: -2.085,
};

const S_RX: Key[] = [
  [-1.1, 0.52],
  [-1.24, 0.566],
  [-1.4, 0.602],
  [-1.54, 0.59],
  [-1.645, 0.536],
];
const S_RZ: Key[] = [
  [-1.1, 0.242],
  [-1.24, 0.282],
  [-1.4, 0.31],
  [-1.54, 0.302],
  [-1.645, 0.282],
];
const S_LEG_RX: Key[] = [
  [-1.645, 0.285],
  [-1.78, 0.284],
  [-1.92, 0.288],
  [-2.06, 0.296],
  [-2.16, 0.304],
];
const S_LEG_RZ: Key[] = [
  [-1.645, 0.268],
  [-1.78, 0.27],
  [-1.92, 0.278],
  [-2.06, 0.288],
  [-2.16, 0.296],
];
const S_LEG_CX: Key[] = [
  [-1.645, 0.285],
  [-1.78, 0.292],
  [-1.92, 0.306],
  [-2.06, 0.322],
  [-2.16, 0.336],
];

const shortsFit: TrouserFit = {
  ...SHORTS,
  /* Keep the shorts exactly as they render today: the leg ring stays at the
     crotch cross-section over the whole leg. */
  legProfile: 'ring',
  legCx: (y) => curve(S_LEG_CX, y),
  hip: (angle, y, target) => {
    const rx = curve(S_RX, y);
    const rz = curve(S_RZ, y);
    const fade = smooth((SHORTS.waistY - y) / 0.3);
    const gather =
      1 + (0.012 * Math.sin(angle * 17) + 0.006 * Math.sin(angle * 8 + 1.3)) * Math.pow(1 - fade, 2.3);
    const back = Math.max(0, -Math.cos(angle));
    const seat = 1 + 0.032 * back * gauss(y + 1.43, 0.22);
    target.set(q(Math.sin(angle), 0.86) * rx * gather, y, q(Math.cos(angle), 0.86) * rz * gather * seat);
    return target;
  },
  leg: (side, angle, y, target) => {
    const rx = curve(S_LEG_RX, y);
    const rz = curve(S_LEG_RZ, y);
    const cx = curve(S_LEG_CX, y);
    /* Drape folds that grow toward the hem, plus a slightly curved hem. */
    const t = smooth((SHORTS.crotchY - y) / (SHORTS.crotchY - SHORTS.hemY));
    const drape =
      1 +
      t * (0.02 * Math.sin(angle * 3 + 0.6 + side * 0.7) + 0.011 * Math.sin(angle * 5 - 1.1 + side * 0.4)) +
      t * 0.005 * Math.sin(y * 20 + angle * 2 + side);
    const hemT = smooth((y + 2.0) / -0.16);
    const hemCurve = -(Math.abs(Math.sin(angle)) - 0.35) * 0.012 * hemT;
    const x = q(Math.cos(angle), 0.9) * rx * drape;
    const z = q(Math.sin(angle), 0.92) * rz * drape;
    target.set(side * (cx + x), y + hemCurve, z);
    return target;
  },
};

const shorts = createTrouser(shortsFit);

export const buildShortsHip = () => shorts.buildHip();
export const buildShortsWaistband = () => shorts.waistband();
export const buildShortsLeg = (side: number) => shorts.buildLeg(side);
export const buildShortsLegTrim = (side: number) => shorts.buildBand(side, 0.003);
export const buildShortsNumberPatch = (side: number) =>
  side > 0 ? shorts.patch(0.072, 0.178, -1.86, -2.05) : shorts.patch(0.822, 0.928, -1.86, -2.05);
