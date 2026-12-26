import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  buildCuff,
  buildHemBand,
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
  createWeaveTexture,
} from '@/lib/garment';
import { getFont, getKitStyle, type KitConfig, type ZoneKey } from '@/lib/studio';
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
const FRONT_U = 0.25;
const BACK_U = 0.75;
const CIRCUMFERENCE = 3.5;
const GARMENT_HEIGHT = 1.92;

/* v span that keeps the printed image in proportion on the curved surface. */
function vSpanFor(uSpan: number, aspect: number) {
  return (uSpan * CIRCUMFERENCE) / Math.max(0.15, aspect) / GARMENT_HEIGHT;
}

export type StudioView = 'front' | 'side' | 'back';

type Props = {
  config: KitConfig;
  view: StudioView;
  zoom: number;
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
  resetToken,
}: {
  view: StudioView;
  zoom: number;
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
    easing: 0,
  });

  useEffect(() => {
    const home = view === 'back' ? HOME_BACK : view === 'side' ? HOME_SIDE : HOME;
    const state = motion.current;
    const distanceScale = 1 / zoom;
    state.azimuth = Math.atan2(camera.position.x, camera.position.z);
    state.radius = Math.hypot(camera.position.x, camera.position.z);
    state.height = camera.position.y;
    state.targetAzimuth = Math.atan2(home.x, home.z);
    state.targetRadius = Math.hypot(home.x, home.z) * distanceScale;
    state.targetHeight = home.y * distanceScale;
    /* Turn the short way round, never through the garment. */
    let delta = state.targetAzimuth - state.azimuth;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    state.targetAzimuth = state.azimuth + delta;
    state.easing = 1;
  }, [view, zoom, resetToken, camera]);

  useFrame((_, delta) => {
    const state = motion.current;
    if (state.easing <= 0) return;
    state.easing = Math.max(0, state.easing - delta);
    const k = 1 - Math.exp(-7 * delta);
    state.azimuth += (state.targetAzimuth - state.azimuth) * k;
    state.radius += (state.targetRadius - state.radius) * k;
    state.height += (state.targetHeight - state.height) * k;
    camera.position.set(
      Math.sin(state.azimuth) * state.radius,
      state.height,
      Math.cos(state.azimuth) * state.radius,
    );
    camera.lookAt(0, 0, 0);
    controls.current?.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={[0, 0, 0]}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.9}
      zoomSpeed={0.8}
      minDistance={2.2}
      maxDistance={6.4}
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
}: Omit<Props, 'view' | 'zoom' | 'resetToken'>) {
  const long = getKitStyle(config.kitStyleId).sleeve === 'long';
  const font = getFont(config.font);

  const torsoGeometry = useMemo(() => buildTorso(), []);
  const yokeGeometry = useMemo(() => buildYoke(), []);
  const sideLeftGeometry = useMemo(() => buildSidePanel(0, 0.035), []);
  const sideRightGeometry = useMemo(() => buildSidePanel(0.465, 0.535), []);
  const sideSeamGeometry = useMemo(() => buildSidePanel(0.965, 1), []);
  const sleeveGeometry = useMemo(
    () => [buildSleeve(-1, long), buildSleeve(1, long)],
    [long],
  );
  const cuffGeometry = useMemo(() => [buildCuff(-1, long), buildCuff(1, long)], [long]);
  const sleeveCapGeometry = useMemo(
    () => [buildSleeveCap(-1, long), buildSleeveCap(1, long)],
    [long],
  );
  const collarGeometry = useMemo(
    () => new THREE.TubeGeometry(collarCurve(), 120, 0.028, 10, true),
    [],
  );

  /* Manufactured details: hem band, hem stitch, shoulder seam, side seams, armhole and cuff seams. */
  const hemBandGeometry = useMemo(() => buildHemBand(), []);
  const hemStitchGeometry = useMemo(() => buildTorsoRingSeam(0.044, 0.009, 0.006), []);
  const hemStitchUpperGeometry = useMemo(() => buildTorsoRingSeam(0.062, 0.0085, 0.0045), []);
  const yokeSeamGeometry = useMemo(() => buildYokeSeam(), []);
  const sideStitchGeometry = useMemo(
    () => [buildTorsoVerticalSeam(0, 0.03, 0.985, 0.008, 0.005), buildTorsoVerticalSeam(0.5, 0.03, 0.985, 0.008, 0.005)],
    [],
  );
  const armholeSeamGeometry = useMemo(
    () => [buildSleeveSeamRing(-1, long, 0.18, 0.005), buildSleeveSeamRing(1, long, 0.18, 0.005)],
    [long],
  );
  const cuffSeamGeometry = useMemo(
    () => [buildSleeveSeamRing(-1, long, 0.895, 0.005), buildSleeveSeamRing(1, long, 0.895, 0.005)],
    [long],
  );

  const bodyTexture = useMemo(
    () => createBodyTexture(config),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.body, config.secondary, config.pattern, config.patternIntensity],
  );
  const weaveTexture = useMemo(() => createWeaveTexture(), []);

  useEffect(() => () => bodyTexture.dispose(), [bodyTexture]);
  useEffect(() => () => weaveTexture.dispose(), [weaveTexture]);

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
        <meshStandardMaterial
          map={bodyTexture}
          bumpMap={weaveTexture}
          bumpScale={0.005}
          roughness={0.78}
          metalness={0.02}
          side={THREE.DoubleSide}
          emissive="#ffffff"
          emissiveIntensity={bodyHighlight}
        />
      </mesh>

      {/* Shoulder yoke */}
      <mesh geometry={yokeGeometry} castShadow receiveShadow onClick={pick('shoulders')} {...hover}>
        <meshStandardMaterial
          color={config.shoulders}
          bumpMap={weaveTexture}
          bumpScale={0.004}
          roughness={0.76}
          metalness={0.02}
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
          <meshStandardMaterial
            color={config.sidePanel}
            bumpMap={weaveTexture}
            bumpScale={0.004}
            roughness={0.8}
            metalness={0.02}
            side={THREE.DoubleSide}
            emissive="#ffffff"
            emissiveIntensity={sideHighlight}
          />
        </mesh>
      ))}

      {/* Hem band and hem stitch */}
      <mesh geometry={hemBandGeometry} castShadow receiveShadow onClick={pick('body')} {...hover}>
        <meshStandardMaterial
          color={config.body}
          bumpMap={weaveTexture}
          bumpScale={0.004}
          roughness={0.8}
          metalness={0.02}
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
          <meshStandardMaterial
            color={config.sleeves}
            bumpMap={weaveTexture}
            bumpScale={0.004}
            roughness={0.8}
            metalness={0.02}
            side={THREE.DoubleSide}
            emissive="#ffffff"
            emissiveIntensity={sleeveHighlight}
          />
        </mesh>
      ))}
      {cuffGeometry.map((geometry, index) => (
        <mesh key={`cuff-${index}`} geometry={geometry} castShadow onClick={pick('collar')} {...hover}>
          <meshStandardMaterial
            color={config.collar}
            roughness={0.74}
            metalness={0.02}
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
        <meshStandardMaterial
          color={config.collar}
          roughness={0.66}
          metalness={0.03}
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

function Scene(props: Props) {
  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#ffffff', '#171b21', 0.5]} />
      <directionalLight
        position={[3.4, 5, 4.2]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0008}
      />
      <directionalLight position={[-4, 2.4, 2.6]} intensity={0.75} color="#c3d6ff" />
      <directionalLight position={[0, 3.4, -4.6]} intensity={1.5} color="#ffffff" />
      <spotLight position={[0, -2.4, 2.4]} angle={0.8} penumbra={1} intensity={4} color="#ffe9c4" />

      <Jersey config={props.config} activeZone={props.activeZone} onZoneSelect={props.onZoneSelect} />

      <ContactShadows
        position={[0, -1.06, 0]}
        opacity={0.5}
        scale={6}
        blur={2.4}
        far={3}
        resolution={512}
        color="#000000"
        frames={1}
      />
      <CameraRig view={props.view} zoom={props.zoom} resetToken={props.resetToken ?? 0} />
    </>
  );
}

export function Jersey3D(props: Props) {
  const [supported] = useState(webglAvailable);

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

  return (
    <div className="kit-3d">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: HOME.toArray(), fov: 32, near: 0.1, far: 24 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
