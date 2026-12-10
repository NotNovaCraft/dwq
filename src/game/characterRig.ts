import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CHAR_HEIGHT, SPECIES_EARS } from './data';
import {
  buildHairGroup,
  populateAccessoryGroups,
  renderBodyClothingTexture,
} from './customization';
import type {
  CharacterBones,
  CharacterCustomization,
  CharacterEntry,
  CharacterTemplate,
  Species,
} from './types';
import {
  createBlobShadow,
  getSmoothCharacterGradientMap,
  toonMat,
} from './world';

const UP = new THREE.Vector3(0, 1, 0);

function damp(current: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function buildFallbackFurry(
  fur: number,
  belly: number,
  _cloth: number,
  _hat: number | null,
  species: Species,
): THREE.Group {
  const g = new THREE.Group();
  const ear = SPECIES_EARS[species];
  const addPart = (
    geo: THREE.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const m = new THREE.Mesh(geo, toonMat(c));
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  addPart(new THREE.CylinderGeometry(0.42, 0.52, 1.1, 10), fur, 0, 1, 0);
  [-0.2, 0.2].forEach((x) => addPart(new THREE.BoxGeometry(0.24, 0.5, 0.28), fur, x, 0.25, 0));
  [-0.58, 0.58].forEach((x) => addPart(new THREE.BoxGeometry(0.17, 0.7, 0.17), fur, x, 1.05, 0));
  addPart(new THREE.SphereGeometry(0.42, 14, 12), fur, 0, 1.95, 0);
  addPart(new THREE.BoxGeometry(0.28, 0.22, ear[2]), belly, 0, 1.86, 0.4 + ear[2] / 3);
  addPart(new THREE.SphereGeometry(0.07, 8, 8), 0x111111, 0, 1.92, 0.42 + ear[2] * 0.75);
  [-0.16, 0.16].forEach((x) => {
    addPart(new THREE.SphereGeometry(0.06, 8, 8), 0x111111, x, 2.03, 0.36);
    addPart(new THREE.ConeGeometry(ear[0], ear[1], 6), fur, x * 1.5, 2.3 + ear[1] / 2, 0);
  });
  const tail = addPart(
    new THREE.SphereGeometry(0.3, 10, 8),
    species === 'fox' || species === 'wolf' ? fur : belly,
    0,
    0.9,
    -0.55,
  );
  tail.scale.set(0.8, 0.8, 1.4);
  return g;
}

export function createCharacterEntry(
  fur: number,
  belly: number,
  cloth: number,
  hat: number | null,
  species: Species,
  scene: THREE.Scene,
  registry: CharacterEntry[],
): CharacterEntry {
  const root = new THREE.Group();
  const blobShadow = createBlobShadow(0.62);
  root.add(blobShadow);
  const fallback = buildFallbackFurry(fur, belly, cloth, hat, species);
  root.add(fallback);
  scene.add(root);

  const entry: CharacterEntry = {
    root,
    fallback,
    blobShadow,
    appearance: [fur, belly, cloth, hat],
    lastX: 0,
    lastZ: 0,
    phase: Math.random() * 6,
    moveBlend: 0,
    walkPhase: Math.random() * Math.PI * 2,
    tailPhase: Math.random() * Math.PI * 2,
    blinkTimer: 1.5 + Math.random() * 3.5,
    castElapsed: 99,
    fishState: 'idle',
    isTalking: false,
    talkBlend: 0,
    fishBlend: 0,
    baseInnerY: 0,
    baseEyeScaleZ: 1,
  };
  registry.push(entry);
  return entry;
}

const _parentQuat = new THREE.Quaternion();
const _parentInvQuat = new THREE.Quaternion();
const _deltaQuat = new THREE.Quaternion();

function rotateBoneAroundWorldAxis(
  bone: THREE.Object3D,
  worldAxis: THREE.Vector3,
  angle: number,
): void {
  if (!bone.parent || Math.abs(angle) < 1e-5) return;
  bone.parent.getWorldQuaternion(_parentQuat);
  _parentInvQuat.copy(_parentQuat).invert();
  _deltaQuat.setFromAxisAngle(worldAxis, angle);
  bone.quaternion
    .premultiply(_parentQuat)
    .premultiply(_deltaQuat)
    .premultiply(_parentInvQuat)
    .normalize();
}

export function loadCharacterTemplate(url = '/models/character.glb'): Promise<CharacterTemplate> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        try {
          const sc = gltf.scene;
          sc.updateMatrixWorld(true);

          const v = new THREE.Vector3();
          const a = new THREE.Vector3();

          const leftEyeBone = sc.getObjectByName('LeftEye_024');
          const rightEyeBone = sc.getObjectByName('RightEye_025');
          const eyesMesh = sc.getObjectByName('Object_148') as THREE.SkinnedMesh | undefined;

          let scaleToWorld = 0.001971566;
          if (leftEyeBone && eyesMesh && eyesMesh.isSkinnedMesh) {
            const eyeWorld = leftEyeBone.getWorldPosition(new THREE.Vector3());
            const pos = eyesMesh.geometry.attributes.position;
            const skinIdx = eyesMesh.geometry.attributes.skinIndex;
            const bi = eyesMesh.skeleton.bones.findIndex((b) => b.name === 'LeftEye_024');
            if (bi >= 0) {
              const avg = new THREE.Vector3();
              let count = 0;
              for (let i = 0; i < pos.count; i++) {
                if (skinIdx.getX(i) === bi) {
                  v.fromBufferAttribute(pos, i);
                  avg.add(v);
                  count++;
                }
              }
              if (count > 0 && Math.abs(avg.y / count) > 1e-6) {
                scaleToWorld = eyeWorld.y / (avg.y / count);
              }
            }
          }

          const skeletons = new Set<THREE.Skeleton>();
          const visibleMeshes: THREE.SkinnedMesh[] = [];

          sc.traverse((obj) => {
            const mesh = obj as THREE.SkinnedMesh;
            if (!mesh.isSkinnedMesh) return;
            skeletons.add(mesh.skeleton);
            if (/^Object_14[0134]$/.test(mesh.name)) {
              mesh.visible = false;
              return;
            }
            visibleMeshes.push(mesh);
          });

          visibleMeshes.forEach((mesh) => {
            const invMW = mesh.matrixWorld.clone().invert();
            const scaleMat = new THREE.Matrix4().makeScale(
              scaleToWorld,
              scaleToWorld,
              scaleToWorld,
            );
            const bake = new THREE.Matrix4().multiplyMatrices(invMW, scaleMat);
            mesh.geometry.applyMatrix4(bake);
            mesh.bind(mesh.skeleton, mesh.matrixWorld.clone());
          });

          skeletons.forEach((sk) => sk.calculateInverses());

          const lat = leftEyeBone && rightEyeBone
            ? leftEyeBone
                .getWorldPosition(a)
                .clone()
                .sub(rightEyeBone.getWorldPosition(v))
            : new THREE.Vector3(1, 0, 0);
          lat.y = 0;
          lat.normalize();

          const forwardAxis = new THREE.Vector3(-lat.z, 0, lat.x);
          const f = forwardAxis.clone();

          let mn = Infinity;
          let mx = -Infinity;
          let pf = -Infinity;
          let pb = Infinity;

          visibleMeshes.forEach((mesh) => {
            mesh.skeleton.update();
            const pos = mesh.geometry.attributes.position;
            for (let i = 0; i < pos.count; i++) {
              v.fromBufferAttribute(pos, i);
              mesh.applyBoneTransform(i, v).applyMatrix4(mesh.matrixWorld);
              mn = Math.min(mn, v.y);
              mx = Math.max(mx, v.y);
              const d = v.x * f.x + v.z * f.z;
              pf = Math.max(pf, d);
              pb = Math.min(pb, d);
            }
          });

          if (pf > -pb) f.negate();

          const bodyMesh =
            (sc.getObjectByName('Object_146') as THREE.SkinnedMesh | undefined) || visibleMeshes[0];
          const torsoBoneSet = new Set(
            ['spine_02', 'Hips_014', 'Chest_015']
              .map((nm) => bodyMesh.skeleton.bones.findIndex((b) => b.name === nm))
              .filter((idx) => idx >= 0),
          );

          let x0 = Infinity;
          let x1 = -Infinity;
          let z0 = Infinity;
          let z1 = -Infinity;
          const bPos = bodyMesh.geometry.attributes.position;
          const bSkinIdx = bodyMesh.geometry.attributes.skinIndex;
          for (let i = 0; i < bPos.count; i++) {
            if (torsoBoneSet.size === 0 || torsoBoneSet.has(bSkinIdx.getX(i))) {
              v.fromBufferAttribute(bPos, i);
              bodyMesh.applyBoneTransform(i, v).applyMatrix4(bodyMesh.matrixWorld);
              x0 = Math.min(x0, v.x);
              x1 = Math.max(x1, v.x);
              z0 = Math.min(z0, v.z);
              z1 = Math.max(z1, v.z);
            }
          }

          const height = mx - mn;
          const cX = (x0 + x1) / 2;
          const cZ = (z0 + z1) / 2;

          // Generate continuous anatomical Front/Back + Tail + Pure White Eye Sclera UV map on Object_146
          if (bodyMesh && bodyMesh.geometry) {
            const nonIndexed = bodyMesh.geometry.toNonIndexed();
            bodyMesh.geometry = nonIndexed;
            const niPos = nonIndexed.attributes.position;
            const niSkinIdx = nonIndexed.attributes.skinIndex;
            const uvArr = new Float32Array(niPos.count * 2);
            const tailBoneSet = new Set(
              bodyMesh.skeleton.bones
                .map((b, idx) => (/^Tail/i.test(b.name) && b.name !== 'TailRoot_03' ? idx : -1))
                .filter((idx) => idx >= 0),
            );
            const lePos = leftEyeBone ? leftEyeBone.getWorldPosition(new THREE.Vector3()) : null;
            const rePos = rightEyeBone ? rightEyeBone.getWorldPosition(new THREE.Vector3()) : null;
            const worldVerts: THREE.Vector3[] = new Array(niPos.count);
            for (let i = 0; i < niPos.count; i++) {
              const wv = new THREE.Vector3().fromBufferAttribute(niPos, i);
              bodyMesh.applyBoneTransform(i, wv).applyMatrix4(bodyMesh.matrixWorld);
              worldVerts[i] = wv;
            }
            for (let i = 0; i < niPos.count; i += 3) {
              const isTailTri =
                tailBoneSet.has(niSkinIdx.getX(i)) ||
                tailBoneSet.has(niSkinIdx.getX(i + 1)) ||
                tailBoneSet.has(niSkinIdx.getX(i + 2));
              if (isTailTri) {
                for (let k = 0; k < 3; k++) {
                  uvArr[(i + k) * 2] = 0.94;
                  uvArr[(i + k) * 2 + 1] = 0.94;
                }
                continue;
              }
              let avgX = 0;
              let avgY = 0;
              let avgZ = 0;
              for (let k = 0; k < 3; k++) {
                const wv = worldVerts[i + k];
                avgX += wv.x;
                avgY += wv.y;
                avgZ += wv.z;
              }
              avgX /= 3;
              avgY /= 3;
              avgZ /= 3;
              const avgVz = (avgX - cX) * f.x + (avgZ - cZ) * f.z;
              const isFront = avgVz >= -0.02 * height;

              // Check if triangle sits inside either eye socket (so eyes stay crisp pure white)
              let isEyeWhite = false;
              if (isFront && lePos && rePos) {
                for (const ep of [lePos, rePos]) {
                  const dxLat =
                    (avgX - ep.x) * lat.x + (avgZ - ep.z) * lat.z;
                  const dy = avgY - ep.y;
                  const rSq = (dxLat / 0.038) ** 2 + (dy / 0.029) ** 2;
                  if (rSq < 1.0 && avgVz > 0) {
                    isEyeWhite = true;
                    break;
                  }
                }
              }
              if (isEyeWhite) {
                for (let k = 0; k < 3; k++) {
                  uvArr[(i + k) * 2] = 0.025;
                  uvArr[(i + k) * 2 + 1] = 0.975;
                }
                continue;
              }

              for (let k = 0; k < 3; k++) {
                const wv = worldVerts[i + k];
                const vx = (wv.x - cX) * lat.x + (wv.z - cZ) * lat.z;
                const nx = THREE.MathUtils.clamp(vx / (height * 0.65), -0.49, 0.49);
                const ny = THREE.MathUtils.clamp((wv.y - mn) / height, 0.01, 0.99);
                uvArr[(i + k) * 2] = isFront ? 0.25 + nx * 0.44 : 0.75 + nx * 0.44;
                uvArr[(i + k) * 2 + 1] = ny;
              }
            }
            nonIndexed.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
            const { weldIds, weldCount } = buildWeldMap(niPos);
            computeSmoothWeldedNormals(nonIndexed, weldIds, weldCount);
          }

          resolve({
            scene: sc,
            scale: CHAR_HEIGHT / height,
            minY: mn,
            centerX: cX,
            centerZ: cZ,
            rotY: -Math.atan2(f.x, f.z),
            lat,
            forwardAxis,
          });
        } catch (err) {
          reject(err);
        }
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export function dressCharacter(entry: CharacterEntry, tpl: CharacterTemplate): void {
  const sc = SkeletonUtils.clone(tpl.scene) as THREE.Group;
  const [fur, belly] = entry.appearance;

  const inner = new THREE.Group();
  const piv = new THREE.Group();
  inner.add(sc);
  inner.scale.setScalar(tpl.scale);
  const baseInnerY = -tpl.minY * tpl.scale;
  inner.position.set(-tpl.centerX * tpl.scale, baseInnerY, -tpl.centerZ * tpl.scale);
  piv.add(inner);
  piv.rotation.y = tpl.rotY;

  let bodyMesh: THREE.SkinnedMesh | undefined;
  let bellyMesh: THREE.SkinnedMesh | undefined;

  sc.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (/^Object_14[0134]$/.test(mesh.name)) {
      mesh.visible = false;
      return;
    }
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    const origMat = mesh.material as THREE.MeshStandardMaterial;
    const color =
      origMat.name === 'Material'
        ? new THREE.Color(belly)
        : origMat.name === 'fur_2'
          ? new THREE.Color(fur)
          : origMat.color.clone();
    mesh.material = new THREE.MeshToonMaterial({
      color,
      gradientMap: getSmoothCharacterGradientMap(),
      name: origMat.name,
    });
    if (mesh.name === 'Object_146') bodyMesh = mesh as THREE.SkinnedMesh;
    else if (mesh.name === 'Object_147') bellyMesh = mesh as THREE.SkinnedMesh;
  });

  entry.bodyMesh = bodyMesh;
  entry.bellyMesh = bellyMesh;

  entry.root.remove(entry.fallback);
  entry.root.add(piv);
  entry.root.updateMatrixWorld(true);
  entry.inner = inner;
  entry.baseInnerY = baseInnerY;

  const getBone = (name: string) => sc.getObjectByName(name) || null;
  const q = inner.getWorldQuaternion(new THREE.Quaternion());
  const ax = tpl.forwardAxis.clone().applyQuaternion(q);

  const shoulderL = getBone('Shoulder_L_059');
  const shoulderR = getBone('Shoulder_R_078');
  if (shoulderL) rotateBoneAroundWorldAxis(shoulderL, ax, -1.25);
  if (shoulderR) rotateBoneAroundWorldAxis(shoulderR, ax, 1.25);

  const bones: CharacterBones = {
    spine: getBone('spine_02'),
    hips: getBone('Hips_014'),
    chest: getBone('Chest_015'),
    neck: getBone('Neck_016'),
    head: getBone('Head_017'),
    jaw: getBone('jaw_058'),
    earL: getBone('Ear_L_018'),
    earL2: getBone('Ear_L001_019'),
    earR: getBone('Ear_R_021'),
    earR2: getBone('Ear_R001_022'),
    eyeL: getBone('LeftEye_024'),
    eyeR: getBone('RightEye_025'),
    tailRoot: getBone('TailRoot_03'),
    tail: getBone('Tail_04'),
    tail2: getBone('Tail001_05'),
    tail3: getBone('Tail002_06'),
    tail4: getBone('Tail003_07'),
    popkaL: getBone('popka_097'),
    popkaR: getBone('popka001_098'),
    lL: getBone('Leg_L_08'),
    kL: getBone('Knee_L_09'),
    fL: getBone('Foot_L_010'),
    lR: getBone('Leg_R_011'),
    kR: getBone('Knee_R_012'),
    fR: getBone('Foot_R_013'),
    sL: shoulderL,
    aL: getBone('Arm_L_060'),
    eL: getBone('Elbow_L_061'),
    wL: getBone('Wrist_L_062'),
    sR: shoulderR,
    aR: getBone('Arm_R_079'),
    eR: getBone('Elbow_R_080'),
    wR: getBone('Wrist_R_081'),
  };

  const baseQuats: Partial<Record<keyof CharacterBones, THREE.Quaternion>> = {};
  const basePositions: Partial<Record<keyof CharacterBones, THREE.Vector3>> = {};
  (Object.keys(bones) as Array<keyof CharacterBones>).forEach((key) => {
    const bone = bones[key];
    if (bone) {
      baseQuats[key] = bone.quaternion.clone();
      basePositions[key] = bone.position.clone();
    }
  });
  entry.bones = bones;
  entry.baseQuats = baseQuats;
  entry.basePositions = basePositions;
  entry.baseEyeScaleZ = bones.eyeL ? bones.eyeL.scale.z : 1;
  entry.handRWorldPos = new THREE.Vector3();

  if (bones.head) {
    entry.hairGroup = new THREE.Group();
    entry.headAccGroup = new THREE.Group();
    bones.head.add(entry.hairGroup, entry.headAccGroup);
  }
  if (bones.neck) {
    entry.neckAccGroup = new THREE.Group();
    bones.neck.add(entry.neckAccGroup);
  }
  if (bones.chest) {
    entry.backAccGroup = new THREE.Group();
    bones.chest.add(entry.backAccGroup);
  }

  if (entry.customization) {
    applyCharacterCustomization(entry, entry.customization);
  }
}

function buildWeldMap(posAttr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): {
  weldIds: Int32Array;
  weldCount: number;
} {
  const count = posAttr.count;
  const weldIds = new Int32Array(count);
  const map = new Map<string, number>();
  let nextId = 0;
  for (let i = 0; i < count; i++) {
    const key = `${Math.round(posAttr.getX(i) * 2000)},${Math.round(
      posAttr.getY(i) * 2000,
    )},${Math.round(posAttr.getZ(i) * 2000)}`;
    let id = map.get(key);
    if (id === undefined) {
      id = nextId++;
      map.set(key, id);
    }
    weldIds[i] = id;
  }
  return { weldIds, weldCount: nextId };
}

function computeSmoothWeldedNormals(
  geometry: THREE.BufferGeometry,
  weldIds: Int32Array,
  weldCount: number,
): void {
  geometry.computeVertexNormals();
  const normAttr = geometry.attributes.normal as THREE.BufferAttribute;
  const sum = new Float32Array(weldCount * 3);
  const count = normAttr.count;
  for (let i = 0; i < count; i++) {
    const g = weldIds[i] * 3;
    sum[g] += normAttr.getX(i);
    sum[g + 1] += normAttr.getY(i);
    sum[g + 2] += normAttr.getZ(i);
  }
  for (let g = 0; g < weldCount; g++) {
    const idx = g * 3;
    const len = Math.hypot(sum[idx], sum[idx + 1], sum[idx + 2]);
    if (len > 1e-6) {
      sum[idx] /= len;
      sum[idx + 1] /= len;
      sum[idx + 2] /= len;
    } else {
      sum[idx + 1] = 1;
    }
  }
  for (let i = 0; i < count; i++) {
    const g = weldIds[i] * 3;
    normAttr.setXYZ(i, sum[g], sum[g + 1], sum[g + 2]);
  }
  normAttr.needsUpdate = true;
}

function smoothBell(t: number): number {
  if (Math.abs(t) >= 1) return 0;
  return 0.5 + 0.5 * Math.cos(Math.PI * t);
}

function smoothRamp(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

const _morphTmp = new THREE.Vector3();

function applySmoothBodyMorph(
  entry: CharacterEntry,
  custom: CharacterCustomization,
): void {
  const mesh = entry.bodyMesh;
  if (!mesh) return;

  if (
    !entry.baseBodyRestWorld ||
    !entry.bodyInvMW ||
    !entry.bodyMorphMask ||
    !entry.bodyWeldIds ||
    entry.bodyWeldCount === undefined
  ) {
    // Isolate geometry buffer for this customized character
    mesh.geometry = mesh.geometry.clone();
    const sc = entry.inner?.children[0] || mesh;
    sc.updateMatrixWorld(true);
    const modelMat = sc.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
    const invModelMat = modelMat.clone().invert();
    const posAttr = mesh.geometry.attributes.position as THREE.BufferAttribute;
    const siAttr = mesh.geometry.attributes.skinIndex as THREE.BufferAttribute;
    const restWorld = new Float32Array(posAttr.count * 3);
    const mask = new Uint8Array(posAttr.count);
    const skipBones = new Set(
      mesh.skeleton.bones
        .map((b, idx) =>
          /^Tail|Shoulder|Arm|Elbow|Wrist|Index|Middle|Ring|Little|Thumb|Ear|Eye|jaw|Head/i.test(
            b.name,
          )
            ? idx
            : -1,
        )
        .filter((idx) => idx >= 0),
    );
    const v = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(modelMat);
      restWorld[i * 3] = v.x;
      restWorld[i * 3 + 1] = v.y;
      restWorld[i * 3 + 2] = v.z;
      if (skipBones.has(siAttr.getX(i))) {
        mask[i] = 1;
      }
    }
    const { weldIds, weldCount } = buildWeldMap(posAttr);
    entry.baseBodyRestWorld = restWorld;
    entry.bodyMorphMask = mask;
    entry.bodyInvMW = invModelMat;
    entry.bodyWeldIds = weldIds;
    entry.bodyWeldCount = weldCount;
  }

  const posAttr = mesh.geometry.attributes.position as THREE.BufferAttribute;
  const rest = entry.baseBodyRestWorld;
  const mask = entry.bodyMorphMask;
  const invMW = entry.bodyInvMW;

  const aDelta = custom.assSize - 1;
  // Coordinated fullness: fuller rear gently fills upper thighs & hips smoothly
  const tDelta = custom.thighSize - 1 + Math.max(0, aDelta) * 0.28;
  const calfDelta = (custom.calfSize ?? 1) - 1;
  const bDelta = (custom.bellySize ?? 1) - 1;
  const wDelta = (custom.waistSize ?? 1) - 1;
  const cDelta = custom.chestSize - 1;

  for (let i = 0; i < posAttr.count; i++) {
    const bx = rest[i * 3];
    const by = rest[i * 3 + 1];
    const bz = rest[i * 3 + 2];

    if (mask[i]) {
      _morphTmp.set(bx, by, bz).applyMatrix4(invMW);
      posAttr.setXYZ(i, _morphTmp.x, _morphTmp.y, _morphTmp.z);
      continue;
    }

    let dx = 0;
    let dy = 0;
    let dz = 0;

    // 1. Smooth Rear & Hip Curve (spanning lower thigh -> glutes -> hips -> waist)
    if (Math.abs(aDelta) > 0.001) {
      const wY = smoothBell((by - 0.83) / 0.24);
      if (wY > 0) {
        const backW = smoothRamp(0.03, -0.15, bz);
        const sideW = smoothRamp(0.02, 0.2, Math.abs(bx));
        dz -= aDelta * 0.145 * wY * backW;
        dx += Math.sign(bx || 0) * aDelta * 0.062 * wY * sideW;
        dy -= aDelta * 0.02 * wY * backW;
      }
    }

    // 2. Smooth Thigh Volume (tapers smoothly toward knees & blends up into hips)
    if (Math.abs(tDelta) > 0.001 && Math.abs(bx) > 0.012 && Math.abs(bx) < 0.26) {
      const wThigh = smoothBell((by - 0.65) / 0.25);
      if (wThigh > 0) {
        const legCx = Math.sign(bx) * 0.105;
        const legCz = -0.02;
        dx += (bx - legCx) * tDelta * 0.48 * wThigh;
        dz += (bz - legCz) * tDelta * 0.48 * wThigh;
      }
    }

    // 3. Smooth Calf / Lower-Leg Volume (tapers into ankles & knees)
    if (Math.abs(calfDelta) > 0.001 && Math.abs(bx) > 0.012 && Math.abs(bx) < 0.26) {
      const wCalf = smoothBell((by - 0.29) / 0.2);
      if (wCalf > 0) {
        const legCx = Math.sign(bx) * 0.105;
        const legCz = -0.02;
        dx += (bx - legCx) * calfDelta * 0.46 * wCalf;
        dz += (bz - legCz) * calfDelta * 0.46 * wCalf;
      }
    }

    // 4. Smooth Waist Cinch / Widen
    if (Math.abs(wDelta) > 0.001 && Math.abs(bx) < 0.22) {
      const wWaist = smoothBell((by - 0.99) / 0.16);
      if (wWaist > 0) {
        dx += bx * wDelta * 0.45 * wWaist;
        dz += (bz + 0.02) * wDelta * 0.45 * wWaist;
      }
    }

    // 5. Smooth Rounded Belly / Tummy Curve (front projection + soft side wrap)
    if (Math.abs(bDelta) > 0.001 && Math.abs(bx) < 0.22) {
      const wBelly = smoothBell((by - 0.97) / 0.19);
      if (wBelly > 0) {
        const frontW = smoothRamp(-0.08, 0.075, bz);
        dz += bDelta * 0.115 * wBelly * frontW;
        dx += bx * bDelta * 0.26 * wBelly * (0.4 + 0.6 * frontW);
        dy -= bDelta * 0.016 * wBelly * frontW;
      }
    }

    // 6. Smooth Torso / Chest Expansion
    if (Math.abs(cDelta) > 0.001 && Math.abs(bx) < 0.175) {
      const wChest = smoothBell((by - 1.15) / 0.18);
      if (wChest > 0) {
        dx += bx * cDelta * 0.52 * wChest;
        dz += (bz + 0.02) * cDelta * 0.52 * wChest;
      }
    }

    _morphTmp.set(bx + dx, by + dy, bz + dz).applyMatrix4(invMW);
    posAttr.setXYZ(i, _morphTmp.x, _morphTmp.y, _morphTmp.z);
  }

  posAttr.needsUpdate = true;
  computeSmoothWeldedNormals(mesh.geometry, entry.bodyWeldIds, entry.bodyWeldCount);
}

export function applyCharacterCustomization(
  entry: CharacterEntry,
  custom: CharacterCustomization,
): void {
  entry.customization = { ...custom, hairColor: custom.furColor };
  entry.root.scale.setScalar(custom.height);

  if (entry.bodyMesh) {
    applySmoothBodyMorph(entry, custom);
    if (!entry.bodyCanvas) {
      entry.bodyCanvas = document.createElement('canvas');
      entry.bodyCanvas.width = 512;
      entry.bodyCanvas.height = 512;
      entry.bodyTexture = new THREE.CanvasTexture(entry.bodyCanvas);
      entry.bodyTexture.colorSpace = THREE.SRGBColorSpace;
      entry.bodyTexture.minFilter = THREE.LinearFilter;
      entry.bodyTexture.magFilter = THREE.LinearFilter;
    }
    renderBodyClothingTexture(entry.bodyCanvas, custom);
    if (entry.bodyTexture) {
      entry.bodyTexture.needsUpdate = true;
      const mat = entry.bodyMesh.material as THREE.MeshToonMaterial;
      mat.color.setHex(0xffffff);
      mat.map = entry.bodyTexture;
      mat.needsUpdate = true;
    }
  }

  if (entry.bellyMesh) {
    (entry.bellyMesh.material as THREE.MeshToonMaterial).color.set(custom.bellyColor);
  }

  if (entry.hairGroup && entry.bones?.head) {
    entry.bones.head.remove(entry.hairGroup);
    entry.hairGroup = buildHairGroup(custom.hairStyle, custom.furColor);
    entry.bones.head.add(entry.hairGroup);
  }

  if (entry.headAccGroup && entry.neckAccGroup && entry.backAccGroup) {
    populateAccessoryGroups(custom, entry.headAccGroup, entry.neckAccGroup, entry.backAccGroup);
  }
}

const _innerQuat = new THREE.Quaternion();
const _upAxis = new THREE.Vector3();
const _latAxis = new THREE.Vector3();
const _fwdAxis = new THREE.Vector3();

export function animateCharacters(
  registry: CharacterEntry[],
  tpl: CharacterTemplate | null,
  elapsedTime: number,
  dt: number,
): void {
  if (!tpl) return;
  const safeDt = Math.max(dt, 0.001);

  registry.forEach((c) => {
    if (!c.bones || !c.baseQuats || !c.inner || !c.root.visible) return;
    const b = c.bones;
    const bq = c.baseQuats;
    const bp = c.basePositions;
    const p = c.root.position;
    const ph = c.phase;

    // Smooth locomotion blend & continuous stride phase
    if (!c.hasPrevPos) {
      c.lastX = p.x;
      c.lastZ = p.z;
      c.hasPrevPos = true;
    }
    const speed = Math.hypot(p.x - c.lastX, p.z - c.lastZ) / safeDt;
    c.lastX = p.x;
    c.lastZ = p.z;

    const targetMove = THREE.MathUtils.clamp(speed / 3.8, 0, 1);
    c.moveBlend = damp(c.moveBlend, targetMove, 11, safeDt);
    c.walkPhase += safeDt * (3.2 + c.moveBlend * 7.8);

    const isFishing = c.fishState !== 'idle';
    c.fishBlend = damp(c.fishBlend, isFishing ? 1 : 0, 10, safeDt);
    c.talkBlend = damp(c.talkBlend, c.isTalking ? 1 : 0, 10, safeDt);
    if (c.fishState === 'cast') c.castElapsed += safeDt;
    else if (c.fishState === 'idle') c.castElapsed = 99;

    const mv = c.moveBlend;
    const idleW = 1 - mv;
    const wp = c.walkPhase;
    const t = elapsedTime;

    // Reset all animated bones to rest pose before layering procedural motion
    (Object.keys(b) as Array<keyof CharacterBones>).forEach((k) => {
      const bone = b[k];
      const baseQ = bq[k];
      const baseP = bp?.[k];
      if (bone && baseQ) bone.quaternion.copy(baseQ);
      if (bone && baseP) bone.position.copy(baseP);
    });

    // Apply coordinated skeletal adjustments for customized proportions
    let armHipSpread = 0;
    if (c.customization) {
      const cust = c.customization;
      const aDelta = cust.assSize - 1;
      const tDelta = cust.thighSize - 1;
      const cDelta = cust.chestSize - 1;

      // Keep tail root cleanly seated on back of pelvis as rear expands
      if (b.tailRoot && bp?.tailRoot && aDelta > 0) {
        b.tailRoot.position.z = bp.tailRoot.z - aDelta * 0.28;
      }

      // Gently widen leg stance so fuller thighs/hips stay separated
      const stanceWiden = Math.max(0, tDelta) * 0.065 + Math.max(0, aDelta) * 0.035;
      if (b.lL && bp?.lL) b.lL.position.x = bp.lL.x + stanceWiden;
      if (b.lR && bp?.lR) b.lR.position.x = bp.lR.x - stanceWiden;

      // Widen shoulder sockets & arm rest angle so hands clear fuller hips/thighs/chest
      const shoulderWiden = Math.max(0, cDelta) * 0.095 + Math.max(0, aDelta) * 0.03;
      if (b.sL && bp?.sL) b.sL.position.x = bp.sL.x + shoulderWiden;
      if (b.sR && bp?.sR) b.sR.position.x = bp.sR.x - shoulderWiden;
      armHipSpread =
        Math.max(0, aDelta) * 0.14 +
        Math.max(0, tDelta) * 0.11 +
        Math.max(0, cDelta) * 0.1;

      // Head, ear, and tail proportional scaling
      b.head?.scale.setScalar(cust.headSize);
      const earRel = cust.earSize / cust.headSize;
      b.earL?.scale.setScalar(earRel);
      b.earR?.scale.setScalar(earRel);
      b.tail?.scale.setScalar(cust.tailSize);
    }

    // Vertical body bounce (stride double-bounce + soft idle breathing)
    const strideBounce = Math.abs(Math.sin(wp)) * 0.085 * mv;
    const idleBreath = Math.sin(t * 2.1 + ph) * 0.014 * idleW;
    const biteShake = c.fishState === 'bite' ? Math.sin(t * 28) * 0.025 : 0;
    c.inner.position.y = c.baseInnerY + strideBounce + idleBreath + biteShake;
    if (c.blobShadow) {
      const lift = Math.max(0, c.inner.position.y - c.baseInnerY);
      c.blobShadow.scale.setScalar(1 - lift * 0.85);
    }

    c.root.updateMatrixWorld(true);
    c.inner.getWorldQuaternion(_innerQuat);
    _upAxis.copy(UP).applyQuaternion(_innerQuat).normalize();
    _latAxis.copy(tpl.lat).applyQuaternion(_innerQuat).normalize();
    _fwdAxis.copy(tpl.forwardAxis).applyQuaternion(_innerQuat).normalize();

    const applyRot = (bone: THREE.Object3D | null, axis: THREE.Vector3, angle: number) => {
      if (bone && Math.abs(angle) > 1e-4) rotateBoneAroundWorldAxis(bone, axis, angle);
    };

    // 1. Spine, Hips & Chest (forward lean, hip sway, contrapposto twist, breathing)
    const leanFwd = -0.07 * mv + (c.fishState === 'bite' || c.fishState === 'reel' ? 0.14 : 0);
    applyRot(b.spine, _latAxis, leanFwd);

    const hipSway = Math.cos(wp) * 0.065 * mv + Math.sin(t * 1.1 + ph) * 0.03 * idleW;
    const hipTwist = Math.sin(wp) * 0.09 * mv;
    applyRot(b.hips, _fwdAxis, hipSway);
    applyRot(b.hips, _upAxis, hipTwist);

    const chestTwist =
      -Math.sin(wp) * 0.13 * mv +
      Math.sin(t * 2.6 + ph) * 0.06 * c.talkBlend;
    const chestBreath = Math.sin(t * 2.1 + ph) * 0.035 * idleW;
    applyRot(b.chest, _upAxis, chestTwist);
    applyRot(b.chest, _latAxis, chestBreath);

    // 2. Two-bone Legs + Knees + Ankles
    const swingL = Math.sin(wp) * 0.56 * mv;
    const swingR = Math.sin(wp + Math.PI) * 0.56 * mv;
    // Knee bends backward (+) during forward swing & lift
    const kneeL = (Math.max(0, Math.cos(wp)) * 0.72 + 0.08) * mv + 0.06 * c.fishBlend;
    const kneeR = (Math.max(0, Math.cos(wp + Math.PI)) * 0.72 + 0.08) * mv + 0.06 * c.fishBlend;
    const footL = (-swingL * 0.35 - kneeL * 0.35) * mv;
    const footR = (-swingR * 0.35 - kneeR * 0.35) * mv;

    applyRot(b.lL, _latAxis, -swingL);
    applyRot(b.kL, _latAxis, kneeL);
    applyRot(b.fL, _latAxis, footL);

    applyRot(b.lR, _latAxis, -swingR);
    applyRot(b.kR, _latAxis, kneeR);
    applyRot(b.fR, _latAxis, footR);

    // 3. Arms & Elbows (walk counter-swing, idle breathing, fishing poses, talk gestures)
    let armLAngle = -swingR * 0.7 * mv - 0.06 * idleW;
    let elbowLAngle = -0.22 - Math.max(0, swingR) * 0.45 * mv;
    let shoulderLSpread = 0.05 * Math.sin(t * 2.1 + ph) * idleW + armHipSpread;

    let armRAngle = -swingL * 0.7 * mv - 0.06 * idleW;
    let elbowRAngle = -0.22 - Math.max(0, swingL) * 0.45 * mv;
    let shoulderRSpread = -0.05 * Math.sin(t * 2.1 + ph) * idleW - armHipSpread;

    if (c.talkBlend > 0.01) {
      const tw = c.talkBlend;
      const g1 = Math.sin(t * 4.5 + ph);
      const g2 = Math.cos(t * 3.2 + ph);
      armLAngle = THREE.MathUtils.lerp(armLAngle, -0.35 + g1 * 0.18, tw);
      elbowLAngle = THREE.MathUtils.lerp(elbowLAngle, -0.75 + g2 * 0.22, tw);
      armRAngle = THREE.MathUtils.lerp(armRAngle, -0.3 + g2 * 0.16, tw);
      elbowRAngle = THREE.MathUtils.lerp(elbowRAngle, -0.68 - g1 * 0.2, tw);
    }

    if (c.fishBlend > 0.01) {
      const fw = c.fishBlend;
      let targetArmR = -0.72 + Math.sin(t * 2.2) * 0.04;
      let targetElbowR = -0.42;
      let targetArmL = -0.25 + Math.sin(t * 2.0) * 0.03;
      let targetElbowL = -0.45;

      if (c.fishState === 'cast' && c.castElapsed < 0.55) {
        // Quick wind-up back then whip forward
        const pCast = c.castElapsed / 0.55;
        if (pCast < 0.38) {
          const u = pCast / 0.38;
          targetArmR = THREE.MathUtils.lerp(-0.4, 0.75, u);
          targetElbowR = THREE.MathUtils.lerp(-0.4, -0.95, u);
        } else {
          const u = (pCast - 0.38) / 0.62;
          const snap = 1 - Math.pow(1 - u, 3);
          targetArmR = THREE.MathUtils.lerp(0.75, -0.72, snap);
          targetElbowR = THREE.MathUtils.lerp(-0.95, -0.42, snap);
        }
      } else if (c.fishState === 'bite') {
        targetArmR = -1.05 + Math.sin(t * 30) * 0.14;
        targetElbowR = -0.82;
        targetArmL = -0.55;
        targetElbowL = -0.75;
      } else if (c.fishState === 'reel') {
        targetArmR = -0.95 + Math.sin(t * 14) * 0.12;
        targetElbowR = -0.88;
        targetArmL = -0.68 + Math.sin(t * 16) * 0.22;
        targetElbowL = -0.85 + Math.cos(t * 16) * 0.26;
      }

      armRAngle = THREE.MathUtils.lerp(armRAngle, targetArmR, fw);
      elbowRAngle = THREE.MathUtils.lerp(elbowRAngle, targetElbowR, fw);
      armLAngle = THREE.MathUtils.lerp(armLAngle, targetArmL, fw);
      elbowLAngle = THREE.MathUtils.lerp(elbowLAngle, targetElbowL, fw);
    }

    applyRot(b.sL, _fwdAxis, shoulderLSpread);
    applyRot(b.aL, _latAxis, armLAngle);
    applyRot(b.eL, _latAxis, elbowLAngle);

    applyRot(b.sR, _fwdAxis, shoulderRSpread);
    applyRot(b.aR, _latAxis, armRAngle);
    applyRot(b.eR, _latAxis, elbowRAngle);

    // 4. Head, Jaw & Secondary Ear Bounce / Flicks
    const headYaw =
      Math.sin(t * 0.65 + ph) * 0.09 * idleW +
      Math.sin(t * 1.9 + ph) * 0.05 * c.talkBlend;
    const headPitch =
      Math.sin(t * 1.4 + ph) * 0.04 * idleW +
      Math.sin(wp * 2) * 0.03 * mv +
      (c.fishState === 'bite' ? -0.14 : 0) +
      Math.sin(t * 4.2 + ph) * 0.05 * c.talkBlend;
    const headTilt =
      Math.sin(t * 0.9 + ph) * 0.035 * idleW +
      0.08 * c.talkBlend;

    applyRot(b.head, _upAxis, headYaw);
    applyRot(b.head, _latAxis, headPitch);
    applyRot(b.head, _fwdAxis, headTilt);

    if (c.talkBlend > 0.05 && b.jaw) {
      const mouthOpen = Math.max(0, Math.sin(t * 11 + ph)) * 0.18 * c.talkBlend;
      applyRot(b.jaw, _latAxis, mouthOpen);
    }

    // Ear bounce & occasional perk/twitch
    const earTwitch = Math.pow(Math.max(0, Math.sin(t * 1.15 + ph * 2.7)), 22) * 0.32;
    const earBounce = Math.sin(wp * 2 - 0.8) * 0.1 * mv;
    const earAlert = c.fishState === 'bite' ? -0.22 : 0;
    const earIdle = Math.sin(t * 1.8 + ph) * 0.04 * idleW;

    applyRot(b.earL, _fwdAxis, earTwitch + earBounce * 0.6 + earIdle);
    applyRot(b.earL, _latAxis, earBounce + earAlert);
    applyRot(b.earL2, _latAxis, earBounce * 0.8);

    applyRot(b.earR, _fwdAxis, -earTwitch * 0.5 - earBounce * 0.6 - earIdle);
    applyRot(b.earR, _latAxis, earBounce + earAlert);
    applyRot(b.earR2, _latAxis, earBounce * 0.8);

    // 5. Eye Blinking
    c.blinkTimer -= safeDt;
    if (c.blinkTimer <= -0.14) {
      c.blinkTimer = 2.6 + Math.random() * 3.4;
    }
    const isBlinking = c.blinkTimer < 0;
    const eyeScaleZ = isBlinking ? c.baseEyeScaleZ * 0.12 : c.baseEyeScaleZ;
    if (b.eyeL) b.eyeL.scale.z = eyeScaleZ;
    if (b.eyeR) b.eyeR.scale.z = eyeScaleZ;

    // 6. 4-Segment Travelling-Wave Tail Wag (continuously integrated phase)
    const wagFreq =
      2.4 +
      mv * 2.8 +
      c.talkBlend * 2.0 +
      (c.fishState === 'bite' || c.fishState === 'reel' ? 4.2 : 0);
    c.tailPhase = (c.tailPhase + safeDt * wagFreq) % (Math.PI * 200);

    const wagAmp =
      0.18 +
      mv * 0.12 +
      c.talkBlend * 0.14 +
      (c.fishState === 'bite' || c.fishState === 'reel' ? 0.2 : 0);

    const tp = c.tailPhase;
    const w1 = Math.sin(tp) * wagAmp * 0.65;
    const w2 = Math.sin(tp - 0.55) * wagAmp * 0.85;
    const w3 = Math.sin(tp - 1.1) * wagAmp * 1.0;
    const w4 = Math.sin(tp - 1.65) * wagAmp * 1.1;
    const tailLift =
      Math.sin(tp * 2) * 0.045 + mv * 0.1 + (c.fishState === 'bite' ? 0.22 : 0);

    applyRot(b.tail, _upAxis, w1);
    applyRot(b.tail, _latAxis, tailLift);
    applyRot(b.tail2, _upAxis, w2);
    applyRot(b.tail3, _upAxis, w3);
    applyRot(b.tail4, _upAxis, w4);

    // Update right-paw world position for fishing rod alignment
    if (b.wR && c.handRWorldPos) {
      c.root.updateMatrixWorld(true);
      b.wR.getWorldPosition(c.handRWorldPos);
    }
  });
}
