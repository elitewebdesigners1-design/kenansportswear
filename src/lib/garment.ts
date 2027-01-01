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
  { t: 0.14, y: -0.9, rx: 0.6, rz: 0.285 },
  { t: 0.32, y: -0.56, rx: 0.617, rz: 0.3 },
  { t: 0.5, y: -0.2, rx: 0.645, rz: 0.315 },
  { t: 0.68, y: 0.18, rx: 0.692, rz: 0.328 },
  { t: 0.84, y: 0.52, rx: 0.75, rz: 0.332 },
  { t: 0.92, y: 0.7, rx: 0.782, rz: 0.325 },
  /* Rounded shoulder cap: the side rolls over into the shoulder line. */
  { t: 0.965, y: 0.82, rx: 0.72, rz: 0.305 },
  { t: 1, y: 0.9, rx: 0.52, rz: 0.27 },
];

/* Clamped so values outside 0..1 do not blow up. */
const smoothstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const superPower = 0.78;

/* Smooth cubic profile through the keys. Catmull-Rom tangents keep the slope
   continuous at each key, so the cloth has no flat rings or shading bands. */
function profileValue(key: 'y' | 'rx' | 'rz', i: number, t: number) {
  const p1 = TORSO_PROFILE[i];
  const p2 = TORSO_PROFILE[i + 1];
  const p0 = TORSO_PROFILE[Math.max(0, i - 1)];
  const p3 = TORSO_PROFILE[Math.min(TORSO_PROFILE.length - 1, i + 2)];
  const h = p2.t - p1.t;
  const u = (t - p1.t) / h;
  const m1 = ((p2[key] - p0[key]) / Math.max(1e-6, p2.t - p0.t)) * h;
  const m2 = ((p3[key] - p1[key]) / Math.max(1e-6, p3.t - p1.t)) * h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * p1[key] +
    (u3 - 2 * u2 + u) * m1 +
    (-2 * u3 + 3 * u2) * p2[key] +
    (u3 - u2) * m2
  );
}

function profileAt(v: number) {
  const t = Math.min(1, Math.max(0, v));
  for (let i = 0; i < TORSO_PROFILE.length - 1; i += 1) {
    if (t <= TORSO_PROFILE[i + 1].t) {
      return {
        y: profileValue('y', i, t),
        rx: profileValue('rx', i, t),
        rz: profileValue('rz', i, t),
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
  let x = sq(Math.cos(angle), superPower) * rx * (1 + (v > 0.9 ? -(v - 0.9) * 0.22 : 0));
  let z = sq(Math.sin(angle), superPower) * rz;
  /* Natural drape folds: soft ripples that gather toward the hem and the sides. */
  const hemFold = smoothstep((0.44 - v) / 0.44);
  const drape =
    (Math.sin(angle * 6 + v * 11) * 0.007 + Math.sin(angle * 3 - v * 16 + 0.7) * 0.004) * hemFold;
  const ripple = drape + Math.sin(Math.PI * Math.min(1, Math.max(0, v))) * 0.003 * Math.sin(angle * 5 + v * 7);
  x += Math.cos(angle) * ripple;
  z += Math.sin(angle) * ripple * 1.15;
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
    outer.y + (innerY - outer.y) * k + crown * 0.016 * (1 - 0.35 * front),
    outer.z + (innerZ - outer.z) * k + crown * 0.006 * Math.sign(Math.sin(angle)),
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

const sleeveStart = (side: number) => new THREE.Vector3(side * 0.56, 0.63, 0);
const sleeveControl = (side: number) => new THREE.Vector3(side * 0.97, 0.4, 0.02);
const sleeveEnd = (side: number, long: boolean) =>
  long ? new THREE.Vector3(side * 1.16, -0.66, 0.02) : new THREE.Vector3(side * 1.09, -0.16, 0.02);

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
  return 0.232 - (long ? 0.108 : 0.04) * s;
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
  /* Soft sleeve drape folds toward the elbow and cuff. */
  const folds = 1 + 0.026 * smoothstep((s - 0.28) / 0.72) * Math.sin(theta * 3 + s * 8 + side * 1.3);
  const radius = sleeveRadius(long, s) * folds;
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
      du.subVectors(pu, p).normalize();
      /* Use a one-sided difference at the top edge so normals stay valid there. */
      if (v >= 1 - eps) {
        point(u, v - eps, pv);
        dv.subVectors(p, pv).normalize();
      } else {
        point(u, v + eps, pv);
        dv.subVectors(pv, p).normalize();
      }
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
  const s = 0.968;
  const center = bezier(side, long, s);
  const tangent = sleeveTangent(side, long, s);
  const p = new THREE.Vector3();

  positions.push(center.x, center.y, center.z);
  normals.push(tangent.x, tangent.y, tangent.z);
  uvs.push(0.5, 0.5);

  for (let i = 0; i <= segments; i += 1) {
    sleevePoint(side, long, s, (i / segments) * TAU, p);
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
  buildGrid(torsoPoint, 128, 5, 0, 1, 0, 0.034, 0.0025);

function torsoOutward(u: number, v: number, offset: number) {
  const p = torsoPoint(u, v, new THREE.Vector3());
  const out = new THREE.Vector3(p.x, 0, p.z).normalize();
  return p.addScaledVector(out, offset);
}

export function buildTorsoRingSeam(v: number, offset = 0.003, radius = 0.0026) {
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

export function buildTorsoVerticalSeam(u: number, v0 = 0.03, v1 = 0.985, offset = 0.003, radius = 0.0022) {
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

export function buildYokeSeam(offset = 0.004, radius = 0.0028) {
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

export function buildSleeveSeamRing(side: number, long: boolean, s: number, radius = 0.0024) {
  const points: THREE.Vector3[] = [];
  const center = bezier(side, long, s);
  for (let i = 0; i < 48; i += 1) {
    const p = sleevePoint(side, long, s, (i / 48) * TAU, new THREE.Vector3());
    const out = p.clone().sub(center).normalize();
    points.push(p.addScaledVector(out, 0.003));
  }
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, true, 'centripetal'),
    96,
    radius,
    6,
    true,
  );
}

/* Curved print area that follows the garment surface closely enough that the
   patch never dips into the cloth between grid points. */
export function buildTorsoPatch(u0: number, u1: number, v0: number, v1: number) {
  const uSpan = Math.abs(u1 - u0);
  const vSpan = Math.abs(v1 - v0);
  return buildGrid(
    torsoPoint,
    Math.max(8, Math.ceil(uSpan * 128)),
    Math.max(6, Math.ceil(vSpan * 84)),
    u0,
    u1,
    v0,
    v1,
    0.0045,
  );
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

/* Turn a hex colour into an rgba() string so the pattern can fade. */
function withAlpha(color: string, alpha: number): string {
  const value = color.trim();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(value);
  const full = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  if (short) {
    const [r, g, b] = [short[1], short[2], short[3]].map((part) => parseInt(part + part, 16));
    return `rgba(${r},${g},${b},${alpha})`;
  }
  if (full) {
    const [r, g, b] = [full[1], full[2], full[3]].map((part) => parseInt(part, 16));
    return `rgba(${r},${g},${b},${alpha})`;
  }
  return value;
}

function hexPath(context: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  context.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i + Math.PI / 6;
    const px = cx + radius * Math.cos(angle);
    const py = cy + radius * Math.sin(angle);
    if (i === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
}

/* Draw one kit pattern into the 1024 px cloth texture.
   scale 1 = the default repeat. Larger scale = larger pattern elements. */
function paintPattern(
  context: CanvasRenderingContext2D,
  pattern: PatternId,
  color: string,
  intensity: number,
  scale = 1,
) {
  if (pattern === 'solid') return;
  const k = Math.max(0.5, Math.min(2, Number.isFinite(scale) ? scale : 1));
  const alpha = Math.max(0, Math.min(1, Number.isFinite(intensity) ? intensity : 0.55));
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.strokeStyle = color;

  if (pattern === 'fade') {
    const gradient = context.createLinearGradient(0, 0, 0, SIZE);
    gradient.addColorStop(0, withAlpha(color, 0));
    gradient.addColorStop(0.55, withAlpha(color, alpha * 0.45));
    gradient.addColorStop(1, withAlpha(color, alpha));
    context.globalAlpha = 1;
    context.fillStyle = gradient;
    context.fillRect(0, 0, SIZE, SIZE);
  } else if (pattern === 'classic-stripes') {
    const period = 102 * k;
    for (let x = -SIZE; x < SIZE * 2; x += period) context.fillRect(x, 0, period * 0.49, SIZE);
  } else if (pattern === 'pinstripes') {
    const period = 38 * k;
    for (let x = -SIZE; x < SIZE * 2; x += period) context.fillRect(x, 0, Math.max(2, 6 * k), SIZE);
  } else if (pattern === 'hoops') {
    const period = 138 * k;
    for (let y = -SIZE; y < SIZE * 2; y += period) context.fillRect(0, y, SIZE, period * 0.48);
  } else if (pattern === 'fade-stripes') {
    const period = 96 * k;
    const gradient = context.createLinearGradient(0, 0, 0, SIZE);
    gradient.addColorStop(0, withAlpha(color, 0));
    gradient.addColorStop(0.5, withAlpha(color, alpha * 0.3));
    gradient.addColorStop(1, withAlpha(color, alpha));
    context.fillStyle = gradient;
    context.globalAlpha = 1;
    for (let x = -SIZE; x < SIZE * 2; x += period) context.fillRect(x, 0, period * 0.46, SIZE);
  } else if (pattern === 'diagonal') {
    context.translate(SIZE / 2, SIZE / 2);
    context.rotate((-32 * Math.PI) / 180);
    const period = 132 * k;
    for (let x = -SIZE * 1.6; x < SIZE * 1.6; x += period) context.fillRect(x, -SIZE, period * 0.47, SIZE * 2);
  } else if (pattern === 'chevron') {
    const step = 132 * k;
    const amp = 66 * k;
    context.lineWidth = 28 * k;
    context.lineJoin = 'miter';
    for (let y = -160 * k; y < SIZE + 160 * k; y += step) {
      context.beginPath();
      for (let x = -80; x <= SIZE + 80; x += 25 * k) {
        const wave = Math.abs((((x + 150 * k) % (150 * k)) / (150 * k)) * 2 - 1);
        const py = y + wave * amp;
        if (x === -80) context.moveTo(x, py);
        else context.lineTo(x, py);
      }
      context.stroke();
    }
  } else if (pattern === 'geometric') {
    const cell = 84 * k;
    for (let x = 0; x < SIZE; x += cell) {
      for (let y = 0; y < SIZE; y += cell) {
        context.beginPath();
        context.moveTo(x, y + cell);
        context.lineTo(x + cell / 2, y);
        context.lineTo(x + cell, y + cell);
        context.closePath();
        context.fill();
      }
    }
  } else if (pattern === 'hexagon') {
    const radius = 64 * k;
    const stepX = radius * 1.5;
    const stepY = radius * Math.sqrt(3);
    context.lineWidth = Math.max(2, 7 * k);
    for (let col = -1; col * stepX < SIZE + radius; col += 1) {
      for (let row = -1; row * stepY < SIZE + radius; row += 1) {
        const cx = col * stepX;
        const cy = row * stepY + (Math.abs(col) % 2 === 1 ? stepY / 2 : 0);
        hexPath(context, cx, cy, radius);
        if ((col + row) % 2 === 0) context.fill();
        else context.stroke();
      }
    }
  } else if (pattern === 'honeycomb') {
    const radius = 18 * k;
    const stepX = radius * 1.5;
    const stepY = radius * Math.sqrt(3);
    context.globalAlpha = alpha * 0.85;
    for (let col = -1; col * stepX < SIZE + radius; col += 1) {
      for (let row = -1; row * stepY < SIZE + radius; row += 1) {
        const cx = col * stepX;
        const cy = row * stepY + (Math.abs(col) % 2 === 1 ? stepY / 2 : 0);
        hexPath(context, cx, cy, radius * 0.74);
        context.fill();
      }
    }
  } else if (pattern === 'lightning') {
    const cellW = 150 * k;
    const cellH = 260 * k;
    const bolt: [number, number][] = [
      [0.56, 0],
      [0.14, 0.56],
      [0.44, 0.56],
      [0.28, 1],
      [0.88, 0.42],
      [0.58, 0.42],
      [0.78, 0],
    ];
    for (let row = -1; row * cellH < SIZE + cellH; row += 1) {
      for (let col = -1; col * cellW < SIZE + cellW; col += 1) {
        const ox = col * cellW + (Math.abs(row) % 2 === 1 ? cellW / 2 : 0);
        const oy = row * cellH;
        context.beginPath();
        bolt.forEach(([bx, by], index) => {
          if (index === 0) context.moveTo(ox + bx * cellW, oy + by * cellH);
          else context.lineTo(ox + bx * cellW, oy + by * cellH);
        });
        context.closePath();
        context.fill();
      }
    }
  } else if (pattern === 'waves') {
    const period = 104 * k;
    const amp = 24 * k;
    context.lineWidth = 22 * k;
    context.lineCap = 'round';
    for (let y = -period; y < SIZE + period; y += period) {
      context.beginPath();
      for (let x = -20; x <= SIZE + 20; x += 16) {
        const py = y + Math.sin((x / (120 * k)) * Math.PI * 2) * amp;
        if (x === -20) context.moveTo(x, py);
        else context.lineTo(x, py);
      }
      context.stroke();
    }
  } else if (pattern === 'topographic') {
    context.lineWidth = Math.max(2, 6 * k);
    const centers: [number, number][] = [
      [0, 0],
      [SIZE, 0],
      [0, SIZE],
      [SIZE, SIZE],
      [SIZE / 2, SIZE / 2],
    ];
    for (const [cx, cy] of centers) {
      for (let radius = 46 * k; radius < 560 * k; radius += 40 * k) {
        context.beginPath();
        for (let i = 0; i <= 96; i += 1) {
          const angle = (i / 96) * TAU;
          const wobble = 1 + 0.12 * Math.sin(3 * angle + radius * 0.01) + 0.07 * Math.sin(5 * angle + 1.3);
          const rx = cx + radius * wobble * Math.cos(angle);
          const ry = cy + radius * wobble * Math.sin(angle);
          if (i === 0) context.moveTo(rx, ry);
          else context.lineTo(rx, ry);
        }
        context.closePath();
        context.stroke();
      }
    }
  } else if (pattern === 'block') {
    context.fillRect(0, 0, SIZE * 0.34, SIZE);
    context.beginPath();
    context.moveTo(SIZE * 0.56, 0);
    context.lineTo(SIZE, 0);
    context.lineTo(SIZE, SIZE * 0.38);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(SIZE, SIZE * 0.68);
    context.lineTo(SIZE * 0.66, SIZE);
    context.lineTo(SIZE, SIZE);
    context.closePath();
    context.fill();
    const slash = 52 * k;
    context.save();
    context.translate(SIZE * 0.42, SIZE * 0.5);
    context.rotate((-38 * Math.PI) / 180);
    context.fillRect(-SIZE, -slash / 2, SIZE * 2, slash);
    context.restore();
  } else if (pattern === 'micro') {
    const period = 26 * k;
    for (let row = 0; row * period < SIZE; row += 1) {
      for (let col = 0; col * period < SIZE; col += 1) {
        const x = col * period + (row % 2 === 0 ? 0 : period / 2);
        const y = row * period;
        context.beginPath();
        context.moveTo(x, y - 4 * k);
        context.lineTo(x + 4 * k, y);
        context.lineTo(x, y + 4 * k);
        context.lineTo(x - 4 * k, y);
        context.closePath();
        context.fill();
      }
    }
  } else if (pattern === 'angular') {
    const period = 104 * k;
    const height = 220 * k;
    for (let col = -1; col * period < SIZE + period; col += 1) {
      const x = col * period;
      const lean = col % 2 === 0 ? 1 : -1;
      for (let y = -height; y < SIZE + height; y += height * 1.6) {
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + period * 0.52, y);
        context.lineTo(x + period * 0.52 - lean * 42 * k, y + height);
        context.lineTo(x - lean * 42 * k, y + height);
        context.closePath();
        context.fill();
      }
    }
  } else if (pattern === 'tonal') {
    const period = 16 * k;
    context.lineWidth = Math.max(1.5, 3 * k);
    for (let x = -SIZE; x < SIZE * 2; x += period) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x + SIZE, SIZE);
      context.stroke();
    }
  } else if (pattern === 'halftone') {
    const period = 24 * k;
    for (let x = period / 2; x < SIZE + period; x += period) {
      for (let y = period / 2; y < SIZE + period; y += period) {
        context.beginPath();
        context.arc(x, y, 4.2 * k, 0, TAU);
        context.fill();
      }
    }
  } else if (pattern === 'textured') {
    /* Fine slub lines and speckles like a real knitted textile. */
    let seed = 20261;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    context.globalAlpha = alpha * 0.5;
    for (let i = 0; i < 2600; i += 1) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      const length = 3 + random() * 9;
      context.fillRect(x, y, length, Math.max(1, 1.4 * k));
    }
    context.globalAlpha = alpha * 0.35;
    context.lineWidth = Math.max(1, 1.6 * k);
    for (let y = 0; y < SIZE; y += 22 * k) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(SIZE, y + 6 * k);
      context.stroke();
    }
  }
  context.restore();
}

/* =====================================================================
   SOCKS
   The socks stand below the shorts legs: the jersey hem ends at y -1.06,
   the shorts hem at y -2.16 and the sock tops start just under it.
   ===================================================================== */

function kitTube(points: THREE.Vector3[], closed: boolean, radius: number, segments = 120) {
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, closed, 'centripetal'),
    segments,
    radius,
    6,
    closed,
  );
}

/* ---------------- Socks: calf, ankle, heel, foot, sole and toe ---------------- */

/*
  Adult football socks in the same human scale as the jersey and shorts.
  One model unit is about 34 cm on the kit, so an adult calf (38 cm around)
  has a radius near 0.18 units and a size 9 foot is about 0.76 units long.
*/
const SOCK = {
  x: 0.315,
  topY: -2.12,
  ankleY: -2.94,
  soleY: -3.14,
  heelZ: -0.27,
  toeZ: 0.49,
};

function sockLegRadius(v: number) {
  const top = 0.152;
  const calf = 0.182;
  const ankle = 0.118;
  if (v < 0.26) return top + (calf - top) * smoothstep(v / 0.26);
  return calf + (ankle - calf) * Math.pow(smoothstep((v - 0.26) / 0.74), 1.15);
}

function sockLegScaled(side: number, u: number, v: number, target: THREE.Vector3, scale: number) {
  const angle = u * TAU;
  const y = SOCK.topY + (SOCK.ankleY - SOCK.topY) * v;
  /* Ribbed upper cuff with real knit ribs, soft wrinkles above the heel, gentle knit waviness. */
  const cuff = smoothstep((0.21 - v) / 0.21);
  const ribs = 1 + 0.022 * cuff * Math.sin(angle * 52) + 0.018 * Math.exp(-v * 12);
  const wrinkle = smoothstep((v - 0.74) / 0.26);
  const folds =
    1 +
    wrinkle * (0.034 * Math.sin(v * 46 + Math.cos(angle * 2) * 1.7) + 0.02 * Math.sin(angle * 3 + v * 8)) +
    0.008 * Math.sin(angle * 5 + v * 18);
  const r = sockLegRadius(v) * ribs * folds * scale;
  target.set(side * SOCK.x + Math.cos(angle) * r, y, Math.sin(angle) * r * 1.08);
  return target;
}

export function sockLegPoint(side: number, u: number, v: number, target: THREE.Vector3) {
  return sockLegScaled(side, u, v, target, 1);
}

function footWidth(s: number) {
  if (s < 0.22) return 0.098 + (0.12 - 0.098) * smoothstep(s / 0.22);
  if (s < 0.7) return 0.12 + (0.144 - 0.12) * smoothstep((s - 0.22) / 0.48);
  return 0.144 + (0.084 - 0.144) * smoothstep((s - 0.7) / 0.3);
}

function footHeight(s: number) {
  if (s < 0.24) return 0.168 + (0.152 - 0.168) * smoothstep(s / 0.24);
  if (s < 0.62) return 0.152 + (0.12 - 0.152) * smoothstep((s - 0.24) / 0.38);
  return 0.12 + (0.084 - 0.12) * smoothstep((s - 0.62) / 0.38);
}

/* Foot loft from the back of the heel (s 0) to the toe tip (s 1). */
function sockFootScaled(side: number, u: number, s: number, target: THREE.Vector3, scale: number) {
  const angle = u * TAU;
  const z = SOCK.heelZ + (SOCK.toeZ - SOCK.heelZ) * s;
  const round = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * s - 1), 8)));
  const hBase = footHeight(s);
  const w = footWidth(s) * round * scale;
  const h = hBase * round * scale;
  const cy = SOCK.soleY + hBase;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  /* The underside is boxier than the top so the sock rests flat on the floor. */
  const yLocal = sinA < 0 ? -Math.pow(Math.abs(sinA), 0.55) * h : Math.pow(Math.abs(sinA), 0.85) * h;
  target.set(side * SOCK.x + sq(cosA, 0.82) * w, cy + yLocal, z);
  return target;
}

export const buildSockLeg = (side: number) =>
  buildGrid((u, v, target) => sockLegScaled(side, u, v, target, 1), 72, 44, 0, 1, 0, 1);

export const buildSockFoot = (side: number) =>
  buildGrid((u, v, target) => sockFootScaled(side, u, v, target, 1), 48, 40, 0, 1, 0, 1);

export const buildSockCuff = (side: number) =>
  buildGrid((u, v, target) => sockLegScaled(side, u, v * 0.2, target, 1.024), 72, 6, 0, 1, 0, 1);

export const buildSockStripe = (side: number, v0: number, v1: number) =>
  buildGrid(
    (u, v, target) => sockLegScaled(side, u, v0 + (v1 - v0) * v, target, 1.016),
    72,
    3,
    0,
    1,
    0,
    1,
  );

/* Reinforced heel and toe blocks in the stripe colour (part of the foot loft). */
export const buildSockFootBlock = (side: number, s0: number, s1: number) =>
  buildGrid(
    (u, v, target) => sockFootScaled(side, u, s0 + (s1 - s0) * v, target, 1.022),
    48,
    8,
    0,
    1,
    0,
    1,
  );

/* Padded reinforced sole under the foot, from the heel to the toe. */
export const buildSockSole = (side: number) =>
  buildGrid(
    (u, v, target) => {
      const angle = u * TAU;
      const s = v;
      const z = SOCK.heelZ + 0.025 + (SOCK.toeZ - 0.03 - (SOCK.heelZ + 0.025)) * s;
      const round = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * s - 1), 12)), 0.5);
      const w = (footWidth(Math.min(0.999, Math.max(0.001, s))) * 0.9 + 0.008) * round;
      const half = 0.032 * (1 - 0.2 * s);
      target.set(
        side * SOCK.x + Math.cos(angle) * w,
        SOCK.soleY - 0.004 + Math.sin(angle) * half,
        z,
      );
    },
    32,
    40,
    0,
    1,
    0,
    1,
  );

/* Front of the calf patch for the wordmark. */
export const buildSockPatch = (side: number) =>
  buildGrid((u, v, target) => sockLegScaled(side, u, v, target, 1.016), 14, 6, 0.38, 0.12, 0.44, 0.58);

/* Stitch ring around the leg (cuff join) and around the toe box. */
export function buildSockRingSeam(side: number, v: number, offset = 0.007, radius = 0.0035) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 72; i += 1) {
    const p = sockLegScaled(side, i / 72, v, new THREE.Vector3(), 1);
    const out = new THREE.Vector3(p.x - side * SOCK.x, 0, p.z).normalize();
    points.push(p.addScaledVector(out, offset));
  }
  return kitTube(points, true, radius, 120);
}

export function buildSockToeSeam(side: number, offset = 0.004) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 48; i += 1) {
    const u = i / 48;
    const p = sockFootScaled(side, u, 0.93, new THREE.Vector3(), 1.0);
    const out = new THREE.Vector3(p.x - side * SOCK.x, p.y - (SOCK.soleY + footHeight(0.93)), p.z - SOCK.toeZ);
    if (out.lengthSq() > 1e-6) out.normalize();
    points.push(p.addScaledVector(out, offset));
  }
  return kitTube(points, true, 0.003, 90);
}

export type SideBands = {
  color: string;
  centers: number[];
  halfWidth: number;
  /* Welt pockets painted on the cloth: [u0, v0, u1, v1] in garment UV. */
  pockets?: { color: string; welts: [number, number, number, number][] };
  /* Optional cloth-measure print map for tailored trousers. uMap(u, v) gives
     the texture x (0..1) for garment u at texture v. With it the print is
     mirrored about the centre front, so the pattern is symmetric across the
     front, and the bands and welts follow the map. */
  uMap?: (u: number, v: number) => number;
  /* Optional construction paint (stitching, seam shade, contact shading),
     called after the bands. light is true on light cloth. */
  paint?: (context: CanvasRenderingContext2D, size: number, light: boolean) => void;
};

export function createBodyTexture(
  config: KitConfig,
  hem = true,
  sideBands = false,
  side?: SideBands,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is not available.');
  const rgb = new THREE.Color(config.body);
  const light = 0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b > 0.35;
  const patternScale = config.patternScale ?? 1;

  context.fillStyle = config.body;
  context.fillRect(0, 0, SIZE, SIZE);

  if (side?.uMap && config.pattern !== 'solid') {
    /* Mirrored print for cloth mapped by real cloth length: one pattern cell
       is centred on the centre front axis, so the shapes mirror exactly across
       the front. For the triangle pattern the cell is also fitted to divide
       the texture evenly in both directions, so the print never cuts at the
       front or at the hem. */
    const k = Math.max(0.5, Math.min(2, Number.isFinite(patternScale) ? patternScale : 1));
    let scale = k;
    let shift = 0;
    if (config.pattern === 'geometric') {
      const cells = Math.max(1, Math.round(SIZE / 2 / (84 * k)));
      scale = SIZE / 2 / cells / 84;
      shift = 42 * scale;
    }
    const source = document.createElement('canvas');
    source.width = SIZE;
    source.height = SIZE;
    const sctx = source.getContext('2d');
    if (sctx) {
      sctx.fillStyle = config.body;
      sctx.fillRect(0, 0, SIZE, SIZE);
      paintPattern(sctx, config.pattern, config.secondary, config.patternIntensity, scale);
      const mirror = document.createElement('canvas');
      mirror.width = SIZE;
      mirror.height = SIZE;
      const mctx = mirror.getContext('2d');
      if (mctx) {
        mctx.translate(SIZE, 0);
        mctx.scale(-1, 1);
        mctx.drawImage(source, 0, 0);
      }
      const half = SIZE / 2;
      context.drawImage(source, shift, 0, half, SIZE, 0, 0, half, SIZE);
      context.drawImage(mirror, half - shift, 0, half, SIZE, half, 0, half, SIZE);
    }
  } else {
    paintPattern(context, config.pattern, config.secondary, config.patternIntensity, patternScale);
  }

  /* Side panels are part of the same cloth surface, painted into the texture
     instead of floating above it as a second mesh. This removes every overlap
     edge and prevents the raised, cracked strip look at the sides. */
  if (side || sideBands) {
    const bands: [number, number][] = side
      ? side.centers.map((center) => [center - side.halfWidth, center + side.halfWidth] as [number, number])
      : [
          [0, 0.035],
          [0.465, 0.535],
          [0.965, 1],
        ];
    if (side?.uMap) {
      /* Cloth-measure bands: every row follows the map, so the stripe stays on
         the side seam and keeps its width from hip to cuff. */
      const uMap = side.uMap;
      const half = side.halfWidth * SIZE;
      for (let pass = 0; pass < 2; pass += 1) {
        for (const center of side.centers) {
          context.fillStyle = side.color;
          for (let py = 0; py < SIZE; py += 1) {
            const v = 1 - (py + 0.5) / SIZE;
            const x = uMap(center, v) * SIZE;
            context.fillRect(x - half, py, half * 2, 1);
          }
          if (pass === 1) {
            for (let py = 0; py < SIZE; py += 1) {
              const v = 1 - (py + 0.5) / SIZE;
              const x = Math.round(uMap(center, v) * SIZE);
              const a = x - Math.round(half);
              const b = x + Math.round(half);
              context.fillStyle = 'rgba(0,0,0,0.2)';
              context.fillRect(a - 1, py, 2, 1);
              context.fillRect(b - 1, py, 2, 1);
              context.fillStyle = 'rgba(255,255,255,0.12)';
              context.fillRect(a + 1, py, 1, 1);
              context.fillRect(b - 2, py, 1, 1);
            }
          }
        }
      }
    } else {
      context.fillStyle = side ? side.color : config.sidePanel;
      for (const [a, b] of bands) {
        const x0 = Math.round(a * SIZE);
        const x1 = Math.round(b * SIZE);
        context.fillRect(x0, 0, x1 - x0, SIZE);
      }
      for (const [a, b] of bands) {
        const x0 = Math.round(a * SIZE);
        const x1 = Math.round(b * SIZE);
        context.fillStyle = 'rgba(0,0,0,0.2)';
        context.fillRect(x0 - 1, 0, 2, SIZE);
        context.fillRect(x1 - 1, 0, 2, SIZE);
        context.fillStyle = 'rgba(255,255,255,0.12)';
        context.fillRect(x0 + 1, 0, 1, SIZE);
        context.fillRect(x1 - 2, 0, 1, SIZE);
      }
    }
  }

  /* Welt pockets are part of the cloth too: a thin raised-look band with a
     darker stitch line, painted so no floating panel can peel off the cloth. */
  if (side?.pockets) {
    const mapU = (u: number, v: number) => (side.uMap ? side.uMap(u, v) : u);
    for (const [u0, v0, u1, v1] of side.pockets.welts) {
      const x0 = mapU(u0, v0) * SIZE;
      const y0 = (1 - v0) * SIZE;
      const x1 = mapU(u1, v1) * SIZE;
      const y1 = (1 - v1) * SIZE;
      context.strokeStyle = 'rgba(0,0,0,0.22)';
      context.lineWidth = SIZE * 0.016;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(x0, y0);
      context.lineTo(x1, y1);
      context.stroke();
      context.strokeStyle = side.pockets.color;
      context.lineWidth = SIZE * 0.011;
      context.beginPath();
      context.moveTo(x0, y0);
      context.lineTo(x1, y1);
      context.stroke();
    }
  }

  /* Soft tonal shading so the flat textile does not read as plastic. */
  const edge = side?.uMap ? 0.1 : 0.16;
  const shade = context.createLinearGradient(0, 0, SIZE, 0);
  shade.addColorStop(0, `rgba(0,0,0,${edge})`);
  shade.addColorStop(0.2, 'rgba(0,0,0,0)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0.04)');
  shade.addColorStop(0.8, 'rgba(0,0,0,0)');
  shade.addColorStop(1, `rgba(0,0,0,${edge})`);
  context.fillStyle = shade;
  context.fillRect(0, 0, SIZE, SIZE);

  /* Hem stitching is part of the cloth: a soft fold shadow and two dashed
     topstitch lines. This replaces raised rings that looked like loose wires. */
  if (hem) {
    context.fillStyle = 'rgba(0,0,0,0.2)';
    context.fillRect(0, SIZE - 8, SIZE, 2);
    context.strokeStyle = light ? 'rgba(0,0,0,0.26)' : 'rgba(255,255,255,0.2)';
    context.lineWidth = 2;
    context.setLineDash([11, 7]);
    for (const y of [SIZE - 17, SIZE - 31]) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(SIZE, y);
      context.stroke();
    }
    context.setLineDash([]);
  }

  side?.paint?.(context, SIZE, light);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/* Fine twin-needle topstitch for elastic bands (waistband, ankle cuffs).
   A near-white base with subtle grey grooves and brighter dashes, used as a
   colour map so the band colour shows through. The dash period divides both
   half and full texture width, so it closes cleanly around every band. */
export function createBandStitchTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is not available.');
  context.fillStyle = '#f4f4f4';
  context.fillRect(0, 0, 1024, 64);
  for (const y of [10, 54]) {
    context.fillStyle = 'rgba(0,0,0,0.12)';
    context.fillRect(0, y - 1, 1024, 2);
  }
  context.strokeStyle = '#ffffff';
  context.lineWidth = 2;
  context.setLineDash([16, 16]);
  for (const y of [14, 50]) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(1024, y);
    context.stroke();
  }
  context.setLineDash([]);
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

/* Ribbed knit for cuffs, waistbands and sock uppers. */
export function createRibTexture(repeatX = 60, repeatY = 1): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is not available.');
  context.fillStyle = '#808080';
  context.fillRect(0, 0, 256, 64);
  for (let x = 0; x < 256; x += 8) {
    const gradient = context.createLinearGradient(x, 0, x + 8, 0);
    gradient.addColorStop(0, 'rgba(0,0,0,0.55)');
    gradient.addColorStop(0.45, 'rgba(255,255,255,0.5)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.55)');
    context.fillStyle = gradient;
    context.fillRect(x, 0, 8, 64);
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
