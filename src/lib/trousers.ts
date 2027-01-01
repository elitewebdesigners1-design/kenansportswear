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
  /* Shapes the hip-to-leg roll: the blend weight is k^blendShape(u). A larger
     exponent near a u column keeps that column on the hip longer, so the front
     and back rise stay full and the cloth tucks under at the crotch. */
  blendShape?: (u: number) => number;
  /* True when the cloth uses the cloth-measure UV map (trousers). The shorts
     keep the linear garment u. */
  clothUv?: boolean;
  /* Rows across the hip grid (default 22, the shorts value). */
  hipRows?: number;
  /* True when leg grids sample their own ring over the full loop (trousers):
     the closing column of a leg stops at that leg's inner seam instead of
     reading the other leg. The shorts keep their current build. */
  properLegRing?: boolean;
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
    const kBase = smooth((fit.blendStartY - y) / (fit.blendStartY - fit.crotchY));
    if (kBase <= 0) return fit.hip(TAU * uu, y, target);
    fit.hip(TAU * uu, y, tHip);
    const k = fit.blendShape ? kBase ** fit.blendShape(uu) : kBase;
    return target.lerpVectors(tHip, target, k);
  };

  /* Cloth-measure print map. The texture u counts real cloth length around the
     garment (one repeat per uvPeriod world units), measured from the centre
     front in both directions, so the print mirrors across the centre front and
     keeps one physical scale on the hip, the thighs, the knees and the cuffs. */
  const uvPeriod = 2.75;
  const UV_STEPS = 128;
  const arcTables = new Map<number, Float64Array>();
  const arcTable = (w: number) => {
    const key = Math.round(w * 1e5);
    let table = arcTables.get(key);
    if (!table) {
      table = new Float64Array(UV_STEPS + 1);
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      point(0, w, a);
      for (let i = 1; i <= UV_STEPS; i += 1) {
        point(i / UV_STEPS, w, b);
        table[i] = table[i - 1] + a.distanceTo(b);
        a.copy(b);
      }
      arcTables.set(key, table);
    }
    return table;
  };
  const arc = (u: number, w: number) => {
    const table = arcTable(w);
    const x = Math.min(1, Math.max(0, u)) * UV_STEPS;
    const i = Math.min(UV_STEPS - 1, Math.floor(x));
    return table[i] + (table[i + 1] - table[i]) * (x - i);
  };
  const texU = (u: number, w: number) => {
    const uu = ((u % 1) + 1) % 1;
    return arc(uu <= 0.5 ? uu : 1 - uu, w) / uvPeriod;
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

  /* Leg ring point and normal with an unambiguous leg: t runs 0..1 around one
     leg (0 = inner seam, 0.5 = outer side, 1 = inner seam again). */
  const legPoint = (side: number, t: number, w: number, target: THREE.Vector3) => {
    const y = yOf(w);
    const angle = side > 0 ? Math.PI * (1 - 2 * t) : -Math.PI * (1 - 2 * t);
    fit.leg(side, angle, fit.legProfile === 'full' ? y : Math.max(y, fit.crotchY), target);
    target.y = y;
    return target;
  };
  const legNormal = (side: number, t: number, w: number, target: THREE.Vector3) => {
    const dw = 2e-3;
    const dt = 4e-4;
    const t1 = Math.min(1, t + dt);
    const t0 = Math.max(0, t - dt);
    legPoint(side, t, w, tF);
    legPoint(side, t1, Math.min(1, w + dw), tA);
    legPoint(side, t1, Math.max(0, w - dw), tB);
    tA.sub(tB);
    legPoint(side, t1, w, tC);
    legPoint(side, t0, w, tD);
    tC.sub(tD);
    target.crossVectors(tA, tC);
    tRadial.set(tF.x - side * fit.legCx(tF.y), 0, tF.z);
    if (target.lengthSq() > 1e-12 && tRadial.lengthSq() > 1e-12 && target.dot(tRadial) < 0) target.negate();
    if (target.lengthSq() < 1e-12) target.copy(tRadial);
    return target.normalize();
  };

  /* Normal along the crotch seam (w = wCrotch). The hip grid and the two leg
     grids share it, so the seam shades as one welded surface. At the crotch
     point, where the rise folds under, the normal is the average of its two
     neighbours: a neutral downward normal instead of a sideways pinch. */
  const sA = new THREE.Vector3();
  const sB = new THREE.Vector3();
  const sN = new THREE.Vector3();
  const seamSmooth = (uu: number, target: THREE.Vector3) => {
    const side = uu < 0.5 ? 1 : -1;
    const t = side > 0 ? 2 * uu : 2 * uu - 1;
    normal(uu, wCrotch, target);
    legNormal(side, t, wCrotch, sN);
    target.add(sN);
    return target.lengthSq() > 1e-12 ? target.normalize() : target.set(0, -1, 0);
  };
  const seamNormal = (u: number, target: THREE.Vector3) => {
    const uu = ((u % 1) + 1) % 1;
    const near = Math.min(Math.abs(uu), Math.abs(uu - 0.5), Math.abs(1 - uu));
    if (near < 1e-6) {
      seamSmooth(uu + 1 / 96, sA);
      seamSmooth(uu - 1 / 96, sB);
      target.addVectors(sA, sB);
      return target.lengthSq() > 1e-12 ? target.normalize() : target.set(0, -1, 0);
    }
    return seamSmooth(uu, target);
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
    localV = false,
    legSide = 0,
  ) => {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();

    const sample = (u: number, w: number, outP: THREE.Vector3, outN: THREE.Vector3) => {
      if (legSide !== 0) {
        const t = Math.min(1, Math.max(0, (u - u0) / (u1 - u0)));
        legPoint(legSide, t, w, outP);
        if (fit.properLegRing && Math.abs(w - wCrotch) < 1e-9) seamNormal(u, outN);
        else legNormal(legSide, t, w, outN);
      } else {
        point(u, w, outP);
        if (fit.properLegRing && Math.abs(w - wCrotch) < 1e-9) seamNormal(u, outN);
        else normal(u, w, outN);
      }
    };

    /* Keep the triangle winding matched to the outward normals on this grid. */
    let flip: boolean;
    if (legSide !== 0) {
      const wm = (w0 + w1) / 2;
      const um = u0 + (u1 - u0) * 0.25;
      sample(um, wm, tA, tE);
      sample(um + (u1 - u0) * 0.02, wm, tB, p);
      sample(um, wm + (w1 - w0) * 0.02, tC, p);
      tB.sub(tA);
      tC.sub(tA);
      p.crossVectors(tC, tB);
      flip = p.dot(tE) < 0;
    } else {
      point((u0 + u1) / 2, (w0 + w1) / 2, tF);
      flip = rawNormal((u0 + u1) / 2, (w0 + w1) / 2, tE).dot(radial((u0 + u1) / 2, (w0 + w1) / 2, tF)) < 0;
    }

    for (let j = 0; j <= wSeg; j += 1) {
      const w = w0 + (w1 - w0) * (j / wSeg);
      for (let i = 0; i <= uSeg; i += 1) {
        const u = u0 + (u1 - u0) * (i / uSeg);
        sample(u, w, p, n);
        if (offset !== 0) p.addScaledVector(n, offset);
        positions.push(p.x, p.y, p.z);
        normals.push(n.x, n.y, n.z);
        const cu = localUv ? i / uSeg : fit.clothUv ? texU(u, w) : u;
        const cv = localUv || localV ? j / wSeg : w;
        uvs.push(cu, cv);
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
    texU,
    wCrotch,
    wBand,
    buildHip: () => geometry(0, 1, 0, wCrotch, 96, fit.hipRows ?? 22),
    buildLeg: (side: number) =>
      geometry(side > 0 ? 0 : 0.5, side > 0 ? 0.5 : 1, wCrotch, wBand, 48, 56, 0, false, false, fit.properLegRing ? side : 0),
    buildBand: (side: number, offset = 0.0035, bandV = false) =>
      geometry(side > 0 ? 0 : 0.5, side > 0 ? 0.5 : 1, wBand, 1, 48, 5, offset, false, bandV, fit.properLegRing ? side : 0),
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
  clothUv: true,
  hipRows: 26,
  properLegRing: true,
  /* The rise columns (u 0 and 0.5) stay on the hip longest and tuck under only
     at the crotch; the side columns roll into the thighs over the full seat. */
  blendShape: (u) => 1 + 1.5 * (1 + Math.cos(4 * Math.PI * u)),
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
export const buildPantsCuff = (side: number) => pants.buildBand(side, 0.004, true);
export const buildPantsNumberPatch = (side: number) =>
  side > 0 ? pants.patch(0.158, 0.242, -1.86, -2.08) : pants.patch(0.758, 0.842, -1.86, -2.08);

/* Twin-needle stitching and soft seam shading painted on the trouser cloth,
   following the real construction: centre front rise, centre back rise, the
   inner-leg inseams, a crotch bartack, and gentle contact shading where the
   cloth meets the waistband, the ankle cuffs and the crotch. */
function paintPantsConstruction(context: CanvasRenderingContext2D, size: number, light: boolean) {
  const wCrotch = pants.wCrotch;
  const wBand = pants.wBand;
  const xAt = (u: number, w: number) => pants.texU(u, w) * size;
  const yAt = (w: number) => (1 - w) * size;
  const thread = light ? 'rgba(0,0,0,0.30)' : 'rgba(255,255,255,0.28)';
  const groove = 'rgba(0,0,0,0.30)';

  const line = (pts: [number, number][], color: string, width: number, dash: number[] = []) => {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = 'butt';
    context.setLineDash(dash);
    context.beginPath();
    pts.forEach(([x, y], index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
    context.stroke();
    context.setLineDash([]);
  };

  /* A seam: one soft groove and two rows of fine twin-needle stitches. */
  const seam = (u: number, w0: number, w1: number) => {
    const steps = 96;
    const pts: [number, number][] = [];
    for (let i = 0; i <= steps; i += 1) {
      const w = w0 + (w1 - w0) * (i / steps);
      pts.push([xAt(u, w), yAt(w)]);
    }
    /* The centre front column sits on the texture wrap edge: draw it on both
       sides so the seam stays complete across the wrap. */
    for (const dx of pts[0][0] < 8 ? [0, size] : [0]) {
      const moved = pts.map(([x, y]) => [x + dx, y] as [number, number]);
      line(moved, groove, 2.4);
      for (const offset of [-5, 5]) {
        line(moved.map(([x, y]) => [x + offset, y] as [number, number]), thread, 1.6, [9, 7]);
      }
    }
  };

  seam(0, 0, wCrotch);
  seam(0.5, 0, wCrotch);
  seam(0, wCrotch, 1);
  seam(0.5, wCrotch, 1);

  /* Bartack at the crotch point, where the rise seams meet the inseams. */
  const yC = yAt(wCrotch);
  for (const dx of [0, size]) {
    line([[dx - 6, yC - 6], [dx + 6, yC + 6]], thread, 1.8);
    line([[dx + 6, yC - 6], [dx - 6, yC + 6]], thread, 1.8);
  }
  const xB = xAt(0.5, wCrotch);
  line([[xB - 6, yC - 6], [xB + 6, yC + 6]], thread, 1.8);
  line([[xB + 6, yC - 6], [xB - 6, yC + 6]], thread, 1.8);

  /* Soft contact shading (gentle ambient occlusion). */
  const fade = (y0: number, y1: number, alpha: number) => {
    const gradient = context.createLinearGradient(0, y0, 0, y1);
    gradient.addColorStop(0, `rgba(0,0,0,${alpha})`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, Math.min(y0, y1), size, Math.abs(y1 - y0));
  };
  fade(size, size - 46, 0.2);
  fade(yAt(wBand), yAt(wBand) - 36, 0.16);
  const glow = (x: number, y: number, radius: number, alpha: number) => {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(0,0,0,${alpha})`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };
  glow(0, yC, 88, 0.22);
  glow(size, yC, 88, 0.22);
  glow(xB, yC, 64, 0.14);
}

/* Cloth-measure print map and construction paint handed to createBodyTexture
   for the trouser cloth. Texture v equals garment w (waist 0, hem 1). */
export const PANTS_CLOTH = {
  uMap: (u: number, v: number) => pants.texU(u, v),
  paint: paintPantsConstruction,
};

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
