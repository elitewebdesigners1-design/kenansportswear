/*
  Builds the real garment asset files for the kit studio.

  Run from the project root:  node scripts/export-garments.mjs

  Output:
    public/assets/models/jersey.glb
    public/assets/models/shorts.glb
    public/assets/models/socks.glb
    public/assets/models/tracksuit.glb
    public/assets/textures/fabric-weave.png
    public/assets/textures/rib-knit.png

  The GLB files hold the garment geometry built from src/lib/garment.ts and
  src/lib/tracksuit.ts. Colours, patterns, names and numbers are applied live
  in the studio.
*/
import { build } from 'esbuild';
import { deflateSync } from 'node:zlib';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bundlePath = path.join(root, 'scripts', '.garment-bundle.mjs');

/* Three's GLB exporter uses FileReader; Node has no FileReader global. */
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buffer) => {
        this.result = buffer;
        if (this.onloadend) this.onloadend();
      });
    }
  };
}

async function loadGarmentModule() {
  await build({
    entryPoints: [path.join(root, 'src/lib/models.ts')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: bundlePath,
    alias: { '@': path.join(root, 'src') },
  });
  try {
    return await import(pathToFileURL(bundlePath).href);
  } finally {
    await rm(bundlePath, { force: true });
  }
}

const g = await loadGarmentModule();
const THREE = await import('three');
const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');

const material = new THREE.MeshStandardMaterial();
const add = (group, name, geometry) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  group.add(mesh);
};

/* ---------------- Jersey ---------------- */
const jersey = new THREE.Group();
jersey.name = 'jersey';
add(jersey, 'jersey_torso', g.buildTorso());
add(jersey, 'jersey_yoke', g.buildYoke());
for (const [suffix, long] of [
  ['short', false],
  ['long', true],
]) {
  for (const [sideSuffix, side] of [
    ['left', -1],
    ['right', 1],
  ]) {
    add(jersey, `jersey_sleeve_${suffix}_${sideSuffix}`, g.buildSleeve(side, long));
    add(jersey, `jersey_cuff_${suffix}_${sideSuffix}`, g.buildCuff(side, long));
    add(jersey, `jersey_cap_${suffix}_${sideSuffix}`, g.buildSleeveCap(side, long));
    add(jersey, `jersey_armhole_${suffix}_${sideSuffix}`, g.buildSleeveSeamRing(side, long, 0.18, 0.0024));
    add(jersey, `jersey_cuff_seam_${suffix}_${sideSuffix}`, g.buildSleeveSeamRing(side, long, 0.895, 0.002));
  }
}
add(jersey, 'jersey_collar', new THREE.TubeGeometry(g.collarCurve(), 120, 0.021, 12, true));
add(jersey, 'jersey_hem_band', g.buildHemBand());
add(jersey, 'jersey_yoke_seam', g.buildYokeSeam());

/* ---------------- Shorts ---------------- */
const shorts = new THREE.Group();
shorts.name = 'shorts';
add(shorts, 'shorts_hip', g.buildShortsHip());
add(shorts, 'shorts_waistband', g.buildShortsWaistband());
for (const [sideSuffix, side] of [
  ['left', -1],
  ['right', 1],
]) {
  add(shorts, `shorts_leg_${sideSuffix}`, g.buildShortsLeg(side));
  add(shorts, `shorts_trim_${sideSuffix}`, g.buildShortsLegTrim(side));
  add(shorts, `shorts_leg_stripe_${sideSuffix}`, g.buildShortsLegStripe(side));
  add(shorts, `shorts_inseam_${sideSuffix}`, g.buildShortsLegSeam(side, 0.5, 0.05, 0.93, 0.009, 0.0038));
  add(shorts, `shorts_outseam_${sideSuffix}`, g.buildShortsLegSeam(side, 0, 0.05, 0.93, 0.009, 0.0038));
  add(shorts, `shorts_hem_stitch_${sideSuffix}`, g.buildShortsLegRing(side, 0.936, 0.012, 0.004));
  add(shorts, `shorts_hem_stitch_low_${sideSuffix}`, g.buildShortsLegRing(side, 0.982, 0.013, 0.0034));
}
add(shorts, 'shorts_hip_stripe_a', g.buildShortsHipStripe(0));
add(shorts, 'shorts_hip_stripe_b', g.buildShortsHipStripe(0.5));
add(shorts, 'shorts_waist_stitch', g.buildShortsRingSeam(g.shortsHipPoint, 0.016, 0.012, 0.004));
add(shorts, 'shorts_waist_seam', g.buildShortsRingSeam(g.shortsWaistPoint, 0.86, 0.009, 0.0034));
add(shorts, 'shorts_number_patch', g.buildShortsNumberPatch(1));

/* ---------------- Tracksuit: jacket + full-length trousers ---------------- */
const tracksuit = new THREE.Group();
tracksuit.name = 'tracksuit';
add(tracksuit, 'jacket_torso', g.buildJacketTorso());
add(tracksuit, 'jacket_yoke', g.buildJacketYoke());
add(tracksuit, 'jacket_collar', g.buildJacketCollar());
add(tracksuit, 'jacket_zip', g.buildJacketZip());
add(tracksuit, 'jacket_zip_pull', g.buildJacketZipPull());
add(tracksuit, 'jacket_pocket_left', g.buildJacketPocket(-1));
add(tracksuit, 'jacket_pocket_right', g.buildJacketPocket(1));
add(tracksuit, 'jacket_hem_band', g.buildJacketHemBand());
add(tracksuit, 'jacket_hem_stitch_low', g.buildJacketRingSeam(0.057, 0.003, 0.0024));
add(tracksuit, 'jacket_hem_stitch_upper', g.buildJacketRingSeam(0.077, 0.003, 0.002));
add(tracksuit, 'jacket_yoke_seam', g.buildJacketYokeSeam());
for (const [sideSuffix, side] of [
  ['left', -1],
  ['right', 1],
]) {
  add(tracksuit, `jacket_sleeve_${sideSuffix}`, g.buildJacketSleeve(side, true));
  add(tracksuit, `jacket_cuff_${sideSuffix}`, g.buildJacketCuff(side, true));
  add(tracksuit, `jacket_cap_${sideSuffix}`, g.buildJacketSleeveCap(side, true));
  add(tracksuit, `jacket_armhole_${sideSuffix}`, g.buildJacketArmholeSeam(side));
  add(tracksuit, `jacket_cuff_seam_${sideSuffix}`, g.buildJacketCuffSeam(side));
}
add(tracksuit, 'pants_hip', g.buildPantsHip());
add(tracksuit, 'pants_waistband', g.buildPantsWaistband());
add(tracksuit, 'pants_hip_stripe_a', g.buildPantsHipStripe(0));
add(tracksuit, 'pants_hip_stripe_b', g.buildPantsHipStripe(0.5));
add(tracksuit, 'pants_waist_stitch', g.buildPantsWaistStitch());
add(tracksuit, 'pants_waist_seam', g.buildPantsWaistSeam());
add(tracksuit, 'pants_drawstring_left', g.buildPantsDrawstring(-1));
add(tracksuit, 'pants_drawstring_right', g.buildPantsDrawstring(1));
add(tracksuit, 'pants_pocket_left', g.buildPantsPocket(-1));
add(tracksuit, 'pants_pocket_right', g.buildPantsPocket(1));
for (const [sideSuffix, side] of [
  ['left', -1],
  ['right', 1],
]) {
  add(tracksuit, `pants_leg_${sideSuffix}`, g.buildPantsLeg(side));
  add(tracksuit, `pants_cuff_${sideSuffix}`, g.buildPantsCuff(side));
  add(tracksuit, `pants_stripe_${sideSuffix}`, g.buildPantsSideStripe(side));
  add(tracksuit, `pants_leg_seam_in_${sideSuffix}`, g.buildPantsLegSeam(side, 0.5, 0.04, 0.93, -0.008, 0.0038));
  add(tracksuit, `pants_leg_seam_out_${sideSuffix}`, g.buildPantsLegSeam(side, 0, 0.04, 0.93, -0.008, 0.0038));
  add(tracksuit, `pants_knee_seam_${sideSuffix}`, g.buildPantsLegRing(side, 0.5, -0.009, 0.0036));
  add(tracksuit, `pants_hem_stitch_${sideSuffix}`, g.buildPantsLegRing(side, 0.932, -0.011, 0.004));
}
add(tracksuit, 'pants_number_patch', g.buildPantsNumberPatch(1));

/* ---------------- Socks ---------------- */
const socks = new THREE.Group();
socks.name = 'socks';
for (const [sideSuffix, side] of [
  ['left', -1],
  ['right', 1],
]) {
  add(socks, `socks_leg_${sideSuffix}`, g.buildSockLeg(side));
  add(socks, `socks_foot_${sideSuffix}`, g.buildSockFoot(side));
  add(socks, `socks_cuff_${sideSuffix}`, g.buildSockCuff(side));
  add(socks, `socks_heel_${sideSuffix}`, g.buildSockFootBlock(side, 0, 0.24));
  add(socks, `socks_toe_${sideSuffix}`, g.buildSockFootBlock(side, 0.8, 1));
  add(socks, `socks_sole_${sideSuffix}`, g.buildSockSole(side));
  add(socks, `socks_patch_${sideSuffix}`, g.buildSockPatch(side));
  add(socks, `socks_cuff_seam_${sideSuffix}`, g.buildSockRingSeam(side, 0.2, 0.007, 0.0032));
  add(socks, `socks_toe_seam_${sideSuffix}`, g.buildSockToeSeam(side));
}
const stripeDesigns = {
  rings: [
    [0.255, 0.31],
    [0.355, 0.41],
  ],
  band: [[0.28, 0.4]],
  hoops: [
    [0.27, 0.294],
    [0.33, 0.354],
    [0.39, 0.414],
    [0.45, 0.474],
    [0.51, 0.534],
  ],
};
for (const [pattern, bands] of Object.entries(stripeDesigns)) {
  bands.forEach(([v0, v1], index) => {
    for (const [sideSuffix, side] of [
      ['left', -1],
      ['right', 1],
    ]) {
      add(socks, `socks_stripe_${pattern}_${index}_${sideSuffix}`, g.buildSockStripe(side, v0, v1));
    }
  });
}

/* ---------------- Export GLB ---------------- */
const exporter = new GLTFExporter();
const modelDir = path.join(root, 'public/assets/models');
await mkdir(modelDir, { recursive: true });

for (const [filename, group] of [
  ['jersey.glb', jersey],
  ['shorts.glb', shorts],
  ['socks.glb', socks],
  ['tracksuit.glb', tracksuit],
]) {
  const glb = await exporter.parseAsync(group, { binary: true, onlyVisible: false });
  const buffer = Buffer.from(glb);
  await writeFile(path.join(modelDir, filename), buffer);
  const count = group.children.length;
  console.log(`${filename}: ${count} meshes, ${(buffer.length / 1024).toFixed(1)} kB`);
}

/* ---------------- Fabric texture files ---------------- */
function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function grayPng(width, height, pixels) {
  const raw = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width + 1)] = 0;
    pixels.copy(raw, y * (width + 1) + 1, y * width, (y + 1) * width);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 0; // greyscale
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* Woven knit weave, used as a bump map on the jersey and shorts. */
const weaveWidth = 256;
const weaveHeight = 256;
const weave = Buffer.alloc(weaveWidth * weaveHeight);
for (let y = 0; y < weaveHeight; y += 1) {
  for (let x = 0; x < weaveWidth; x += 1) {
    let value = 128;
    if (y % 3 === 0) value += y % 6 === 0 ? 56 : -46;
    if (x % 4 === 0) value -= 16;
    weave[y * weaveWidth + x] = Math.max(0, Math.min(255, value));
  }
}

/* Ribbed knit, used on the shorts waistband, hem trim and sock cuffs. */
const ribWidth = 256;
const ribHeight = 64;
const rib = Buffer.alloc(ribWidth * ribHeight);
for (let x = 0; x < ribWidth; x += 1) {
  const phase = (x % 8) / 8;
  const crest = phase < 0.45 ? phase / 0.45 : (1 - phase) / 0.55;
  const value = Math.round(58 + 140 * crest);
  for (let y = 0; y < ribHeight; y += 1) rib[y * ribWidth + x] = value;
}

/* RGB PNG writer for normal and roughness maps. */
function rgbPng(width, height, pixels) {
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // RGB
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const clampByte = (value) => Math.max(0, Math.min(255, Math.round(value)));

/* Tileable performance-knit height field. Periods divide the map size, so the
   knit repeats without a visible seam in either direction. */
function knitHeight(x, y) {
  const a = (2 * Math.PI * y) / 8;
  const b = (2 * Math.PI * x) / 8;
  const c = (2 * Math.PI * y) / 16;
  const d = (2 * Math.PI * x) / 16;
  return 0.5 + 0.22 * Math.sin(a) + 0.34 * Math.sin(b + 1.4 * Math.cos(c)) + 0.12 * Math.sin(d - c);
}

function ribMapHeight(x, y) {
  return 0.5 + 0.42 * Math.sin((2 * Math.PI * x) / 8) + 0.05 * Math.sin((2 * Math.PI * y) / 16);
}

/* Convert a height field into a tangent-space normal map (OpenGL +Y up). */
function normalMap(width, height, heightFn, strength) {
  const pixels = Buffer.alloc(width * height * 3);
  const wrap = (value, size) => ((value % size) + size) % size;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const hL = heightFn(wrap(x - 1, width), y);
      const hR = heightFn(wrap(x + 1, width), y);
      const hD = heightFn(x, wrap(y - 1, height));
      const hU = heightFn(x, wrap(y + 1, height));
      let nx = (hL - hR) * strength;
      let ny = (hD - hU) * strength;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      const i = (y * width + x) * 3;
      pixels[i] = clampByte((nx * 0.5 + 0.5) * 255);
      pixels[i + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      pixels[i + 2] = clampByte((nz * 0.5 + 0.5) * 255);
    }
  }
  return pixels;
}

/* Subtle roughness variation across the knit, 0.78 to 0.88. */
function roughnessMap(width, height, heightFn) {
  const pixels = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const h = heightFn(x, y);
      const grain = Math.sin(x * 12.9898 + y * 78.233) * 0.012;
      const value = clampByte((0.83 - (h - 0.5) * 0.1 + grain) * 255);
      const i = (y * width + x) * 3;
      pixels[i] = value;
      pixels[i + 1] = value;
      pixels[i + 2] = value;
    }
  }
  return pixels;
}

const knitW = 512;
const knitH = 512;
const ribMapW = 256;
const ribMapH = 64;
const knitNormal = normalMap(knitW, knitH, knitHeight, 2.6);
const knitRough = roughnessMap(knitW, knitH, knitHeight);
const ribNormal = normalMap(ribMapW, ribMapH, ribMapHeight, 3.4);

const textureDir = path.join(root, 'public/assets/textures');
await mkdir(textureDir, { recursive: true });
await writeFile(path.join(textureDir, 'fabric-weave.png'), grayPng(weaveWidth, weaveHeight, weave));
await writeFile(path.join(textureDir, 'rib-knit.png'), grayPng(ribWidth, ribHeight, rib));
await writeFile(path.join(textureDir, 'knit-normal.png'), rgbPng(knitW, knitH, knitNormal));
await writeFile(path.join(textureDir, 'knit-rough.png'), rgbPng(knitW, knitH, knitRough));
await writeFile(path.join(textureDir, 'rib-normal.png'), rgbPng(ribMapW, ribMapH, ribNormal));
console.log('textures: fabric-weave.png, rib-knit.png, knit-normal.png, knit-rough.png, rib-normal.png');
