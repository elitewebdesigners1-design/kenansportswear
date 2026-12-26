import * as THREE from 'three';
import type { KitConfig, PatternId } from '@/lib/studio';

/*
  Geometry and texture builders for the 3D football jersey.
  Every surface is generated from the same garment profile, so the torso,
  shoulder yoke, sleeves, collar and printed artwork share one shape.
  Arrows: u runs around the garment, v runs from the hem (0) to the shoulders (1).
*/

const TAU = Math.PI * 2;

type ProfileKey = { t: number; y: number; rx: number; rz: number };

const TORSO_PROFILE: ProfileKey[] = [
  { t: 0, y: -1.06, rx: 0.585, rz: 0.27 },
  { t: 0.16, y: -0.88, rx: 0.598, rz: 0.282 },
  { t: 0.44, y: -0.34, rx: 0.625, rz: 0.305 },
  { t: 0.66, y: 0.16, rx: 0.678, rz: 0.33 },
  { t: 0.84, y: 0.56, rx: 0.752, rz: 0.335 },
  { t: 0.95, y: 0.79, rx: 0.818, rz: 0.322 },
  { t: 1, y: 0.9, rx: 0.8, rz: 0.292 },
];

const smoothstep = (x: number) => x * x * (3 - 2 * x);
const superPower = 0.78;

function profileAt(v: number) {
  const t = Math.min(1, Math.max(0, v));
  for (let i = 1; i < TORSO_PROFILE.length; i += 1) {
    const a = TORSO_PROFILE[i - 1];
    const b = TORSO_PROFILE[i];
    if (t <= b.t) {
      const k = smoothstep((t - a.t) / (b.t - a.t));
      return {
        y: a.y + (b.y - a.y) * k,
        rx: a.rx + (b.rx - a.rx) * k,
        rz: a.rz + (b.rz - a.rz) * k,
      };
    }
  }
  const last = TORSO_PROFILE[TORSO_PROFILE.length - 1];
  return { y: last.y, rx: last.rx, rz: last.rz };
}

const sq = (value: number, power: number) =>
  Math.sign(value) * Math.abs(value) ** power;

export function torsoPoint(u: number, v: number, target: THREE.Vector3) {
  const angle = u * TAU;
  const { y, rx, rz } = profileAt(v);
  const x = sq(Math.cos(angle), superPower) * rx * (1 + (v > 0.9 ? -(v - 0.9) * 0.22 : 0));
  const z = sq(Math.sin(angle), superPower) * rz;
  target.set(x, y, z);
  return target;
}

export function yokePoint(u: number, s: number, target: THREE.Vector3) {
  const angle = u * TAU;
  const outer = torsoPoint(u, 1, new THREE.Vector3());
  const front = Math.max(0, Math.sin(angle));
  const dip = 0.085 * front ** 1.35;
  const neckRadius = 0.185;
  const innerX = sq(Math.cos(angle), 0.95) * neckRadius;
  const innerZ = sq(Math.sin(angle), 0.95) * neckRadius * 0.82;
  const innerY = 1.035 - dip;
  const k = smoothstep(s);
  const crown = Math.sin(Math.PI * s);
  target.set(
    outer.x + (innerX - outer.x) * k,
    outer.y + (innerY - outer.y) * k + crown * 0.05 * (1 - 0.45 * front),
    outer.z + (innerZ - outer.z) * k + crown * 0.022 * Math.sign(Math.sin(angle)),
  );
  return target;
}

export function collarCurve(): THREE.CatmullRomCurve3 {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 72; i += 1) {
    const u = i / 72;
    const angle = u * TAU;
    const neckRadius = 0.185;
    const dip = 0.085 * Math.max(0, Math.sin(angle)) ** 1.35;
    points.push(
      new THREE.Vector3(
        sq(Math.cos(angle), 0.95) * neckRadius,
        1.035 - dip,
        sq(Math.sin(angle), 0.95) * neckRadius * 0.82,
      ),
    );
  }
  return new THREE.CatmullRomCurve3(points, true, 'centripetal');
}

/* ---------------- Sleeves ---------------- */

const sleeveStart = (side: number) => new THREE.Vector3(side * 0.6, 0.7, 0);
const sleeveControl = (side: number) => new THREE.Vector3(side * 0.99, 0.44, 0.02);
const sleeveEnd = (side: number, long: boolean) =>
  long ? new THREE.Vector3(side * 1.18, -0.66, 0.02) : new THREE.Vector3(side * 1.09, -0.14, 0.02);

function bezier(side: number, long: boolean, s: number) {
  const a = sleeveStart(side);
  const b = sleeveControl(side);
  const c = sleeveEnd(side, long);
  const inv = 1 - s;
  return new THREE.Vector3(
    inv * inv * a.x + 2 * inv * s * b.x + s * s * c.x,
    inv * inv * a.y + 2 * inv * s * b.y + s * s * c.y,
    inv * inv * a.z + 2 * inv * s * b.z + s * s * c.z,
  );
}

function sleeveTangent(side: number, long: boolean, s: number) {
  const a = sleeveStart(side);
  const b = sleeveControl(side);
  const c = sleeveEnd(side, long);
  const inv = 1 - s;
  return new THREE.Vector3(
    2 * inv * (b.x - a.x) + 2 * s * (c.x - b.x),
    2 * inv * (b.y - a.y) + 2 * s * (c.y - b.y),
    2 * inv * (b.z - a.z) + 2 * s * (c.z - b.z),
  ).normalize();
}

function sleeveRadius(long: boolean, s: number) {
  /* Short sleeves keep a fuller opening. Long sleeves taper to the wrist. */
  return 0.238 - (long ? 0.112 : 0.04) * s;
}

export function sleevePoint(
  side: number,
  long: boolean,
  s: number,
  theta: number,
  target: THREE.Vector3,
) {
  const center = bezier(side, long, s);
  const tangent = sleeveTangent(side, long, s);
  const depth = new THREE.Vector3(0, 0, 1);
  const inPlane = new THREE.Vector3().crossVectors(depth, tangent).normalize();
  const normal = new THREE.Vector3().crossVectors(tangent, inPlane).normalize();
  const radius = sleeveRadius(long, s);
  target
    .copy(center)
    .addScaledVector(inPlane, Math.cos(theta) * radius)
    .addScaledVector(normal, Math.sin(theta) * radius * 0.64);
  return target;
}

/* ---------------- Generic grid builder ---------------- */

type PointFn = (u: number, v: number, target: THREE.Vector3) => void;

export function buildGrid(
  point: PointFn,
  uSeg: number,
  vSeg: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  offset = 0,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  const p = new THREE.Vector3();
  const pu = new THREE.Vector3();
  const pv = new THREE.Vector3();
  const du = new THREE.Vector3();
  const dv = new THREE.Vector3();
  const n = new THREE.Vector3();
  const eps = 1e-4;

  for (let j = 0; j <= vSeg; j += 1) {
    const v = v0 + (v1 - v0) * (j / vSeg);
    for (let i = 0; i <= uSeg; i += 1) {
      const u = u0 + (u1 - u0) * (i / uSeg);
      point(u, v, p);
      point(u + eps, v, pu);
      point(u, v + eps, pv);
      du.subVectors(pu, p).normalize();
      dv.subVectors(pv, p).normalize();
      n.crossVectors(dv, du).normalize();
      if (!Number.isFinite(n.x) || n.lengthSq() < 0.5) n.copy(p).normalize();
      if (offset !== 0) p.addScaledVector(n, offset);
      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(i / uSeg, j / vSeg);
    }
  }

  const indices: number[] = [];
  const row = uSeg + 1;
  for (let j = 0; j < vSeg; j += 1) {
    for (let i = 0; i < uSeg; i += 1) {
      const a = j * row + i;
      const b = (j + 1) * row + i;
      const c = (j + 1) * row + i + 1;
      const d = j * row + i + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

export const buildTorso = (uSeg = 128, vSeg = 84) =>
  buildGrid(torsoPoint, uSeg, vSeg, 0, 1, 0, 1);

export const buildYoke = (uSeg = 128, vSeg = 26) =>
  buildGrid(yokePoint, uSeg, vSeg, 0, 1, 0, 1);

export const buildSidePanel = (u0: number, u1: number) =>
  buildGrid(torsoPoint, 12, 44, u0, u1, 0.06, 0.94, 0.0035);

export const buildCuff = (side: number, long: boolean) =>
  buildGrid(
    (u, v, target) => sleevePoint(side, long, 0.9 + v * 0.1, u * TAU, target),
    40,
    4,
    0,
    1,
    0,
    1,
    0.008,
  );

export const buildSleeve = (side: number, long: boolean) =>
  buildGrid(
    (u, v, target) => sleevePoint(side, long, v * 0.94, u * TAU, target),
    40,
    30,
    0,
    1,
    0,
    1,
  );

export function buildSleeveCap(side: number, long: boolean) {
  const segments = 40;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const center = bezier(side, long, 1);
  const tangent = sleeveTangent(side, long, 1);
  const p = new THREE.Vector3();

  positions.push(center.x, center.y, center.z);
  normals.push(tangent.x, tangent.y, tangent.z);
  uvs.push(0.5, 0.5);

  for (let i = 0; i <= segments; i += 1) {
    sleevePoint(side, long, 1, (i / segments) * TAU, p);
    positions.push(p.x, p.y, p.z);
    normals.push(tangent.x, tangent.y, tangent.z);
    uvs.push(i / segments, 0);
  }

  const indices: number[] = [];
  for (let i = 1; i <= segments; i += 1) indices.push(0, i + 1, i);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

/* Hem band and stitching lines. All of them follow the garment surface. */
export const buildHemBand = () =>
  buildGrid(torsoPoint, 128, 5, 0, 1, 0, 0.034, 0.006);

function torsoOutward(u: number, v: number, offset: number) {
  const p = torsoPoint(u, v, new THREE.Vector3());
  const out = new THREE.Vector3(p.x, 0, p.z).normalize();
  return p.addScaledVector(out, offset);
}

export function buildTorsoRingSeam(v: number, offset = 0.008, radius = 0.0042) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 128; i += 1) points.push(torsoOutward(i / 128, v, offset));
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, true, 'centripetal'),
    200,
    radius,
    6,
    true,
  );
}

export function buildTorsoVerticalSeam(u: number, v0 = 0.03, v1 = 0.985, offset = 0.008, radius = 0.004) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i += 1) {
    points.push(torsoOutward(u, v0 + ((v1 - v0) * i) / 40, offset));
  }
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, false, 'centripetal'),
    84,
    radius,
    6,
    false,
  );
}

export function buildYokeSeam(offset = 0.009, radius = 0.0055) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 128; i += 1) {
    const p = yokePoint(i / 128, 0.06, new THREE.Vector3());
    const out = new THREE.Vector3(p.x, 0, p.z).normalize();
    points.push(p.addScaledVector(out, offset));
  }
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, true, 'centripetal'),
    200,
    radius,
    6,
    true,
  );
}

export function buildSleeveSeamRing(side: number, long: boolean, s: number, radius = 0.0042) {
  const points: THREE.Vector3[] = [];
  const center = bezier(side, long, s);
  for (let i = 0; i < 48; i += 1) {
    const p = sleevePoint(side, long, s, (i / 48) * TAU, new THREE.Vector3());
    const out = p.clone().sub(center).normalize();
    points.push(p.addScaledVector(out, 0.006));
  }
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, true, 'centripetal'),
    96,
    radius,
    6,
    true,
  );
}

/* Curved print area that follows the garment surface. */
export function buildTorsoPatch(u0: number, u1: number, v0: number, v1: number) {
  return buildGrid(torsoPoint, 24, 16, u0, u1, v0, v1, 0.006);
}

export function buildSleevePatch(side: number, long: boolean) {
  return buildGrid(
    (u, v, target) => sleevePoint(side, long, 0.14 + v * 0.16, 0.3 + u * 0.9, target),
    12,
    12,
    0,
    1,
    0,
    1,
    0.007,
  );
}

/* ---------------- Textures ---------------- */

const SIZE = 1024;

function paintPattern(
  context: CanvasRenderingContext2D,
  pattern: PatternId,
  color: string,
  intensity: number,
) {
  if (pattern === 'solid') return;
  context.save();
  context.globalAlpha = Math.max(0, Math.min(1, intensity));
  context.fillStyle = color;
  context.strokeStyle = color;

  if (pattern === 'fade') {
    const gradient = context.createLinearGradient(0, 0, 0, SIZE);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(0.55, color);
    gradient.addColorStop(1, color);
    context.globalAlpha = 1;
    context.fillStyle = gradient;
    context.globalAlpha = Math.max(0, Math.min(1, intensity));
    context.fillRect(0, 0, SIZE, SIZE);
  } else if (pattern === 'classic-stripes') {
    for (let x = -SIZE; x < SIZE * 2; x += 102) context.fillRect(x, 0, 50, SIZE);
  } else if (pattern === 'pinstripes') {
    for (let x = -SIZE; x < SIZE * 2; x += 38) context.fillRect(x, 0, 6, SIZE);
  } else if (pattern === 'hoops') {
    for (let y = -SIZE; y < SIZE * 2; y += 138) context.fillRect(0, y, SIZE, 66);
  } else if (pattern === 'diagonal') {
    context.translate(SIZE / 2, SIZE / 2);
    context.rotate((-32 * Math.PI) / 180);
    for (let x = -SIZE * 1.6; x < SIZE * 1.6; x += 132) context.fillRect(x, -SIZE, 62, SIZE * 2);
  } else if (pattern === 'chevron') {
    context.lineWidth = 28;
    context.lineJoin = 'miter';
    for (let y = -160; y < SIZE + 160; y += 132) {
      context.beginPath();
      for (let x = -80; x <= SIZE + 80; x += 25) {
        const wave = Math.abs((((x + 150) % 150) / 150) * 2 - 1);
        const py = y + wave * 66;
        if (x === -80) context.moveTo(x, py);
        else context.lineTo(x, py);
      }
      context.stroke();
    }
  } else if (pattern === 'geometric') {
    for (let x = 0; x < SIZE; x += 84) {
      for (let y = 0; y < SIZE; y += 84) {
        context.beginPath();
        context.moveTo(x, y + 84);
        context.lineTo(x + 42, y);
        context.lineTo(x + 84, y + 84);
        context.closePath();
        context.fill();
      }
    }
  } else if (pattern === 'tonal') {
    context.lineWidth = 3;
    for (let x = -SIZE; x < SIZE * 2; x += 16) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x + SIZE, SIZE);
      context.stroke();
    }
  } else if (pattern === 'halftone') {
    for (let x = 12; x < SIZE; x += 24) {
      for (let y = 12; y < SIZE; y += 24) {
        context.beginPath();
        context.arc(x, y, 4.2, 0, TAU);
        context.fill();
      }
    }
  }
  context.restore();
}

/* =====================================================================
   MATCHING SHORTS AND SOCKS
   The kit sits in one scene: the jersey hem ends at y -1.06, the shorts
   waistband sits behind it, and the socks stand below the shorts legs.
   ===================================================================== */

const SHORTS = {
  waistY: -1.12,
  waistRx: 0.56,
  waistRz: 0.27,
  waistBandY: -1.03,
  hipY: -1.66,
  hipRx: 0.64,
  hipRz: 0.32,
  legTopY: -1.42,
  hemY: -2.18,
  legRx: 0.345,
  legRz: 0.29,
  legX: 0.3,
};

export function shortsHipPoint(u: number, v: number, target: THREE.Vector3) {
  const angle = u * TAU;
  const k = smoothstep(v);
  const y = SHORTS.waistY + (SHORTS.hipY - SHORTS.waistY) * v;
  const rx = SHORTS.waistRx + (SHORTS.hipRx - SHORTS.waistRx) * k;
  const rz = SHORTS.waistRz + (SHORTS.hipRz - SHORTS.waistRz) * k;
  target.set(sq(Math.cos(angle), 0.82) * rx, y, sq(Math.sin(angle), 0.82) * rz);
  return target;
}

/* Waistband band that rises behind the jersey hem. */
export function shortsWaistPoint(u: number, v: number, target: THREE.Vector3) {
  const angle = u * TAU;
  const y = SHORTS.waistY + (SHORTS.waistBandY - SHORTS.waistY) * v;
  const rx = SHORTS.waistRx - 0.012 + 0.014 * v;
  const rz = SHORTS.waistRz - 0.010 + 0.012 * v;
  target.set(sq(Math.cos(angle), 0.82) * rx, y, sq(Math.sin(angle), 0.82) * rz);
  return target;
}

/* One leg. The two legs overlap at x = 0 and form the crotch. */
export function shortsLegPoint(side: number, u: number, v: number, target: THREE.Vector3) {
  const angle = u * TAU;
  const y = SHORTS.legTopY + (SHORTS.hemY - SHORTS.legTopY) * v;
  const cx = side * (SHORTS.legX + 0.055 * v);
  const rx = SHORTS.legRx * (1 - 0.07 * v);
  const rz = SHORTS.legRz * (1 - 0.05 * v);
  target.set(cx + sq(Math.cos(angle), 0.85) * rx, y, sq(Math.sin(angle), 0.85) * rz);
  return target;
}

export const buildShortsHip = () => buildGrid(shortsHipPoint, 96, 22, 0, 1, 0, 1);

/* v runs downward on shorts and socks, so offset uses a negative value to go outward. */
export const buildShortsWaistband = () =>
  buildGrid(shortsWaistPoint, 64, 4, 0, 1, 0, 1, -0.006);

export const buildShortsLeg = (side: number) =>
  buildGrid((u, v, target) => shortsLegPoint(side, u, v, target), 48, 26, 0, 1, 0, 1);

/* Hem trim band at the bottom of each leg. */
export const buildShortsLegTrim = (side: number) =>
  buildGrid(
    (u, v, target) => shortsLegPoint(side, u, 0.94 + v * 0.06, target),
    48,
    3,
    0,
    1,
    0,
    1,
    -0.007,
  );

/* Side stripe that runs down the hip and the outside of the leg. */
export const buildShortsHipStripe = (uCenter: number) =>
  buildGrid(shortsHipPoint, 6, 20, uCenter - 0.03, uCenter + 0.03, 0.02, 1, -0.005);

export const buildShortsLegStripe = (side: number) => {
  const center = side > 0 ? 0 : 0.5;
  return buildGrid(
    (u, v, target) => shortsLegPoint(side, center + u, v, target),
    5,
    24,
    -0.03,
    0.03,
    0,
    0.94,
    -0.006,
  );
};

export function buildShortsRingSeam(
  point: (u: number, v: number, target: THREE.Vector3) => void,
  v: number,
  offset = 0.009,
  radius = 0.005,
  u0 = 0,
  u1 = 1,
) {
  const points: THREE.Vector3[] = [];
  const closed = Math.abs(u1 - u0 - 1) < 1e-6;
  const count = closed ? 96 : 48;
  for (let i = 0; i < (closed ? count : count + 1); i += 1) {
    const u = u0 + ((u1 - u0) * i) / count;
    const p = new THREE.Vector3();
    point(u, v, p);
    const out = new THREE.Vector3(p.x, 0, p.z);
    if (out.lengthSq() > 1e-6) out.normalize();
    points.push(p.addScaledVector(out, offset));
  }
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, closed, 'centripetal'),
    closed ? 160 : 80,
    radius,
    6,
    closed,
  );
}

const sockPointFn = (side: number) => (u: number, v: number, target: THREE.Vector3) =>
  sockPoint(side, u, v, target);

/* ---------------- Socks ---------------- */

const SOCK = {
  topY: -2.26,
  bottomY: -3.06,
  topRx: 0.105,
  topRz: 0.1,
  bottomRx: 0.088,
  bottomRz: 0.084,
  x: 0.305,
};

export function sockPoint(side: number, u: number, v: number, target: THREE.Vector3) {
  const angle = u * TAU;
  const y = SOCK.topY + (SOCK.bottomY - SOCK.topY) * v;
  const calf = 1 + 0.09 * Math.sin(Math.PI * Math.min(1, v * 1.35));
  const rx = (SOCK.topRx + (SOCK.bottomRx - SOCK.topRx) * v) * calf;
  const rz = (SOCK.topRz + (SOCK.bottomRz - SOCK.topRz) * v) * calf;
  target.set(side * SOCK.x + Math.cos(angle) * rx, y, Math.sin(angle) * rz);
  return target;
}

export const buildSockBody = (side: number) =>
  buildGrid(sockPointFn(side), 36, 22, 0, 1, 0, 1);

export const buildSockCuff = (side: number) =>
  buildGrid((u, v, target) => sockPoint(side, u, v * 0.2, target), 36, 4, 0, 1, 0, 1, -0.007);

export const buildSockStripe = (side: number, v0: number, v1: number) =>
  buildGrid(
    (u, v, target) => sockPoint(side, u, v0 + (v1 - v0) * v, target),
    36,
    2,
    0,
    1,
    0,
    1,
    -0.0065,
  );

/* Small front patch for the sock wordmark. */
export const buildSockPatch = (side: number) =>
  buildGrid(sockPointFn(side), 12, 6, 0.36, 0.14, 0.52, 0.65, -0.0065);

/* Small front patch for the shorts number. */
export const buildShortsNumberPatch = (side: number) => {
  const center = 0.25;
  return buildGrid(
    (u, v, target) => shortsLegPoint(side, u, v, target),
    10,
    10,
    center + 0.085,
    center - 0.085,
    0.3,
    0.74,
    -0.0065,
  );
};

export function createBodyTexture(config: KitConfig, hem = true): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is not available.');

  context.fillStyle = config.body;
  context.fillRect(0, 0, SIZE, SIZE);
  paintPattern(context, config.pattern, config.secondary, config.patternIntensity);

  /* Soft tonal shading so the flat textile does not read as plastic. */
  const shade = context.createLinearGradient(0, 0, SIZE, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.16)');
  shade.addColorStop(0.2, 'rgba(0,0,0,0)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0.04)');
  shade.addColorStop(0.8, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.16)');
  context.fillStyle = shade;
  context.fillRect(0, 0, SIZE, SIZE);

  /* Hem stitching and a soft edge line at the bottom of the garment. */
  if (hem) {
    context.fillStyle = 'rgba(0,0,0,0.24)';
    context.fillRect(0, SIZE - 9, SIZE, 2);
    context.fillStyle = 'rgba(255,255,255,0.12)';
    context.fillRect(0, SIZE - 22, SIZE, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

export function createWeaveTexture(repeatX = 26, repeatY = 34): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is not available.');
  context.fillStyle = '#808080';
  context.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    context.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)';
    context.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 4) {
    context.fillStyle = 'rgba(0,0,0,0.06)';
    context.fillRect(x, 0, 1, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 4;
  return texture;
}

export function createLabelTexture({
  text,
  color,
  family,
  weight,
  tracking = 0,
  width = 1024,
  height = 256,
}: {
  text: string;
  color: string;
  family: string;
  weight: number;
  tracking?: number;
  width?: number;
  height?: number;
}): THREE.CanvasTexture | null {
  if (!text.trim()) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const spaced = tracking > 0 ? text.split('').join('\u200a'.repeat(Math.round(tracking / 2))) : text;
  let fontSize = Math.round(height * 0.78);
  context.font = `${weight} ${fontSize}px ${family}`;
  const target = width * 0.9;
  const measured = context.measureText(spaced).width;
  if (measured > target) {
    fontSize = Math.max(12, Math.floor((fontSize * target) / measured));
    context.font = `${weight} ${fontSize}px ${family}`;
  }
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = color;
  context.fillText(spaced, width / 2, height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
