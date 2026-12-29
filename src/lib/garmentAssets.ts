import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/*
  Real garment assets for the kit studio.
  Models:  public/assets/models/jersey.glb, shorts.glb, socks.glb, tracksuit.glb
  Textures: public/assets/textures/fabric-weave.png, rib-knit.png
  The studio applies colours, patterns, names and numbers to these meshes live.
*/

export type GarmentGeometryMap = Record<string, THREE.BufferGeometry>;

export type GarmentAssets = {
  geometries: GarmentGeometryMap;
  weave: THREE.Texture;
  rib: THREE.Texture;
};

const MODEL_URLS = [
  '/assets/models/jersey.glb',
  '/assets/models/shorts.glb',
  '/assets/models/socks.glb',
  '/assets/models/tracksuit.glb',
];
const TEXTURE_URLS = {
  weave: '/assets/textures/fabric-weave.png',
  rib: '/assets/textures/rib-knit.png',
};

let cache: Promise<GarmentAssets> | null = null;

export function loadGarmentAssets(): Promise<GarmentAssets> {
  if (!cache) {
    cache = (async () => {
      const gltfLoader = new GLTFLoader();
      const textureLoader = new THREE.TextureLoader();
      const geometries: GarmentGeometryMap = {};

      await Promise.all(
        MODEL_URLS.map(async (url) => {
          const gltf = await gltfLoader.loadAsync(url);
          gltf.scene.updateMatrixWorld(true);
          gltf.scene.traverse((object) => {
            const mesh = object as THREE.Mesh;
            if (mesh.isMesh && mesh.name) geometries[mesh.name] = mesh.geometry;
          });
        }),
      );

      const [weave, rib] = await Promise.all([
        textureLoader.loadAsync(TEXTURE_URLS.weave),
        textureLoader.loadAsync(TEXTURE_URLS.rib),
      ]);
      for (const texture of [weave, rib]) {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 4;
        texture.needsUpdate = true;
      }

      return { geometries, weave, rib };
    })().catch((error) => {
      cache = null;
      throw error;
    });
  }
  return cache;
}
