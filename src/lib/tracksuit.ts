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

/* Shoulder yoke is shared with the jersey so the seams line up. */
export { buildYoke as buildJacketYoke, buildYokeSeam as buildJacketYokeSeam };

/* Long sleeves, cuffs, caps and armhole seams are shared with the jersey. */
export { buildSleeve as buildJacketSleeve, buildCuff as buildJacketCuff, buildSleeveCap as buildJacketSleeveCap };
export const buildJacketArmholeSeam = (side: number) => buildSleeveSeamRing(side, true, 0.18, 0.005);
export const buildJacketCuffSeam = (side: number) => buildSleeveSeamRing(side, true, 0.895, 0.005);
