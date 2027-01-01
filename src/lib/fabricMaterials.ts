import * as THREE from 'three';

/*
  Shared textile material system for the kit studio.
  Every garment part uses a real MeshPhysicalMaterial with its own fabric profile:
  matte cloth, rib knit, mesh ventilation, fleece, sock knit, reinforced sole and
  metal zipper hardware. Textures come from the real asset files in
  public/assets/textures.
*/

export type SportswearTextureMaps = {
  color?: THREE.Texture;
  normal?: THREE.Texture;
  roughness?: THREE.Texture;
  ao?: THREE.Texture;
};

function prepareTexture(texture: THREE.Texture | undefined, isColorMap = false): THREE.Texture | null {
  if (!texture) return null;
  const mapped = texture.clone();
  mapped.wrapS = THREE.RepeatWrapping;
  mapped.wrapT = THREE.RepeatWrapping;
  mapped.anisotropy = 8;
  mapped.colorSpace = isColorMap ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  mapped.needsUpdate = true;
  return mapped;
}

export function createSportswearFabricMaterial(
  maps: SportswearTextureMaps = {},
  profile: Partial<THREE.MeshPhysicalMaterialParameters> = {},
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: prepareTexture(maps.color, true),
    normalMap: prepareTexture(maps.normal),
    roughnessMap: prepareTexture(maps.roughness),
    aoMap: prepareTexture(maps.ao),
    roughness: 0.84,
    metalness: 0.0,
    // Keep fabric textile-like rather than plastic-like: no clearcoat gloss.
    clearcoat: 0,
    clearcoatRoughness: 0.95,
    normalScale: new THREE.Vector2(0.55, 0.55),
    side: THREE.FrontSide,
    ...profile,
  });
}

/* One profile per garment part. Spread into meshPhysicalMaterial in the scene. */
export const FABRIC = {
  /* Jersey, shorts and tracksuit cloth share one polyester base, so the same
     scene light gives them the same brightness. */
  jersey: {
    roughness: 0.88,
    metalness: 0,
    sheen: 0.28,
    sheenRoughness: 0.8,
    sheenColor: '#ffffff',
    clearcoat: 0,
    envMapIntensity: 0.42,
  },
  mesh: {
    roughness: 0.93,
    metalness: 0,
    sheen: 0.22,
    sheenRoughness: 0.9,
    sheenColor: '#ffffff',
    clearcoat: 0,
    envMapIntensity: 0.42,
  },
  rib: {
    roughness: 0.9,
    metalness: 0,
    sheen: 0.42,
    sheenRoughness: 0.78,
    sheenColor: '#ffffff',
    clearcoat: 0,
    envMapIntensity: 0.4,
  },
  shorts: {
    roughness: 0.88,
    metalness: 0,
    sheen: 0.28,
    sheenRoughness: 0.8,
    sheenColor: '#ffffff',
    clearcoat: 0,
    envMapIntensity: 0.42,
  },
  tracksuit: {
    roughness: 0.88,
    metalness: 0,
    sheen: 0.28,
    sheenRoughness: 0.8,
    sheenColor: '#ffffff',
    clearcoat: 0,
    envMapIntensity: 0.42,
  },
  knit: {
    roughness: 0.92,
    metalness: 0,
    sheen: 0.36,
    sheenRoughness: 0.86,
    sheenColor: '#ffffff',
    clearcoat: 0,
    envMapIntensity: 0.4,
  },
  sole: {
    roughness: 0.96,
    metalness: 0,
    sheen: 0.2,
    sheenRoughness: 0.95,
    sheenColor: '#ffffff',
    clearcoat: 0,
    envMapIntensity: 0.24,
  },
  hardware: {
    roughness: 0.34,
    metalness: 0.72,
    clearcoat: 0.24,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.9,
  },
} as const;
