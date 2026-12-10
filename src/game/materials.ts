import * as THREE from 'three';
import {
  createBlobShadowTexture,
  createSmoothCharacterGradientMap,
  createToonGradientMap,
} from './textures';

let sharedGradientMap: THREE.DataTexture | null = null;
let sharedSmoothCharMap: THREE.DataTexture | null = null;
let sharedBlobTex: THREE.CanvasTexture | null = null;

export function getToonGradientMap(): THREE.DataTexture {
  if (!sharedGradientMap) sharedGradientMap = createToonGradientMap();
  return sharedGradientMap;
}

export function getSmoothCharacterGradientMap(): THREE.DataTexture {
  if (!sharedSmoothCharMap) sharedSmoothCharMap = createSmoothCharacterGradientMap();
  return sharedSmoothCharMap;
}

export function getBlobShadowTexture(): THREE.CanvasTexture {
  if (!sharedBlobTex) sharedBlobTex = createBlobShadowTexture();
  return sharedBlobTex;
}

export function toonMat(
  color: number,
  options: {
    map?: THREE.Texture;
    emissive?: number;
    emissiveIntensity?: number;
  } = {},
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
    map: options.map ?? null,
    emissive:
      options.emissive !== undefined
        ? new THREE.Color(options.emissive)
        : new THREE.Color(0x000000),
    emissiveIntensity: options.emissiveIntensity ?? 0,
  });
}

export function smoothCharMat(color: number, name?: string): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getSmoothCharacterGradientMap(),
    name,
  });
}

export function addBox(
  w: number,
  h: number,
  d: number,
  color: number,
  x: number,
  y: number,
  z: number,
  parent: THREE.Object3D,
  options: { map?: THREE.Texture; castShadow?: boolean; receiveShadow?: boolean } = {},
): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    toonMat(color, { map: options.map }),
  );
  m.position.set(x, y, z);
  m.castShadow = options.castShadow ?? true;
  m.receiveShadow = options.receiveShadow ?? true;
  parent.add(m);
  return m;
}

export function createBlobShadow(radius = 0.7): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: getBlobShadowTexture(),
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  return mesh;
}
