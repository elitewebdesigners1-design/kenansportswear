import * as THREE from 'three';
import {
  buildCuff,
  buildGrid,
  buildSleeve,
  buildSleeveCap,
  buildSleeveSeamRing,
  buildTorsoPatch,
  buildYoke,
  buildYokeSeam,
  shortsHipPoint,
  shortsWaistPoint,
  torsoPoint,
} from './garment';

/*
  Real two-piece football tracksuit in the same human scale as the jersey kit.
  Jacket: tailored body with a longer zip hem, shoulder yoke, full-length
  sleeves, ribbed cuffs, stand collar, full front zipper, welt pockets, side
  panels and seams.
  Trousers: elastic waistband with drawstring, hip and seat, two full-length
  legs with thigh, knee folds, lower-leg taper, ankle cuffs, side stripes,
  slant pockets and seams.
  Coordinates match the jersey: chest at y 0.6, hem near y -1.21, ankles at
  y -3.0.
*/

const TAU = Math.PI * 2;
const smoothstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const sq = (value: number, power: number) => Math.sign(value) * Math.abs(value) ** power;

/* ---------------- Jacket ---------------- */

/* Same tailored upper body as the jersey, with a longer straight zip hem. */
export function jacketTorsoPoint(u: number, v: number, target: THREE.Vector3) {
  torsoPoint(u, v, target);
  const drop = 0.15 * (1 - smoothstep(v / 0.34));
  target.y -= drop;
  return target;
}

export const buildJacketTorso = (uSeg = 128, vSeg = 88) =>
  buildGrid(jacketTorsoPoint, uSeg, vSeg, 0, 1, 0, 1);

export const buildJacketSidePanel = (u0: number, u1: number) =>
  buildGrid(jacketTorsoPoint, 14, 50, u0, u1, 0.04, 0.95, 0.0035);

export const buildJacketHemBand = () =>
  buildGrid(jacketTorsoPoint, 128, 6, 0, 1, 0, 0.044, 0.006);

function torsoOutward(point: (u: number, v: number, target: THREE.Vector3) => THREE.Vector3, u: number, v: number, offset: number) {
  const p = point(u, v, new THREE.Vector3());
  const out = new THREE.Vector3(p.x, 0, p.z);
  if (out.lengthSq() > 1e-6) out.normalize();
  return p.addScaledVector(out, offset);
}

function ringTube(
  point: (u: number, v: number, target: THREE.Vector3) => THREE.Vector3,
  v: number,
  offset: number,
  radius: number,
  turns = 128,
) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < turns; i += 1) {
    points.push(torsoOutward(point, i / turns, v, offset));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true, 'centripetal'), 200, radius, 6, true);
}

export const buildJacketRingSeam = (v: number, offset = 0.009, radius = 0.0046) =>
  ringTube(jacketTorsoPoint, v, offset, radius);

export function buildJacketSideSeam(u: number, v0 = 0.03, v1 = 0.975, offset = 0.008, radius = 0.0044) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 42; i += 1) {
    points.push(torsoOutward(jacketTorsoPoint, u, v0 + ((v1 - v0) * i) / 42, offset));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal'), 96, radius, 6, false);
}

/* Stand collar: a rounded knit band around the neck opening. v 0 base to 1 top. */
export function jacketCollarPoint(u: number, v: number, target: THREE.Vector3) {
  const angle = u * TAU;
  const front = Math.max(0, Math.sin(angle));
  const rx = 0.212 + 0.012 * v;
  const rz = 0.178 + 0.008 * v;
  const base = 1.0 - 0.055 * front;
  const y = base + v * (0.165 - 0.035 * front);
  target.set(sq(Math.cos(angle), 0.95) * rx, y, sq(Math.sin(angle), 0.95) * rz);
  return target;
}

export const buildJacketCollar = () => buildGrid(jacketCollarPoint, 72, 10, 0, 1, 0, 1, 0.006);

/* Front centreline for the full-length zipper, from the hem up to the collar top. */
function zipCurve() {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i += 1) {
    const p = jacketTorsoPoint(0.25, i / 28, new THREE.Vector3());
    p.z += 0.014;
    points.push(p);
  }
  points.push(new THREE.Vector3(0, 0.965, 0.205));
  points.push(new THREE.Vector3(0, 1.02, 0.188));
  points.push(new THREE.Vector3(0, 1.075, 0.196));
  return new THREE.CatmullRomCurve3(points, false, 'centripetal');
}

export const buildJacketZip = () => {
  const curve = zipCurve();
  return buildGrid(
    (u, v, target) => {
      curve.getPointAt(Math.min(0.999, v), target);
      target.x += (u - 0.5) * 0.05;
      target.z += 0.003;
    },
    4,
    96,
    0,
    1,
    0,
    1,
    0,
  );
};

export const buildJacketZipPull = () =>
  new THREE.BoxGeometry(0.036, 0.08, 0.018).translate(0, 0.97, 0.236);

/* Slant welt pockets on the lower front panels. */
export function buildJacketPocket(sideSign: number) {
  return buildGrid(
    (u, v, target) => {
      const uCenter = 0.25 + sideSign * (0.072 + 0.05 * v);
      const s = 0.06 + v * 0.17;
      jacketTorsoPoint(uCenter + (u - 0.5) * 0.013, s, target);
      const out = new THREE.Vector3(target.x, 0, target.z);
      if (out.lengthSq() > 1e-6) out.normalize();
      target.addScaledVector(out, 0.011);
    },
    4,
    16,
    0,
    1,
    0,
    1,
    0,
  );
}

/* Chest patch for the team name, and the shared chest/back print areas. */
export const buildJacketChestPatch = () => buildTorsoPatch(0.25 + 0.09, 0.25 - 0.09, 0.56, 0.64);

/* ---------------- Trousers ---------------- */

const PANTS = {
  x: 0.305,
  topY: -1.36,
  ankleY: -2.96,
};

function pantsLegRadius(v: number) {
  const thigh = 0.342;
  const knee = 0.262;
  const calf = 0.238;
  const ankle = 0.186;
  if (v < 0.5) return thigh + (knee - thigh) * smoothstep(v / 0.5);
  if (v < 0.78) return knee + (calf - knee) * smoothstep((v - 0.5) / 0.28);
  return calf + (ankle - calf) * smoothstep((v - 0.78) / 0.22);
}

export function pantsLegPoint(side: number, u: number, v: number, target: THREE.Vector3) {
  const angle = u * TAU;
  const y = PANTS.topY + (PANTS.ankleY - PANTS.topY) * v;
  const cx = side * (0.295 + 0.03 * (1 - v));
  const radius = pantsLegRadius(v);
  /* Knee folds and soft gathers above the ankle cuff. */
  const kneeBand =
    smoothstep((v - 0.34) / 0.12) * (1 - smoothstep((v - 0.54) / 0.16));
  const ankleFold = smoothstep((v - 0.8) / 0.2);
  const folds =
    1 +
    kneeBand *
      (0.03 * Math.sin(v * 62 + side * 1.3 + Math.cos(angle * 2) * 1.4) +
        0.016 * Math.sin(angle * 3 + v * 11)) +
    ankleFold * (0.018 * Math.sin(v * 42 + side) + 0.012 * Math.sin(angle * 4 + v * 9));
  const rx = radius * (1 + 0.018 * Math.sin(Math.PI * v)) * folds;
  const rz = radius * 0.94 * folds;
  target.set(cx + sq(Math.cos(angle), 0.9) * rx, y, sq(Math.sin(angle), 0.9) * rz);
  return target;
}

export const buildPantsHip = () => buildGrid(shortsHipPoint, 128, 28, 0, 1, 0, 1);
export const buildPantsWaistband = () => buildGrid(shortsWaistPoint, 96, 8, 0, 1, 0, 1, -0.005);
export const buildPantsLeg = (side: number) =>
  buildGrid((u, v, target) => pantsLegPoint(side, u, v, target), 72, 52, 0, 1, 0, 1);
export const buildPantsCuff = (side: number) =>
  buildGrid(
    (u, v, target) => pantsLegPoint(side, u, 0.94 + v * 0.06, target),
    72,
    5,
    0,
    1,
    0,
    1,
    -0.008,
  );

export const buildPantsSideStripe = (side: number) => {
  const center = side > 0 ? 0 : 0.5;
  return buildGrid(
    (u, v, target) => pantsLegPoint(side, center + u, v, target),
    6,
    44,
    -0.028,
    0.028,
    0.015,
    0.94,
    -0.006,
  );
};

export const buildPantsHipStripe = (uCenter: number) =>
  buildGrid(shortsHipPoint, 8, 24, uCenter - 0.029, uCenter + 0.029, 0.015, 1, -0.005);

/* Slant front pocket welts below the waistband. */
export function buildPantsPocket(sideSign: number) {
  return buildGrid(
    (u, v, target) => {
      const uCenter = 0.25 + sideSign * (0.118 - 0.05 * v);
      shortsHipPoint(uCenter + (u - 0.5) * 0.014, 0.36 + v * 0.5, target);
      const out = new THREE.Vector3(target.x, 0, target.z);
      if (out.lengthSq() > 1e-6) out.normalize();
      target.addScaledVector(out, 0.01);
    },
    4,
    14,
    0,
    1,
    0,
    1,
    0,
  );
}

export function buildPantsLegRing(side: number, v: number, offset = -0.009, radius = 0.0042) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 72; i += 1) {
    const u = i / 72;
    const p = pantsLegPoint(side, u, v, new THREE.Vector3());
    const cx = side * (0.295 + 0.03 * (1 - v));
    const out = new THREE.Vector3(p.x - cx, 0, p.z).normalize();
    points.push(p.addScaledVector(out, offset));
  }
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, true, 'centripetal'),
    140,
    radius,
    6,
    true,
  );
}

export function buildPantsLegSeam(side: number, uCenter: number, v0 = 0.02, v1 = 0.93, offset = -0.008, radius = 0.004) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i += 1) {
    const v = v0 + ((v1 - v0) * i) / 36;
    const p = pantsLegPoint(side, uCenter, v, new THREE.Vector3());
    const cx = side * (0.295 + 0.03 * (1 - v));
    const out = new THREE.Vector3(p.x - cx, 0, p.z).normalize();
    points.push(p.addScaledVector(out, offset));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal'), 96, radius, 6, false);
}

export const buildPantsWaistStitch = (v = 0.016, offset = 0.012, radius = 0.004) =>
  ringTube(shortsHipPoint as unknown as (u: number, v: number, t: THREE.Vector3) => THREE.Vector3, v, offset, radius, 128);

export const buildPantsWaistSeam = () => {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 128; i += 1) {
    const u = i / 128;
    const p = shortsWaistPoint(u, 0.86, new THREE.Vector3());
    const out = new THREE.Vector3(p.x, 0, p.z).normalize();
    points.push(p.addScaledVector(out, 0.009));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true, 'centripetal'), 180, 0.0034, 6, true);
};

/* Two drawstring cords hang from the front of the waistband. */
export function buildPantsDrawstring(sideSign: number) {
  const points = [
    new THREE.Vector3(sideSign * 0.026, -1.104, 0.258),
    new THREE.Vector3(sideSign * 0.05, -1.15, 0.288),
    new THREE.Vector3(sideSign * 0.044, -1.22, 0.294),
    new THREE.Vector3(sideSign * 0.062, -1.29, 0.288),
  ];
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'centripetal'), 28, 0.008, 8, false);
}

/* Small thigh patch for the player number and logo on the right leg. */
export const buildPantsNumberPatch = (side: number) =>
  buildGrid(
    (u, v, target) => pantsLegPoint(side, 0.25 + (u - 0.5) * 0.26, 0.12 + v * 0.22, target),
    10,
    12,
    0,
    1,
    0,
    1,
    -0.009,
  );

/* Shoulder yoke is shared with the jersey so the seams line up. */
export { buildYoke as buildJacketYoke, buildYokeSeam as buildJacketYokeSeam };

/* Long sleeves, cuffs, caps and armhole seams are shared with the jersey. */
export { buildSleeve as buildJacketSleeve, buildCuff as buildJacketCuff, buildSleeveCap as buildJacketSleeveCap };
export const buildJacketArmholeSeam = (side: number) => buildSleeveSeamRing(side, true, 0.18, 0.005);
export const buildJacketCuffSeam = (side: number) => buildSleeveSeamRing(side, true, 0.895, 0.005);
