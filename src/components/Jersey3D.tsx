import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  buildCuff,
  buildHemBand,
  buildShortsHip,
  buildShortsHipStripe,
  buildShortsLeg,
  buildShortsLegRing,
  buildShortsLegSeam,
  buildShortsLegStripe,
  buildShortsLegTrim,
  buildShortsNumberPatch,
  buildShortsRingSeam,
  buildShortsWaistband,
  buildSockCuff,
  buildSockFoot,
  buildSockFootBlock,
  buildSockLeg,
  buildSockPatch,
  buildSockRingSeam,
  buildSockSole,
  buildSockStripe,
  buildSockToeSeam,
  buildSidePanel,
  buildSleeveSeamRing,
  buildTorsoRingSeam,
  buildTorsoVerticalSeam,
  buildYokeSeam,
  buildSleeve,
  buildSleeveCap,
  buildSleevePatch,
  buildTorso,
  buildTorsoPatch,
  buildYoke,
  collarCurve,
  createBodyTexture,
  createLabelTexture,
  createRibTexture,
  createWeaveTexture,
  shortsHipPoint,
  shortsWaistPoint,
} from '@/lib/garment';
import {
  buildJacketArmholeSeam,
  buildJacketCollar,
  buildJacketCuff,
  buildJacketCuffSeam,
  buildJacketHemBand,
  buildJacketPocket,
  buildJacketRingSeam,
  buildJacketSidePanel,
  buildJacketSideSeam,
  buildJacketSleeve,
  buildJacketSleeveCap,
  buildJacketTorso,
  buildJacketYoke,
  buildJacketYokeSeam,
  buildJacketZip,
  buildJacketZipPull,
  buildPantsCuff,
  buildPantsDrawstring,
  buildPantsHip,
  buildPantsHipStripe,
  buildPantsLeg,
  buildPantsLegRing,
  buildPantsLegSeam,
  buildPantsNumberPatch,
  buildPantsPocket,
  buildPantsSideStripe,
  buildPantsWaistband,
  buildPantsWaistSeam,
  buildPantsWaistStitch,
} from '@/lib/tracksuit';
import { FABRIC } from '@/lib/fabricMaterials';
import { getFont, getKitStyle, type KitConfig, type KitViewMode, type ZoneKey } from '@/lib/studio';
import { loadGarmentAssets, type GarmentAssets } from '@/lib/garmentAssets';
import { JerseyMockup } from '@/components/JerseyMockup';

/*
  Real 3D football jersey for the kit studio.
  The garment is a closed lofted body with a shoulder yoke, modelled sleeves,
  a collar tube and curved print patches. Colours, patterns, logo, name and
  number are applied to the actual garment surfaces.
*/

const HOME = new THREE.Vector3(1.12, 0.5, 3.9);
const HOME_SIDE = new THREE.Vector3(3.85, 0.5, 1.15);
const HOME_BACK = new THREE.Vector3(-1.12, 0.5, -3.9);

/* Camera homes for each kit view. Every garment shares one human scale.
   The sock camera moves in close; the tracksuit camera pulls back to frame
   the full jacket and trousers. */
const CAMERA: Record<KitViewMode, { front: THREE.Vector3; side: THREE.Vector3; back: THREE.Vector3; targetY: number; maxDistance: number }> = {
  jersey: { front: HOME, side: HOME_SIDE, back: HOME_BACK, targetY: 0, maxDistance: 6.4 },
  complete: {
    front: new THREE.Vector3(3.1, -0.9, 8.2),
    side: new THREE.Vector3(8.6, -0.9, 1.7),
    back: new THREE.Vector3(-3.1, -0.9, -8.2),
    targetY: -1.04,
    maxDistance: 14,
  },
  shorts: {
    front: new THREE.Vector3(1.45, -1.2, 4.1),
    side: new THREE.Vector3(4.2, -1.2, 1.35),
    back: new THREE.Vector3(-1.45, -1.2, -4.1),
    targetY: -1.6,
    maxDistance: 9,
  },
  socks: {
    front: new THREE.Vector3(0.75, -2.45, 2.55),
    side: new THREE.Vector3(2.85, -2.5, 0.55),
    back: new THREE.Vector3(-0.75, -2.45, -2.55),
    targetY: -2.63,
    maxDistance: 5.5,
  },
  tracksuit: {
    front: new THREE.Vector3(3.3, -0.55, 9.2),
    side: new THREE.Vector3(9.4, -0.55, 1.9),
    back: new THREE.Vector3(-3.3, -0.55, -9.2),
    targetY: -0.92,
    maxDistance: 16,
  },
  jacket: {
    front: new THREE.Vector3(1.3, 0.5, 4.45),
    side: new THREE.Vector3(4.35, 0.5, 1.35),
    back: new THREE.Vector3(-1.3, 0.5, -4.45),
    targetY: -0.02,
    maxDistance: 8,
  },
  trousers: {
    front: new THREE.Vector3(1.6, -2.05, 4.75),
    side: new THREE.Vector3(4.85, -2.05, 1.5),
    back: new THREE.Vector3(-1.6, -2.05, -4.75),
    targetY: -2.1,
    maxDistance: 9,
  },
};

/* Material presets from the shared textile system: matte cloth, never plastic. */
const cloth = FABRIC.shorts;
const jerseyCloth = FABRIC.jersey;

type AssetSet = GarmentAssets | null;

/* Map the real fabric texture file on each garment. Falls back to a canvas weave if the file is missing. */
function useBumpTexture(
  source: THREE.Texture | undefined,
  repeatX: number,
  repeatY: number,
  fallback: () => THREE.CanvasTexture,
) {
  const texture = useMemo(() => {
    if (!source) return fallback();
    const clone = source.clone();
    clone.wrapS = THREE.RepeatWrapping;
    clone.wrapT = THREE.RepeatWrapping;
    clone.repeat.set(repeatX, repeatY);
    clone.needsUpdate = true;
    return clone;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, repeatX, repeatY]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = texture;
    return () => {
      scene.environment = null;
      texture.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function seamThread(hex: string) {
  const color = new THREE.Color(hex);
  const luminance = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
  if (luminance < 0.2) color.lerp(new THREE.Color('#ffffff'), 0.16);
  else color.multiplyScalar(0.66);
  return color;
}
const FRONT_U = 0.25;
const BACK_U = 0.75;
const CIRCUMFERENCE = 3.5;
const GARMENT_HEIGHT = 1.92;

/* v span that keeps the printed image in proportion on the curved surface. */
function vSpanFor(uSpan: number, aspect: number) {
  return (uSpan * CIRCUMFERENCE) / Math.max(0.15, aspect) / GARMENT_HEIGHT;
}

export type StudioView = 'front' | 'quarter' | 'side' | 'back';

type Props = {
  config: KitConfig;
  view: StudioView;
  zoom: number;
  focus?: KitViewMode;
  activeZone?: ZoneKey | null;
  onZoneSelect?: (zone: ZoneKey) => void;
  resetToken?: number;
};

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

function CameraRig({
  view,
  zoom,
  focus,
  resetToken,
}: {
  view: StudioView;
  zoom: number;
  focus: KitViewMode;
  resetToken: number;
}) {
  const { camera } = useThree();
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const motion = useRef({
    azimuth: Math.atan2(HOME.x, HOME.z),
    radius: Math.hypot(HOME.x, HOME.z),
    height: HOME.y,
    targetAzimuth: Math.atan2(HOME.x, HOME.z),
    targetRadius: Math.hypot(HOME.x, HOME.z),
    targetHeight: HOME.y,
    targetY: 0,
    goalY: 0,
    easing: 0,
  });

  useEffect(() => {
    const rig = CAMERA[focus];
    const home = view === 'back' ? rig.back : view === 'side' ? rig.side : rig.front;
    const state = motion.current;
    const distanceScale = 1 / zoom;
    state.azimuth = Math.atan2(camera.position.x, camera.position.z);
    state.radius = Math.hypot(camera.position.x, camera.position.z);
    state.height = camera.position.y;
    state.targetAzimuth = Math.atan2(home.x, home.z) + (view === 'quarter' ? -0.62 : 0);
    state.targetRadius = Math.hypot(home.x, home.z) * distanceScale;
    state.targetHeight = rig.targetY + (home.y - rig.targetY) * distanceScale;
    state.goalY = rig.targetY;
    /* Turn the short way round, never through the garment. */
    let delta = state.targetAzimuth - state.azimuth;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    state.targetAzimuth = state.azimuth + delta;
    state.easing = 1;
  }, [view, zoom, focus, resetToken, camera]);

  useFrame((_, delta) => {
    const state = motion.current;
    if (state.easing <= 0) return;
    state.easing = Math.max(0, state.easing - delta);
    const k = 1 - Math.exp(-7 * delta);
    state.azimuth += (state.targetAzimuth - state.azimuth) * k;
    state.radius += (state.targetRadius - state.radius) * k;
    state.height += (state.targetHeight - state.height) * k;
    state.targetY += (state.goalY - state.targetY) * k;
    camera.position.set(
      Math.sin(state.azimuth) * state.radius,
      state.height,
      Math.cos(state.azimuth) * state.radius,
    );
    camera.lookAt(0, state.targetY, 0);
    const orbit = controls.current;
    if (orbit) {
      orbit.target.set(0, state.targetY, 0);
      orbit.update();
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={[0, CAMERA[focus].targetY, 0]}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.9}
      zoomSpeed={0.8}
      minDistance={1.6}
      maxDistance={CAMERA[focus].maxDistance}
      minPolarAngle={0.55}
      maxPolarAngle={2.45}
    />
  );
}

function Print({
  texture,
  geometry,
  opacity = 1,
}: {
  texture: THREE.Texture | null;
  geometry: THREE.BufferGeometry;
  opacity?: number;
}) {
  if (!texture) return null;
  return (
    <mesh geometry={geometry} renderOrder={2}>
      <meshStandardMaterial
        map={texture}
        transparent
        opacity={opacity}
        depthWrite={false}
        roughness={0.62}
        metalness={0.02}
        polygonOffset
        polygonOffsetFactor={-2}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function Jersey({
  config,
  activeZone,
  onZoneSelect,
  assets,
}: Omit<Props, 'view' | 'zoom' | 'resetToken'> & { assets: AssetSet }) {
  const long = getKitStyle(config.kitStyleId).sleeve === 'long';
  const font = getFont(config.font);
  const geo = assets?.geometries;
  const sleeveKey = long ? 'long' : 'short';

  const torsoGeometry = useMemo(() => geo?.jersey_torso ?? buildTorso(), [geo]);
  const yokeGeometry = useMemo(() => geo?.jersey_yoke ?? buildYoke(), [geo]);
  const sideLeftGeometry = useMemo(() => geo?.jersey_side_left ?? buildSidePanel(0, 0.035), [geo]);
  const sideRightGeometry = useMemo(() => geo?.jersey_side_right ?? buildSidePanel(0.465, 0.535), [geo]);
  const sideSeamGeometry = useMemo(() => geo?.jersey_side_seam ?? buildSidePanel(0.965, 1), [geo]);
  const sleeveGeometry = useMemo(
    () => [
      geo?.[`jersey_sleeve_${sleeveKey}_left`] ?? buildSleeve(-1, long),
      geo?.[`jersey_sleeve_${sleeveKey}_right`] ?? buildSleeve(1, long),
    ],
    [geo, long, sleeveKey],
  );
  const cuffGeometry = useMemo(
    () => [
      geo?.[`jersey_cuff_${sleeveKey}_left`] ?? buildCuff(-1, long),
      geo?.[`jersey_cuff_${sleeveKey}_right`] ?? buildCuff(1, long),
    ],
    [geo, long, sleeveKey],
  );
  const sleeveCapGeometry = useMemo(
    () => [
      geo?.[`jersey_cap_${sleeveKey}_left`] ?? buildSleeveCap(-1, long),
      geo?.[`jersey_cap_${sleeveKey}_right`] ?? buildSleeveCap(1, long),
    ],
    [geo, long, sleeveKey],
  );
  const collarGeometry = useMemo(
    () => geo?.jersey_collar ?? new THREE.TubeGeometry(collarCurve(), 120, 0.028, 10, true),
    [geo],
  );

  /* Manufactured details: hem band, hem stitch, shoulder seam, side seams, armhole and cuff seams. */
  const hemBandGeometry = useMemo(() => geo?.jersey_hem_band ?? buildHemBand(), [geo]);
  const hemStitchGeometry = useMemo(
    () => geo?.jersey_hem_stitch_low ?? buildTorsoRingSeam(0.044, 0.009, 0.006),
    [geo],
  );
  const hemStitchUpperGeometry = useMemo(
    () => geo?.jersey_hem_stitch_upper ?? buildTorsoRingSeam(0.062, 0.0085, 0.0045),
    [geo],
  );
  const yokeSeamGeometry = useMemo(() => geo?.jersey_yoke_seam ?? buildYokeSeam(), [geo]);
  const sideStitchGeometry = useMemo(
    () => [
      geo?.jersey_side_stitch_left ?? buildTorsoVerticalSeam(0, 0.03, 0.985, 0.008, 0.005),
      geo?.jersey_side_stitch_right ?? buildTorsoVerticalSeam(0.5, 0.03, 0.985, 0.008, 0.005),
    ],
    [geo],
  );
  const armholeSeamGeometry = useMemo(
    () => [
      geo?.[`jersey_armhole_${sleeveKey}_left`] ?? buildSleeveSeamRing(-1, long, 0.18, 0.005),
      geo?.[`jersey_armhole_${sleeveKey}_right`] ?? buildSleeveSeamRing(1, long, 0.18, 0.005),
    ],
    [geo, long, sleeveKey],
  );
  const cuffSeamGeometry = useMemo(
    () => [
      geo?.[`jersey_cuff_seam_${sleeveKey}_left`] ?? buildSleeveSeamRing(-1, long, 0.895, 0.005),
      geo?.[`jersey_cuff_seam_${sleeveKey}_right`] ?? buildSleeveSeamRing(1, long, 0.895, 0.005),
    ],
    [geo, long, sleeveKey],
  );

  const bodyTexture = useMemo(
    () => createBodyTexture(config),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.body, config.secondary, config.pattern, config.patternIntensity, config.patternScale],
  );
  const weaveTexture = useBumpTexture(assets?.weave, 26, 34, () => createWeaveTexture());

  useEffect(() => () => bodyTexture.dispose(), [bodyTexture]);

  const logoTexture = useMemo(() => {
    if (!config.logo) return null;
    const texture = new THREE.TextureLoader().load(config.logo);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, [config.logo]);
  useEffect(() => () => logoTexture?.dispose(), [logoTexture]);

  const nameTexture = useMemo(
    () =>
      createLabelTexture({
        text: config.playerName,
        color: config.textColor,
        family: font.family,
        weight: font.weight,
        tracking: font.tracking,
      }),
    [config.playerName, config.textColor, font.family, font.weight, font.tracking],
  );
  const numberTexture = useMemo(
    () =>
      createLabelTexture({
        text: config.playerNumber,
        color: config.numberColor,
        family: font.family,
        weight: font.weight,
        width: 512,
        height: 512,
      }),
    [config.playerNumber, config.numberColor, font.family, font.weight],
  );
  const teamTexture = useMemo(
    () =>
      createLabelTexture({
        text: config.teamName,
        color: config.numberColor,
        family: font.family,
        weight: font.weight,
        tracking: font.tracking,
      }),
    [config.teamName, config.numberColor, font.family, font.weight, font.tracking],
  );
  const brandTexture = useMemo(
    () =>
      config.logoPlacement === 'left-chest'
        ? null
        : createLabelTexture({
            text: 'KENEAN',
            color: config.numberColor,
            family: "'Helvetica Neue', Helvetica, Arial, sans-serif",
            weight: 800,
            tracking: 2,
            width: 512,
            height: 128,
          }),
    [config.logoPlacement, config.numberColor],
  );

  useEffect(() => () => nameTexture?.dispose(), [nameTexture]);
  useEffect(() => () => numberTexture?.dispose(), [numberTexture]);
  useEffect(() => () => teamTexture?.dispose(), [teamTexture]);
  useEffect(() => () => brandTexture?.dispose(), [brandTexture]);

  /* Seam thread contrasts with the panel it joins: darker on light cloth, lighter on dark cloth. */
  const seamTone = (hex: string) => {
    const color = new THREE.Color(hex);
    const luminance = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
    if (luminance < 0.2) color.lerp(new THREE.Color('#ffffff'), 0.16);
    else color.multiplyScalar(0.66);
    return color;
  };
  const bodySeam = useMemo(() => seamTone(config.body), [config.body]);
  const sleeveSeam = useMemo(() => seamTone(config.sleeves), [config.sleeves]);
  const yokeSeamColor = useMemo(() => { const c = new THREE.Color(config.shoulders); const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; return lum > 0.35 ? seamTone(config.body) : seamTone(config.shoulders); }, [config.shoulders, config.body]);

  /* Print areas follow the garment curve. */
  const nameGeometry = useMemo(() => buildTorsoPatch(BACK_U + 0.11, BACK_U - 0.11, 0.69, 0.805), []);
  const numberGeometry = useMemo(() => buildTorsoPatch(BACK_U + 0.08, BACK_U - 0.08, 0.36, 0.64), []);
  const teamGeometry = useMemo(() => buildTorsoPatch(FRONT_U + 0.09, FRONT_U - 0.09, 0.578, 0.66), []);
  const brandGeometry = useMemo(() => buildTorsoPatch(0.3, 0.26, 0.79, 0.83), []);

  const logoAspect = logoTexture?.image
    ? (logoTexture.image as HTMLImageElement).width / (logoTexture.image as HTMLImageElement).height || 1
    : 1;
  const logoU = 0.075 * config.logoScale;
  const logoV = vSpanFor(logoU, logoAspect);

  const frontLogoSlot =
    config.logoPlacement === 'left-chest'
      ? { u: 0.325, v: 0.745 }
      : config.logoPlacement === 'right-chest'
        ? { u: 0.175, v: 0.745 }
        : { u: FRONT_U, v: 0.62 };

  const frontLogoGeometry = useMemo(
    () => buildTorsoPatch(frontLogoSlot.u + logoU / 2, frontLogoSlot.u - logoU / 2, frontLogoSlot.v - logoV / 2, frontLogoSlot.v + logoV / 2),
    [frontLogoSlot.u, frontLogoSlot.v, logoU, logoV],
  );
  const backLogoGeometry = useMemo(
    () => buildTorsoPatch(BACK_U + logoU / 2, BACK_U - logoU / 2, 0.87 - logoV, 0.87),
    [logoU, logoV],
  );
  const sleeveLogoGeometry = useMemo(() => buildSleevePatch(-1, long), [long]);

  const bodyHighlight = activeZone === 'body' ? 0.07 : 0;
  const sleeveHighlight = activeZone === 'sleeves' ? 0.07 : 0;
  const collarHighlight = activeZone === 'collar' ? 0.07 : 0;
  const shoulderHighlight = activeZone === 'shoulders' ? 0.07 : 0;
  const sideHighlight = activeZone === 'sidePanel' ? 0.07 : 0;

  const pick = (zone: ZoneKey) => (event: ThreeEvent<MouseEvent>) => {
    if (!onZoneSelect) return;
    event.stopPropagation();
    onZoneSelect(zone);
  };
  const hover = onZoneSelect
    ? {
        onPointerOver: (event: ThreeEvent<PointerEvent>) => {
          event.stopPropagation();
          document.body.style.cursor = 'pointer';
        },
        onPointerOut: () => {
          document.body.style.cursor = '';
        },
      }
    : {};

  return (
    <group position={[0, 0.02, 0]}>
      {/* Torso — lofted body with volume, flatter front and back panels */}
      <mesh geometry={torsoGeometry} castShadow receiveShadow onClick={pick('body')} {...hover}>
        <meshPhysicalMaterial
          {...jerseyCloth}
          map={bodyTexture}
          bumpMap={weaveTexture}
          bumpScale={0.005}
          side={THREE.DoubleSide}
          emissive="#ffffff"
          emissiveIntensity={bodyHighlight}
        />
      </mesh>

      {/* Shoulder yoke */}
      <mesh geometry={yokeGeometry} castShadow receiveShadow onClick={pick('shoulders')} {...hover}>
        <meshPhysicalMaterial
          {...jerseyCloth}
          color={config.shoulders}
          bumpMap={weaveTexture}
          bumpScale={0.004}
          side={THREE.DoubleSide}
          emissive="#ffffff"
          emissiveIntensity={shoulderHighlight}
        />
      </mesh>

      {/* Side panels */}
      {[sideLeftGeometry, sideRightGeometry, sideSeamGeometry].map((geometry, index) => (
        <mesh
          key={`side-${index}`}
          geometry={geometry}
          castShadow
          onClick={pick('sidePanel')}
          {...hover}
        >
          <meshPhysicalMaterial
            {...jerseyCloth}
            color={config.sidePanel}
            bumpMap={weaveTexture}
            bumpScale={0.004}
            side={THREE.DoubleSide}
            emissive="#ffffff"
            emissiveIntensity={sideHighlight}
          />
        </mesh>
      ))}

      {/* Hem band and hem stitch */}
      <mesh geometry={hemBandGeometry} castShadow receiveShadow onClick={pick('body')} {...hover}>
        <meshPhysicalMaterial
          {...jerseyCloth}
          color={config.body}
          bumpMap={weaveTexture}
          bumpScale={0.004}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={hemStitchGeometry}>
        <meshStandardMaterial color={bodySeam} roughness={0.92} metalness={0} />
      </mesh>
      <mesh geometry={hemStitchUpperGeometry}>
        <meshStandardMaterial color={bodySeam} roughness={0.92} metalness={0} />
      </mesh>

      {/* Shoulder seam where the yoke meets the body */}
      <mesh geometry={yokeSeamGeometry}>
        <meshStandardMaterial color={yokeSeamColor} roughness={0.92} metalness={0} />
      </mesh>

      {/* Side seams */}
      {sideStitchGeometry.map((geometry, index) => (
        <mesh key={`side-seam-${index}`} geometry={geometry}>
          <meshStandardMaterial color={bodySeam} roughness={0.92} metalness={0} />
        </mesh>
      ))}

      {/* Sleeves, cuff bands and inner cuff caps */}
      {sleeveGeometry.map((geometry, index) => (
        <mesh
          key={`sleeve-${index}`}
          geometry={geometry}
          castShadow
          receiveShadow
          onClick={pick('sleeves')}
          {...hover}
        >
          <meshPhysicalMaterial
            {...jerseyCloth}
            color={config.sleeves}
            bumpMap={weaveTexture}
            bumpScale={0.004}
            side={THREE.DoubleSide}
            emissive="#ffffff"
            emissiveIntensity={sleeveHighlight}
          />
        </mesh>
      ))}
      {cuffGeometry.map((geometry, index) => (
        <mesh key={`cuff-${index}`} geometry={geometry} castShadow onClick={pick('collar')} {...hover}>
          <meshPhysicalMaterial
            {...jerseyCloth}
            color={config.collar}
            bumpMap={weaveTexture}
            bumpScale={0.0035}
            side={THREE.DoubleSide}
            emissive="#ffffff"
            emissiveIntensity={collarHighlight}
          />
        </mesh>
      ))}
      {sleeveCapGeometry.map((geometry, index) => (
        <mesh key={`cap-${index}`} geometry={geometry}>
          <meshStandardMaterial color="#0c0d0f" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Armhole seams where each sleeve joins the shoulder */}
      {armholeSeamGeometry.map((geometry, index) => (
        <mesh key={`armhole-${index}`} geometry={geometry}>
          <meshStandardMaterial color={sleeveSeam} roughness={0.92} metalness={0} />
        </mesh>
      ))}

      {/* Cuff join seams */}
      {cuffSeamGeometry.map((geometry, index) => (
        <mesh key={`cuff-seam-${index}`} geometry={geometry}>
          <meshStandardMaterial color={sleeveSeam} roughness={0.92} metalness={0} />
        </mesh>
      ))}

      {/* Soft inner neck so the collar does not look hollow */}
      <mesh position={[0, 0.975, 0]} rotation={[-Math.PI / 2 - 0.12, 0, 0]} scale={[1, 0.84, 1]}>
        <circleGeometry args={[0.205, 40]} />
        <meshStandardMaterial color="#14171b" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>

      {/* Collar band */}
      <mesh geometry={collarGeometry} castShadow onClick={pick('collar')} {...hover}>
        <meshPhysicalMaterial
          {...jerseyCloth}
          color={config.collar}
          bumpMap={weaveTexture}
          bumpScale={0.004}
          side={THREE.DoubleSide}
          emissive="#ffffff"
          emissiveIntensity={collarHighlight}
        />
      </mesh>

      {/* Front prints */}
      <Print texture={teamTexture} geometry={teamGeometry} />
      <Print texture={brandTexture} geometry={brandGeometry} />
      {config.logo && config.logoPlacement !== 'upper-back' && config.logoPlacement !== 'sleeve' && (
        <Print texture={logoTexture} geometry={frontLogoGeometry} />
      )}
      {config.logo && config.logoPlacement === 'upper-back' && (
        <Print texture={logoTexture} geometry={backLogoGeometry} />
      )}
      {config.logo && config.logoPlacement === 'sleeve' && (
        <Print texture={logoTexture} geometry={sleeveLogoGeometry} />
      )}

      {/* Back prints */}
      <Print texture={nameTexture} geometry={nameGeometry} />
      <Print texture={numberTexture} geometry={numberGeometry} />
    </group>
  );
}

/* Matching football shorts: gathered hip, elastic waistband, two flared legs with drape folds. */
function Shorts({ config, assets }: { config: KitConfig; assets: AssetSet }) {
  const font = getFont(config.font);
  const geo = assets?.geometries;
  const hipGeometry = useMemo(() => geo?.shorts_hip ?? buildShortsHip(), [geo]);
  const waistGeometry = useMemo(() => geo?.shorts_waistband ?? buildShortsWaistband(), [geo]);
  const legGeometry = useMemo(
    () => [geo?.shorts_leg_left ?? buildShortsLeg(-1), geo?.shorts_leg_right ?? buildShortsLeg(1)],
    [geo],
  );
  const trimGeometry = useMemo(
    () => [geo?.shorts_trim_left ?? buildShortsLegTrim(-1), geo?.shorts_trim_right ?? buildShortsLegTrim(1)],
    [geo],
  );
  const hipStripeGeometry = useMemo(
    () => [geo?.shorts_hip_stripe_a ?? buildShortsHipStripe(0), geo?.shorts_hip_stripe_b ?? buildShortsHipStripe(0.5)],
    [geo],
  );
  const legStripeGeometry = useMemo(
    () => [
      geo?.shorts_leg_stripe_left ?? buildShortsLegStripe(-1),
      geo?.shorts_leg_stripe_right ?? buildShortsLegStripe(1),
    ],
    [geo],
  );
  const stitchGeometry = useMemo(
    () => [
      geo?.shorts_waist_stitch ?? buildShortsRingSeam(shortsHipPoint, 0.016, 0.012, 0.004),
      geo?.shorts_hem_stitch_left ?? buildShortsLegRing(-1, 0.936, 0.012, 0.004),
      geo?.shorts_hem_stitch_right ?? buildShortsLegRing(1, 0.936, 0.012, 0.004),
      geo?.shorts_hem_stitch_low_left ?? buildShortsLegRing(-1, 0.982, 0.013, 0.0034),
      geo?.shorts_hem_stitch_low_right ?? buildShortsLegRing(1, 0.982, 0.013, 0.0034),
    ],
    [geo],
  );
  const seamGeometry = useMemo(
    () => [
      geo?.shorts_inseam_left ?? buildShortsLegSeam(-1, 0.5, 0.05, 0.93, 0.009, 0.0038),
      geo?.shorts_outseam_right ?? buildShortsLegSeam(1, 0, 0.05, 0.93, 0.009, 0.0038),
      geo?.shorts_waist_seam ?? buildShortsRingSeam(shortsWaistPoint, 0.86, 0.009, 0.0034),
    ],
    [geo],
  );
  const numberGeometry = useMemo(() => geo?.shorts_number_patch ?? buildShortsNumberPatch(1), [geo]);
  const shortsTexture = useMemo(() => {
    const texture = createBodyTexture({ ...config, body: config.shortsBody }, false);
    /* Heavier pattern scale so the shorts read like the jersey, not a busy mini print. */
    texture.repeat.set(1, 0.42);
    return texture;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.shortsBody, config.secondary, config.pattern, config.patternIntensity, config.patternScale]);
  const weaveTexture = useBumpTexture(assets?.weave, 30, 26, () => createWeaveTexture(30, 26));
  const ribTexture = useBumpTexture(assets?.rib, 46, 2, () => createRibTexture(46, 2));
  const numberTexture = useMemo(
    () =>
      config.shortsNumber
        ? createLabelTexture({
            text: config.playerNumber,
            color: config.numberColor,
            family: font.family,
            weight: font.weight,
            width: 512,
            height: 512,
          })
        : null,
    [config.shortsNumber, config.playerNumber, config.numberColor, font.family, font.weight],
  );
  useEffect(() => () => shortsTexture.dispose(), [shortsTexture]);
  useEffect(() => () => numberTexture?.dispose(), [numberTexture]);

  const seam = useMemo(() => seamThread(config.shortsBody), [config.shortsBody]);
  const waistSeam = useMemo(() => seamThread(config.shortsWaist), [config.shortsWaist]);

  return (
    <group>
      {/* Hip and legs in the kit pattern */}
      <mesh geometry={hipGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          {...cloth}
          map={shortsTexture}
          bumpMap={weaveTexture}
          bumpScale={0.0045}
          side={THREE.DoubleSide}
        />
      </mesh>
      {legGeometry.map((geometry, index) => (
        <mesh key={`shorts-leg-${index}`} geometry={geometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            {...cloth}
            map={shortsTexture}
            bumpMap={weaveTexture}
            bumpScale={0.0045}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Ribbed elastic waistband */}
      <mesh geometry={waistGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          {...cloth}
          color={config.shortsWaist}
          bumpMap={ribTexture}
          bumpScale={0.012}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Side panels */}
      {[...hipStripeGeometry, ...legStripeGeometry].map((geometry, index) => (
        <mesh key={`shorts-stripe-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial
            {...cloth}
            color={config.shortsPanel}
            bumpMap={weaveTexture}
            bumpScale={0.003}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Hem trim */}
      {trimGeometry.map((geometry, index) => (
        <mesh key={`shorts-trim-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial
            {...cloth}
            color={config.shortsTrim}
            bumpMap={ribTexture}
            bumpScale={0.006}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* Stitching: waist join and double hem stitch */}
      {stitchGeometry.map((geometry, index) => (
        <mesh key={`shorts-stitch-${index}`} geometry={geometry}>
          <meshStandardMaterial color={seam} roughness={0.92} metalness={0} />
        </mesh>
      ))}

      {/* Seams: inseams and waistband seam */}
      {seamGeometry.map((geometry, index) => (
        <mesh key={`shorts-seam-${index}`} geometry={geometry}>
          <meshStandardMaterial color={index === 2 ? waistSeam : seam} roughness={0.92} metalness={0} />
        </mesh>
      ))}

      {/* Inner leg caps so the open hems do not look hollow */}
      {[-1, 1].map((side) => (
        <mesh
          key={`shorts-cap-${side}`}
          position={[side * 0.36, -2.148, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[1, 0.86, 1]}
        >
          <circleGeometry args={[0.332, 32]} />
          <meshStandardMaterial color="#0c0d0f" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Number on the right leg */}
      <Print texture={config.shortsNumber ? numberTexture : null} geometry={numberGeometry} />
    </group>
  );
}

/* Full football socks: ribbed calf, ankle, reinforced heel, padded sole and a rounded toe. */
function Socks({ config, assets }: { config: KitConfig; assets: AssetSet }) {
  const geo = assets?.geometries;
  const legGeometry = useMemo(
    () => [geo?.socks_leg_left ?? buildSockLeg(-1), geo?.socks_leg_right ?? buildSockLeg(1)],
    [geo],
  );
  const footGeometry = useMemo(
    () => [geo?.socks_foot_left ?? buildSockFoot(-1), geo?.socks_foot_right ?? buildSockFoot(1)],
    [geo],
  );
  const cuffGeometry = useMemo(
    () => [geo?.socks_cuff_left ?? buildSockCuff(-1), geo?.socks_cuff_right ?? buildSockCuff(1)],
    [geo],
  );
  const heelGeometry = useMemo(
    () => [
      geo?.socks_heel_left ?? buildSockFootBlock(-1, 0, 0.24),
      geo?.socks_heel_right ?? buildSockFootBlock(1, 0, 0.24),
    ],
    [geo],
  );
  const toeGeometry = useMemo(
    () => [
      geo?.socks_toe_left ?? buildSockFootBlock(-1, 0.8, 1),
      geo?.socks_toe_right ?? buildSockFootBlock(1, 0.8, 1),
    ],
    [geo],
  );
  const soleGeometry = useMemo(
    () => [geo?.socks_sole_left ?? buildSockSole(-1), geo?.socks_sole_right ?? buildSockSole(1)],
    [geo],
  );
  const stripeGeometry = useMemo(() => {
    const bands: [number, number][] =
      config.socksPattern === 'rings'
        ? [
            [0.255, 0.31],
            [0.355, 0.41],
          ]
        : config.socksPattern === 'band'
          ? [[0.28, 0.4]]
          : config.socksPattern === 'hoops'
            ? [
                [0.27, 0.294],
                [0.33, 0.354],
                [0.39, 0.414],
                [0.45, 0.474],
                [0.51, 0.534],
              ]
            : [];
    return [-1, 1].flatMap((side) => {
      const sideKey = side < 0 ? 'left' : 'right';
      return bands.map(
        ([v0, v1], index) =>
          geo?.[`socks_stripe_${config.socksPattern}_${index}_${sideKey}`] ?? buildSockStripe(side, v0, v1),
      );
    });
  }, [config.socksPattern, geo]);
  const seamGeometry = useMemo(
    () => [
      geo?.socks_cuff_seam_left ?? buildSockRingSeam(-1, 0.2, 0.007, 0.0032),
      geo?.socks_cuff_seam_right ?? buildSockRingSeam(1, 0.2, 0.007, 0.0032),
      geo?.socks_toe_seam_left ?? buildSockToeSeam(-1),
      geo?.socks_toe_seam_right ?? buildSockToeSeam(1),
    ],
    [geo],
  );
  const patchGeometry = useMemo(
    () => [geo?.socks_patch_left ?? buildSockPatch(-1), geo?.socks_patch_right ?? buildSockPatch(1)],
    [geo],
  );
  const ribTexture = useBumpTexture(assets?.rib, 64, 1, () => createRibTexture(64, 1));
  const knitTexture = useBumpTexture(assets?.weave, 30, 30, () => createWeaveTexture(30, 30));
  const brandTexture = useMemo(
    () =>
      config.socksBrand
        ? createLabelTexture({
            text: 'KENEAN',
            color: config.numberColor,
            family: "'Helvetica Neue', Helvetica, Arial, sans-serif",
            weight: 800,
            tracking: 2,
            width: 512,
            height: 128,
          })
        : null,
    [config.socksBrand, config.numberColor],
  );
  useEffect(() => () => brandTexture?.dispose(), [brandTexture]);
  const seam = useMemo(() => seamThread(config.socksCuff), [config.socksCuff]);
  const toeSeam = useMemo(() => seamThread(config.socksBody), [config.socksBody]);
  const soleTone = useMemo(
    () => new THREE.Color(config.socksBody).multiplyScalar(0.78),
    [config.socksBody],
  );

  return (
    <group>
      {legGeometry.map((geometry, index) => (
        <mesh key={`sock-leg-${index}`} geometry={geometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            {...FABRIC.knit}
            color={config.socksBody}
            bumpMap={knitTexture}
            bumpScale={0.009}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {footGeometry.map((geometry, index) => (
        <mesh key={`sock-foot-${index}`} geometry={geometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            {...FABRIC.knit}
            color={config.socksBody}
            bumpMap={knitTexture}
            bumpScale={0.009}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {cuffGeometry.map((geometry, index) => (
        <mesh key={`sock-cuff-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial
            {...FABRIC.rib}
            color={config.socksCuff}
            bumpMap={ribTexture}
            bumpScale={0.016}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {stripeGeometry.map((geometry, index) => (
        <mesh key={`sock-stripe-${index}`} geometry={geometry}>
          <meshPhysicalMaterial
            {...FABRIC.rib}
            color={config.socksStripe}
            bumpMap={ribTexture}
            bumpScale={0.01}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {[...heelGeometry, ...toeGeometry].map((geometry, index) => (
        <mesh key={`sock-block-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial
            {...FABRIC.knit}
            color={config.socksStripe}
            bumpMap={knitTexture}
            bumpScale={0.01}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {/* Reinforced padded sole, a darker knit that reads as a real sock base. */}
      {soleGeometry.map((geometry, index) => (
        <mesh key={`sock-sole-${index}`} geometry={geometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            {...FABRIC.sole}
            color={soleTone}
            bumpMap={knitTexture}
            bumpScale={0.012}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {seamGeometry.map((geometry, index) => (
        <mesh key={`sock-seam-${index}`} geometry={geometry}>
          <meshStandardMaterial color={index < 2 ? seam : toeSeam} roughness={0.92} metalness={0} />
        </mesh>
      ))}
      {config.socksBrand &&
        patchGeometry.map((geometry, index) => (
          <Print key={`sock-brand-${index}`} texture={brandTexture} geometry={geometry} />
        ))}
    </group>
  );
}

/* Two-piece football tracksuit: zip jacket over full-length tapered trousers. */
function Tracksuit({
  config,
  assets,
  piece = 'full',
}: {
  config: KitConfig;
  assets: AssetSet;
  piece?: 'full' | 'jacket' | 'trousers';
}) {
  const font = getFont(config.font);
  const geo = assets?.geometries;

  const torsoGeometry = useMemo(() => geo?.jacket_torso ?? buildJacketTorso(), [geo]);
  const yokeGeometry = useMemo(() => geo?.jacket_yoke ?? buildJacketYoke(), [geo]);
  const sideGeometry = useMemo(
    () => [
      geo?.jacket_side_left ?? buildJacketSidePanel(0, 0.035),
      geo?.jacket_side_right ?? buildJacketSidePanel(0.465, 0.535),
      geo?.jacket_side_seam ?? buildJacketSidePanel(0.965, 1),
    ],
    [geo],
  );
  const sleeveGeometry = useMemo(
    () => [
      geo?.jacket_sleeve_left ?? buildJacketSleeve(-1, true),
      geo?.jacket_sleeve_right ?? buildJacketSleeve(1, true),
    ],
    [geo],
  );
  const cuffGeometry = useMemo(
    () => [geo?.jacket_cuff_left ?? buildJacketCuff(-1, true), geo?.jacket_cuff_right ?? buildJacketCuff(1, true)],
    [geo],
  );
  const capGeometry = useMemo(
    () => [
      geo?.jacket_cap_left ?? buildJacketSleeveCap(-1, true),
      geo?.jacket_cap_right ?? buildJacketSleeveCap(1, true),
    ],
    [geo],
  );
  const collarGeometry = useMemo(() => geo?.jacket_collar ?? buildJacketCollar(), [geo]);
  const zipGeometry = useMemo(() => geo?.jacket_zip ?? buildJacketZip(), [geo]);
  const zipPullGeometry = useMemo(() => geo?.jacket_zip_pull ?? buildJacketZipPull(), [geo]);
  const pocketGeometry = useMemo(
    () => [geo?.jacket_pocket_left ?? buildJacketPocket(-1), geo?.jacket_pocket_right ?? buildJacketPocket(1)],
    [geo],
  );
  const hemGeometry = useMemo(() => geo?.jacket_hem_band ?? buildJacketHemBand(), [geo]);
  const jacketSeams = useMemo(
    () => [
      geo?.jacket_hem_stitch_low ?? buildJacketRingSeam(0.055, 0.009, 0.006),
      geo?.jacket_hem_stitch_upper ?? buildJacketRingSeam(0.075, 0.0085, 0.0045),
      geo?.jacket_yoke_seam ?? buildJacketYokeSeam(),
      geo?.jacket_side_stitch_left ?? buildJacketSideSeam(0, 0.03, 0.975, 0.008, 0.005),
      geo?.jacket_side_stitch_right ?? buildJacketSideSeam(0.5, 0.03, 0.975, 0.008, 0.005),
    ],
    [geo],
  );
  const jacketSleeveSeams = useMemo(
    () => [
      geo?.jacket_armhole_left ?? buildJacketArmholeSeam(-1),
      geo?.jacket_armhole_right ?? buildJacketArmholeSeam(1),
      geo?.jacket_cuff_seam_left ?? buildJacketCuffSeam(-1),
      geo?.jacket_cuff_seam_right ?? buildJacketCuffSeam(1),
    ],
    [geo],
  );

  const hipGeometry = useMemo(() => geo?.pants_hip ?? buildPantsHip(), [geo]);
  const waistGeometry = useMemo(() => geo?.pants_waistband ?? buildPantsWaistband(), [geo]);
  const legGeometry = useMemo(
    () => [geo?.pants_leg_left ?? buildPantsLeg(-1), geo?.pants_leg_right ?? buildPantsLeg(1)],
    [geo],
  );
  const pantsCuffGeometry = useMemo(
    () => [geo?.pants_cuff_left ?? buildPantsCuff(-1), geo?.pants_cuff_right ?? buildPantsCuff(1)],
    [geo],
  );
  const stripeGeometry = useMemo(
    () => [
      geo?.pants_hip_stripe_a ?? buildPantsHipStripe(0),
      geo?.pants_hip_stripe_b ?? buildPantsHipStripe(0.5),
      geo?.pants_stripe_left ?? buildPantsSideStripe(-1),
      geo?.pants_stripe_right ?? buildPantsSideStripe(1),
    ],
    [geo],
  );
  const pantsPocketGeometry = useMemo(
    () => [geo?.pants_pocket_left ?? buildPantsPocket(-1), geo?.pants_pocket_right ?? buildPantsPocket(1)],
    [geo],
  );
  const drawstringGeometry = useMemo(
    () => [
      geo?.pants_drawstring_left ?? buildPantsDrawstring(-1),
      geo?.pants_drawstring_right ?? buildPantsDrawstring(1),
    ],
    [geo],
  );
  const pantsSeams = useMemo(
    () => [
      geo?.pants_waist_stitch ?? buildPantsWaistStitch(),
      geo?.pants_waist_seam ?? buildPantsWaistSeam(),
      geo?.pants_leg_seam_in_left ?? buildPantsLegSeam(-1, 0.5, 0.04, 0.93, -0.008, 0.0038),
      geo?.pants_leg_seam_out_right ?? buildPantsLegSeam(1, 0, 0.04, 0.93, -0.008, 0.0038),
      geo?.pants_hem_stitch_left ?? buildPantsLegRing(-1, 0.932, -0.011, 0.004),
      geo?.pants_hem_stitch_right ?? buildPantsLegRing(1, 0.932, -0.011, 0.004),
      geo?.pants_knee_seam_left ?? buildPantsLegRing(-1, 0.5, -0.009, 0.0036),
      geo?.pants_knee_seam_right ?? buildPantsLegRing(1, 0.5, -0.009, 0.0036),
    ],
    [geo],
  );
  const numberPatch = useMemo(() => geo?.pants_number_patch ?? buildPantsNumberPatch(1), [geo]);
  const thighLogoPatch = useMemo(() => buildPantsNumberPatch(-1), []);

  const jacketTexture = useMemo(
    () => createBodyTexture({ ...config, body: config.tracksuitBody }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.tracksuitBody, config.secondary, config.pattern, config.patternIntensity, config.patternScale],
  );
  const pantsTexture = useMemo(() => {
    const texture = createBodyTexture({ ...config, body: config.pantsBody }, false);
    texture.repeat.set(1, 0.9);
    return texture;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.pantsBody, config.secondary, config.pattern, config.patternIntensity, config.patternScale]);
  useEffect(() => () => jacketTexture.dispose(), [jacketTexture]);
  useEffect(() => () => pantsTexture.dispose(), [pantsTexture]);

  const weaveTexture = useBumpTexture(assets?.weave, 30, 36, () => createWeaveTexture(30, 36));
  const ribTexture = useBumpTexture(assets?.rib, 54, 2, () => createRibTexture(54, 2));

  const logoTexture = useMemo(() => {
    if (!config.logo) return null;
    const texture = new THREE.TextureLoader().load(config.logo);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, [config.logo]);
  useEffect(() => () => logoTexture?.dispose(), [logoTexture]);

  const nameTexture = useMemo(
    () =>
      createLabelTexture({
        text: config.playerName,
        color: config.textColor,
        family: font.family,
        weight: font.weight,
        tracking: font.tracking,
      }),
    [config.playerName, config.textColor, font.family, font.weight, font.tracking],
  );
  const numberTexture = useMemo(
    () =>
      createLabelTexture({
        text: config.playerNumber,
        color: config.numberColor,
        family: font.family,
        weight: font.weight,
        width: 512,
        height: 512,
      }),
    [config.playerNumber, config.numberColor, font.family, font.weight],
  );
  const teamTexture = useMemo(
    () =>
      createLabelTexture({
        text: config.teamName,
        color: config.numberColor,
        family: font.family,
        weight: font.weight,
        tracking: font.tracking,
      }),
    [config.teamName, config.numberColor, font.family, font.weight, font.tracking],
  );
  useEffect(() => () => nameTexture?.dispose(), [nameTexture]);
  useEffect(() => () => numberTexture?.dispose(), [numberTexture]);
  useEffect(() => () => teamTexture?.dispose(), [teamTexture]);

  /* Print areas follow the jacket and trousers surfaces. */
  const teamGeometry = useMemo(() => buildTorsoPatch(0.34, 0.16, 0.56, 0.64), []);
  const nameGeometry = useMemo(() => buildTorsoPatch(BACK_U + 0.11, BACK_U - 0.11, 0.69, 0.805), []);
  const numberGeometry = useMemo(() => buildTorsoPatch(BACK_U + 0.08, BACK_U - 0.08, 0.36, 0.64), []);
  const logoAspect = logoTexture?.image
    ? (logoTexture.image as HTMLImageElement).width / (logoTexture.image as HTMLImageElement).height || 1
    : 1;
  const logoU = 0.075 * config.logoScale;
  const logoV = vSpanFor(logoU, logoAspect);
  const frontLogoSlot =
    config.logoPlacement === 'right-chest'
      ? { u: 0.175, v: 0.745 }
      : config.logoPlacement === 'center-chest'
        ? { u: FRONT_U, v: 0.62 }
        : { u: 0.325, v: 0.745 };
  const frontLogoGeometry = useMemo(
    () =>
      buildTorsoPatch(
        frontLogoSlot.u + logoU / 2,
        frontLogoSlot.u - logoU / 2,
        frontLogoSlot.v - logoV / 2,
        frontLogoSlot.v + logoV / 2,
      ),
    [frontLogoSlot.u, frontLogoSlot.v, logoU, logoV],
  );
  const backLogoGeometry = useMemo(
    () => buildTorsoPatch(BACK_U + logoU / 2, BACK_U - logoU / 2, 0.87 - logoV, 0.87),
    [logoU, logoV],
  );

  const seam = useMemo(() => seamThread(config.tracksuitBody), [config.tracksuitBody]);
  const sleeveSeam = useMemo(() => seamThread(config.tracksuitSleeves), [config.tracksuitSleeves]);
  const pantsSeam = useMemo(() => seamThread(config.pantsBody), [config.pantsBody]);
  const waistSeam = useMemo(() => seamThread(config.pantsWaist), [config.pantsWaist]);

  return (
    <group>
      {piece !== 'trousers' && (
      <>
      {/* Jacket body with the kit pattern */}
      <mesh geometry={torsoGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          {...FABRIC.tracksuit}
          map={jacketTexture}
          bumpMap={weaveTexture}
          bumpScale={0.0045}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Shoulder yoke and sleeves in the sleeve colour */}
      <mesh geometry={yokeGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          {...FABRIC.tracksuit}
          color={config.tracksuitSleeves}
          bumpMap={weaveTexture}
          bumpScale={0.004}
          side={THREE.DoubleSide}
        />
      </mesh>
      {sleeveGeometry.map((geometry, index) => (
        <mesh key={`jacket-sleeve-${index}`} geometry={geometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            {...FABRIC.tracksuit}
            color={config.tracksuitSleeves}
            bumpMap={weaveTexture}
            bumpScale={0.004}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {/* Side panels */}
      {sideGeometry.map((geometry, index) => (
        <mesh key={`jacket-side-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial
            {...FABRIC.tracksuit}
            color={config.tracksuitPanel}
            bumpMap={weaveTexture}
            bumpScale={0.0036}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {/* Ribbed hem band, cuffs and stand collar */}
      <mesh geometry={hemGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          {...FABRIC.rib}
          color={config.tracksuitCuff}
          bumpMap={ribTexture}
          bumpScale={0.012}
          side={THREE.DoubleSide}
        />
      </mesh>
      {cuffGeometry.map((geometry, index) => (
        <mesh key={`jacket-cuff-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial
            {...FABRIC.rib}
            color={config.tracksuitCuff}
            bumpMap={ribTexture}
            bumpScale={0.012}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {capGeometry.map((geometry, index) => (
        <mesh key={`jacket-cap-${index}`} geometry={geometry}>
          <meshStandardMaterial color="#0c0d0f" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh geometry={collarGeometry} castShadow>
        <meshPhysicalMaterial
          {...FABRIC.rib}
          color={config.tracksuitCollar}
          bumpMap={ribTexture}
          bumpScale={0.01}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Zipper track and pull: metal hardware, separate from the cloth */}
      <mesh geometry={zipGeometry} castShadow>
        <meshPhysicalMaterial {...FABRIC.hardware} color={config.tracksuitZip} bumpMap={ribTexture} bumpScale={0.006} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={zipPullGeometry} castShadow>
        <meshPhysicalMaterial {...FABRIC.hardware} color={config.tracksuitZip} />
      </mesh>
      {/* Slant welt pockets */}
      {pocketGeometry.map((geometry, index) => (
        <mesh key={`jacket-pocket-${index}`} geometry={geometry}>
          <meshPhysicalMaterial
            {...FABRIC.rib}
            color={config.tracksuitPanel}
            bumpMap={ribTexture}
            bumpScale={0.008}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {/* Jacket seams and stitches */}
      {jacketSeams.map((geometry, index) => (
        <mesh key={`jacket-seam-${index}`} geometry={geometry}>
          <meshStandardMaterial color={index === 2 ? sleeveSeam : seam} roughness={0.92} metalness={0} />
        </mesh>
      ))}
      {jacketSleeveSeams.map((geometry, index) => (
        <mesh key={`jacket-sleeve-seam-${index}`} geometry={geometry}>
          <meshStandardMaterial color={sleeveSeam} roughness={0.92} metalness={0} />
        </mesh>
      ))}
      {/* Soft inner collar so the opening is not hollow */}
      <mesh position={[0, 0.96, 0]} rotation={[-Math.PI / 2 - 0.12, 0, 0]} scale={[1, 0.84, 1]}>
        <circleGeometry args={[0.2, 36]} />
        <meshStandardMaterial color="#14171b" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      {/* Jacket prints: team name, name, number and chest or back logo */}
      <Print texture={teamTexture} geometry={teamGeometry} />
      <Print texture={nameTexture} geometry={nameGeometry} />
      <Print texture={numberTexture} geometry={numberGeometry} />
      {config.logo && config.logoPlacement === 'upper-back' && (
        <Print texture={logoTexture} geometry={backLogoGeometry} />
      )}
      {config.logo && config.logoPlacement !== 'upper-back' && (
        <Print texture={logoTexture} geometry={frontLogoGeometry} />
      )}
      </>
      )}
      {piece !== 'jacket' && (
      <>
      {/* Trousers: hip and full-length tapering legs */}
      <mesh geometry={hipGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          {...FABRIC.tracksuit}
          map={pantsTexture}
          bumpMap={weaveTexture}
          bumpScale={0.0045}
          side={THREE.DoubleSide}
        />
      </mesh>
      {legGeometry.map((geometry, index) => (
        <mesh key={`pants-leg-${index}`} geometry={geometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            {...FABRIC.tracksuit}
            map={pantsTexture}
            bumpMap={weaveTexture}
            bumpScale={0.0045}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      <mesh geometry={waistGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          {...FABRIC.rib}
          color={config.pantsWaist}
          bumpMap={ribTexture}
          bumpScale={0.014}
          side={THREE.DoubleSide}
        />
      </mesh>
      {pantsCuffGeometry.map((geometry, index) => (
        <mesh key={`pants-cuff-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial
            {...FABRIC.rib}
            color={config.pantsCuff}
            bumpMap={ribTexture}
            bumpScale={0.014}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {stripeGeometry.map((geometry, index) => (
        <mesh key={`pants-stripe-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial
            {...FABRIC.tracksuit}
            color={config.pantsStripe}
            bumpMap={weaveTexture}
            bumpScale={0.003}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {pantsPocketGeometry.map((geometry, index) => (
        <mesh key={`pants-pocket-${index}`} geometry={geometry}>
          <meshPhysicalMaterial
            {...FABRIC.rib}
            color={config.pantsPocket}
            bumpMap={ribTexture}
            bumpScale={0.008}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {drawstringGeometry.map((geometry, index) => (
        <mesh key={`pants-string-${index}`} geometry={geometry} castShadow>
          <meshPhysicalMaterial {...FABRIC.rib} color={config.pantsWaist} bumpMap={ribTexture} bumpScale={0.006} />
        </mesh>
      ))}
      {pantsSeams.map((geometry, index) => (
        <mesh key={`pants-seam-${index}`} geometry={geometry}>
          <meshStandardMaterial color={index < 2 ? waistSeam : pantsSeam} roughness={0.92} metalness={0} />
        </mesh>
      ))}
      {/* Inner leg openings so the ankle hems do not look hollow */}
      {[-1, 1].map((side) => (
        <mesh
          key={`pants-cap-${side}`}
          position={[side * 0.305, -2.955, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <circleGeometry args={[0.178, 32]} />
          <meshStandardMaterial color="#0c0d0f" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Trouser prints: thigh logo and leg number */}
      {config.logo && <Print texture={logoTexture} geometry={thighLogoPatch} opacity={0.96} />}
      {config.shortsNumber && (
        <Print texture={numberTexture} geometry={numberPatch} opacity={0.96} />
      )}
      </>
      )}
    </group>
  );
}

function Scene(props: Props & { assets: AssetSet }) {
  const focus = props.focus ?? 'jersey';
  const showJersey = focus === 'jersey' || focus === 'complete';
  const showShorts = focus === 'shorts' || focus === 'complete';
  const showSocks = focus === 'socks' || focus === 'complete';
  const showTracksuit = focus === 'tracksuit' || focus === 'jacket' || focus === 'trousers';
  const tracksuitPiece = focus === 'jacket' ? 'jacket' : focus === 'trousers' ? 'trousers' : 'full';
  return (
    <>
      <StudioEnvironment />
      {/* Balanced studio lighting: soft key, controlled fill and warm/cool rim lights. */}
      <ambientLight intensity={0.3} />
      <hemisphereLight args={['#dfe8ff', '#0c1424', 0.46]} />
      <directionalLight
        position={[3.8, 5.2, 4.4]}
        intensity={2.35}
        color="#fff2de"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0006}
      />
      <directionalLight position={[-4.2, 2.2, 3.2]} intensity={0.75} color="#a9c4ff" />
      <directionalLight position={[-3.4, 1.4, -4.4]} intensity={1.8} color="#ffb86b" />
      <directionalLight position={[3.2, 2.8, -4.2]} intensity={1.25} color="#9db8ff" />
      <directionalLight position={[0.8, -1.4, 4]} intensity={0.5} color="#ffe6c2" />
      <spotLight position={[0, 3.8, 2.6]} angle={0.62} penumbra={1} intensity={4} color="#fff1d8" />
      <pointLight position={[0, 0.9, -3.4]} intensity={2.4} distance={9} color="#ff9d4d" />

      {showJersey && <Jersey config={props.config} assets={props.assets} activeZone={focus === 'jersey' ? props.activeZone : null} onZoneSelect={focus === 'jersey' ? props.onZoneSelect : undefined} />}
      {showShorts && <Shorts config={props.config} assets={props.assets} />}
      {showSocks && <Socks config={props.config} assets={props.assets} />}
      {showTracksuit && <Tracksuit config={props.config} assets={props.assets} piece={tracksuitPiece} />}

      <ContactShadows
        position={[
          0,
          focus === 'jersey'
            ? -1.06
            : focus === 'shorts'
              ? -2.17
              : focus === 'tracksuit' || focus === 'trousers'
                ? -3.17
                : focus === 'jacket'
                  ? -1.08
                  : -3.16,
          0,
        ]}
        opacity={0.5}
        scale={focus === 'complete' || focus === 'tracksuit' ? 9 : focus === 'socks' ? 5.5 : focus === 'jacket' || focus === 'trousers' ? 6 : 5}
        blur={2.6}
        far={3.6}
        resolution={512}
        color="#030812"
        frames={1}
      />
      <CameraRig view={props.view} zoom={props.zoom} focus={focus} resetToken={props.resetToken ?? 0} />
    </>
  );
}

export function Jersey3D(props: Props) {
  const [supported] = useState(webglAvailable);
  const [assets, setAssets] = useState<AssetSet>(null);
  const [assetError, setAssetError] = useState(false);

  useEffect(() => {
    if (!supported) return;
    let alive = true;
    loadGarmentAssets()
      .then((loaded) => {
        if (alive) setAssets(loaded);
      })
      .catch(() => {
        if (alive) setAssetError(true);
      });
    return () => {
      alive = false;
    };
  }, [supported]);

  if (!supported) {
    return (
      <div className="kit-3d kit-3d-fallback">
        <JerseyMockup config={props.config} view={props.view === 'back' ? 'back' : 'front'} className="kit-svg" />
        <p className="kit-3d-note" role="status">
          This browser does not support WebGL. The 2D preview is shown instead.
        </p>
      </div>
    );
  }

  if (!assets && !assetError) {
    return (
      <div className="kit-3d">
        <div className="kit-3d-loading" role="status">
          Loading 3D garment models…
        </div>
      </div>
    );
  }

  return (
    <div className="kit-3d">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: HOME.toArray(), fov: 32, near: 0.1, far: 24 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <Scene {...props} assets={assets} />
      </Canvas>
    </div>
  );
}
