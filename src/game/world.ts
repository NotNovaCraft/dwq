import * as THREE from 'three';
import {
  buildBakery,
  buildBlacksmith,
  buildGeneralStore,
  buildHomesteadExtras,
  buildLampPost,
  buildNpcHouse,
  buildSaloon,
  buildTownHall,
  buildTownPlaza,
  buildTree,
  buildWindmill,
  buildWishingWell,
  type TownBuildContext,
} from './buildings';
import { addBox, createBlobShadow, toonMat } from './materials';
import {
  createGrassTexture,
  createPathTexture,
  createRoofTileTexture,
  createSandTexture,
  createStoneTexture,
  createWaterTexture,
  createWoodPlankTexture,
} from './textures';
import type { BoxCollider, DecorName, DoorPortal, OutdoorInteractable } from './types';

export {
  addBox,
  createBlobShadow,
  getBlobShadowTexture,
  getSmoothCharacterGradientMap,
  getToonGradientMap,
  toonMat,
} from './materials';

export interface WorldHandle {
  update: (elapsed: number, daylight: number) => void;
  colliders: BoxCollider[];
  doors: DoorPortal[];
  interactables: OutdoorInteractable[];
}

export function buildHarborWorld(scene: THREE.Object3D): WorldHandle {
  const grassTex = createGrassTexture(36, 18);
  const sandTex = createSandTexture(34, 2);
  const pathTex = createPathTexture(2, 6);
  const dockPlankTex = createWoodPlankTexture('#a97342', '#704620', '#c48d57', 1, 5);
  const woodCrateTex = createWoodPlankTexture('#bd8844', '#7a5121', '#d19c58', 1, 1);
  const roofTex = createRoofTileTexture(4, 3);
  const stoneTex = createStoneTexture(3, 6);
  const waterTex = createWaterTexture(36, 28);

  const colliders: BoxCollider[] = [];
  const nightGlowMats: THREE.MeshStandardMaterial[] = [];
  const smokePuffs: TownBuildContext['smokePuffs'] = [];
  const updaters: TownBuildContext['updaters'] = [];
  const ctx: TownBuildContext = {
    scene,
    colliders,
    nightGlowMats,
    smokePuffs,
    updaters,
  };

  // 1. Expanded Meadow Island (144 x 71.5, x in [-72,72], z in [-64, 7.5])
  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(144, 1, 71.5),
    toonMat(0xffffff, { map: grassTex }),
  );
  ground.position.set(0, -0.5, -28.25);
  ground.receiveShadow = true;
  scene.add(ground);

  // Sandy South Beach Strip (z in [7.0, 10.6]) + Island Rim Edges
  const sand = new THREE.Mesh(
    new THREE.BoxGeometry(144, 1, 3.6),
    toonMat(0xffffff, { map: sandTex }),
  );
  sand.position.set(0, -0.54, 8.8);
  sand.receiveShadow = true;
  scene.add(sand);
  addBox(144, 0.14, 0.35, 0xd4cbb8, 0, 0.03, 7.1, scene, { castShadow: false });

  // East, West & North sandy/rocky island perimeter
  addBox(3.0, 0.9, 75, 0xe8cf96, -73.2, -0.58, -27, scene, { castShadow: false });
  addBox(3.0, 0.9, 75, 0xe8cf96, 73.2, -0.58, -27, scene, { castShadow: false });
  addBox(149, 0.9, 3.2, 0xe8cf96, 0, -0.58, -65.4, scene, { castShadow: false });

  // 2. Cobblestone Roads connecting Harbor, Farm, Plaza, Saloon & NPC Houses
  const addPath = (w: number, d: number, x: number, z: number, rx = 1, ry = 4) => {
    const tex = pathTex.clone();
    tex.repeat.set(rx, ry);
    tex.needsUpdate = true;
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      toonMat(0xffffff, { map: tex }),
    );
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, 0.015, z);
    p.receiveShadow = true;
    scene.add(p);
  };
  addPath(2.4, 22.5, 0, -3.8, 1, 8); // Main Avenue (Dock -> Town Plaza)
  addPath(98, 2.0, 5, 4.6, 36, 1); // Coastal Promenade (West Pier -> Lighthouse)
  addPath(90, 2.2, 4, -36, 32, 1); // North Town Lane (Windmill/Hazel -> Town Hall -> Saloon -> Forge)
  addPath(2.2, 41, 22, -15.5, 1, 14); // East Market Street (Promenade -> Store -> Bakery -> North Lane)
  addPath(2.2, 41, -26, -15.5, 1, 14); // West Homestead Lane (Promenade -> Brock/Player -> Hazel -> North Lane)
  addPath(2.0, 14.5, -15, -2.0, 1, 5); // Player cottage front walk
  addPath(11, 1.8, -20.5, 4.6, 4, 1); // Player yard to Coastal Promenade
  addPath(11, 1.8, -32, -7, 4, 1); // Brock's porch walk
  addPath(11, 1.8, -32, -26, 4, 1); // Hazel's porch walk
  addPath(7, 1.8, 25.5, -8, 3, 1); // General Store walk
  addPath(7, 1.8, 25.5, -23, 3, 1); // Bakery walk
  addPath(2.0, 10.5, 48, -31, 1, 4); // Blacksmith to North Lane
  addPath(2.0, 9.0, 47, 0.2, 1, 3); // Vix's house to Coastal Promenade
  addPath(6.0, 2.0, 56, -8, 2, 1); // Sorrel's boathouse walk
  addPath(2.0, 6.0, 59, -4.5, 1, 2); // Sorrel's south path to promenade
  addPath(2.0, 9.0, -46, -40.5, 1, 3); // Windmill path

  // 3. Ocean Water Surrounding the Island + Pulsing Shoreline Foam
  const waterMat = toonMat(0xffffff, { map: waterTex });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 320), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.36, -10);
  water.receiveShadow = true;
  scene.add(water);

  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xeaf8ff,
    transparent: true,
    opacity: 0.72,
  });
  const shoreFoam = new THREE.Mesh(new THREE.PlaneGeometry(144, 0.55), foamMat);
  shoreFoam.rotation.x = -Math.PI / 2;
  shoreFoam.position.set(0, -0.33, 10.45);
  scene.add(shoreFoam);

  // 4. Main Wooden Dock (x=0, z=15.2) + West Beach Pier (x=-38, z=12.4)
  const dockDeck = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.3, 14.4),
    toonMat(0xffffff, { map: dockPlankTex }),
  );
  dockDeck.position.set(0, 0.05, 15.2);
  dockDeck.castShadow = true;
  dockDeck.receiveShadow = true;
  scene.add(dockDeck);
  addBox(0.18, 0.36, 14.4, 0x734925, -2.05, 0.06, 15.2, scene);
  addBox(0.18, 0.36, 14.4, 0x734925, 2.05, 0.06, 15.2, scene);

  for (let z = 9.2; z <= 21.5; z += 3) {
    addBox(0.32, 1.15, 0.32, 0x6b4526, -1.95, 0.25, z, scene);
    addBox(0.32, 1.15, 0.32, 0x6b4526, 1.95, 0.25, z, scene);
    addBox(0.4, 0.1, 0.4, 0x8a5b32, -1.95, 0.85, z, scene);
    addBox(0.4, 0.1, 0.4, 0x8a5b32, 1.95, 0.85, z, scene);
    for (const sx of [-1.95, 1.95]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.38, 12), foamMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(sx, -0.33, z);
      scene.add(ring);
    }
  }

  const addDockLantern = (x: number, z: number) => {
    addBox(0.16, 1.4, 0.16, 0x453529, x, 0.8, z, scene);
    addBox(0.34, 0.08, 0.34, 0x3b3532, x, 1.85, z, scene);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffe6a3,
      emissive: 0xffb347,
      emissiveIntensity: 0.2,
      roughness: 0.4,
    });
    nightGlowMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.24), bulbMat);
    bulb.position.set(x, 1.65, z);
    scene.add(bulb);
  };
  addDockLantern(-1.95, 9.2);
  addDockLantern(1.95, 21.2);

  // West Beach Fishing Pier
  const westPier = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.28, 8.8),
    toonMat(0xffffff, { map: dockPlankTex }),
  );
  westPier.position.set(-38, 0.04, 12.2);
  westPier.castShadow = true;
  westPier.receiveShadow = true;
  scene.add(westPier);
  for (let z = 9.5; z <= 16.0; z += 3.2) {
    addBox(0.28, 1.1, 0.28, 0x6b4526, -39.4, 0.25, z, scene);
    addBox(0.28, 1.1, 0.28, 0x6b4526, -36.6, 0.25, z, scene);
  }
  addDockLantern(-36.6, 15.9);

  // Dockside props
  const crateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.85, 0.85),
    toonMat(0xffffff, { map: woodCrateTex }),
  );
  crateMesh.position.set(1.4, 0.62, 13.4);
  crateMesh.rotation.y = 0.25;
  crateMesh.castShadow = true;
  crateMesh.receiveShadow = true;
  scene.add(crateMesh);

  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 8, 16), toonMat(0xe64b3b));
  buoy.position.set(-1.9, 0.65, 17.5);
  buoy.rotation.y = Math.PI / 2;
  buoy.castShadow = true;
  scene.add(buoy);

  // 5. Player Cottage & Homestead Yard (x=-15, z=-12)
  addBox(6.2, 4.1, 5.2, 0xf2dfc2, -15, 2.05, -12, scene);
  addBox(0.25, 4.1, 0.25, 0x734925, -18.05, 2.05, -9.45, scene);
  addBox(0.25, 4.1, 0.25, 0x734925, -11.95, 2.05, -9.45, scene);
  addBox(6.4, 0.35, 5.4, 0x8f7a68, -15, 0.18, -12, scene);
  colliders.push({ minX: -18.35, maxX: -11.65, minZ: -14.85, maxZ: -9.15 });

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(5.0, 2.4, 4),
    toonMat(0xffffff, { map: roofTex }),
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.set(-15, 5.25, -12);
  roof.castShadow = true;
  roof.receiveShadow = true;
  scene.add(roof);

  addBox(0.8, 1.8, 0.8, 0xa8604c, -13.2, 5.4, -12.6, scene);
  addBox(0.95, 0.2, 0.95, 0x804232, -13.2, 6.3, -12.6, scene);
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf7f5f2, transparent: true, opacity: 0.65 }),
    );
    puff.position.set(-13.2, 6.6 + i * 0.7, -12.6);
    scene.add(puff);
    smokePuffs.push({ mesh: puff, baseX: -13.2, baseY: 6.5, baseZ: -12.6, offset: i * 0.25 });
  }

  addBox(1.3, 2.3, 0.14, 0x734726, -15, 1.15, -9.38, scene);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), toonMat(0xf5c842));
  knob.position.set(-14.55, 1.15, -9.28);
  scene.add(knob);
  addBox(1.9, 0.25, 0.9, 0x8a5832, -15, 2.45, -9.05, scene);

  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0x9fd8f5,
    emissive: 0xffc66d,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  nightGlowMats.push(windowGlowMat);
  const frontWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 0.14), windowGlowMat);
  frontWin.position.set(-17.0, 2.35, -9.38);
  scene.add(frontWin);
  addBox(1.56, 0.12, 0.2, 0x734925, -17.0, 3.02, -9.35, scene);
  addBox(1.56, 0.16, 0.42, 0x9e6338, -17.0, 1.62, -9.2, scene);
  addBox(1.3, 0.22, 0.28, 0x4ca64c, -17.0, 1.76, -9.2, scene);

  // Yard picket fence
  for (let x = -23; x <= -7; x += 1.6) {
    if (Math.abs(x + 15) < 1.2) continue;
    addBox(0.22, 0.9, 0.14, 0xfbf4e4, x, 0.45, 3.2, scene);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 4), toonMat(0xfbf4e4));
    cap.rotation.y = Math.PI / 4;
    cap.position.set(x, 1.0, 3.2);
    scene.add(cap);
  }
  addBox(6.8, 0.12, 0.12, 0xfbf4e4, -19.6, 0.68, 3.2, scene);
  addBox(6.8, 0.12, 0.12, 0xfbf4e4, -10.4, 0.68, 3.2, scene);

  buildHomesteadExtras(ctx);

  // 6. Vix's Waterfront Bait & Tackle Stall (x=8, z=-6)
  addBox(4.2, 0.24, 2.6, 0xc98f4a, 8, 2.4, -6, scene);
  addBox(0.22, 2.45, 0.22, 0x6b4526, 6.1, 1.22, -7.1, scene);
  addBox(0.22, 2.45, 0.22, 0x6b4526, 9.9, 1.22, -7.1, scene);
  addBox(0.22, 2.45, 0.22, 0x6b4526, 6.1, 1.22, -4.9, scene);
  addBox(0.22, 2.45, 0.22, 0x6b4526, 9.9, 1.22, -4.9, scene);
  for (let i = 0; i < 6; i++) {
    const color = i % 2 === 0 ? 0xe86322 : 0xfbf1dc;
    addBox(0.75, 0.22, 2.95, color, 6.12 + i * 0.75, 2.68, -6, scene);
  }
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 1.0, 1.1),
    toonMat(0xffffff, { map: woodCrateTex }),
  );
  counter.position.set(8, 0.5, -5.2);
  counter.castShadow = true;
  counter.receiveShadow = true;
  scene.add(counter);
  colliders.push({ minX: 6.0, maxX: 10.0, minZ: -7.2, maxZ: -4.5 });

  const stallLanternMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffae42,
    emissiveIntensity: 0.25,
  });
  nightGlowMats.push(stallLanternMat);
  const stallLantern = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.28), stallLanternMat);
  stallLantern.position.set(6.4, 2.1, -5.0);
  scene.add(stallLantern);

  // 7. Stardew-Style Town Square, Saloon, Town Hall, Shops, Forge, Windmill & NPC Houses
  buildTownPlaza(ctx);
  buildTownHall(ctx);
  buildSaloon(ctx);
  buildGeneralStore(ctx);
  buildBakery(ctx);
  buildBlacksmith(ctx);
  buildWindmill(ctx, -46, -50);
  buildWishingWell(ctx, -56, -40);

  // NPC Houses
  buildNpcHouse(ctx, {
    name: "BROCK'S CABIN",
    x: -38,
    z: -7,
    rotY: Math.PI / 2,
    wallColor: 0x567ba3,
    roofColor: 0x804b2b,
    trimColor: 0xf4ebd9,
    accent: 'brock',
  });
  buildNpcHouse(ctx, {
    name: "HAZEL'S COTTAGE",
    x: -38,
    z: -26,
    rotY: Math.PI / 2,
    wallColor: 0xf6dce4,
    roofColor: 0x4b8757,
    trimColor: 0xfff5e8,
    accent: 'hazel',
  });
  buildNpcHouse(ctx, {
    name: "VIX'S DEN",
    x: 47,
    z: -7,
    rotY: 0,
    wallColor: 0xd9a86c,
    roofColor: 0xb8472e,
    trimColor: 0x5c3b1e,
    accent: 'vix',
  });
  buildNpcHouse(ctx, {
    name: "SORREL'S BOATHOUSE",
    x: 59,
    z: -15,
    rotY: 0,
    wallColor: 0xc2ccd6,
    roofColor: 0x2f4e73,
    trimColor: 0x453529,
    accent: 'sorrel',
  });

  // Coastal Promenade Lampposts
  for (const lx of [-34, -14, 0, 14, 28, 44]) {
    buildLampPost(ctx, lx, 6.2);
  }

  // 8. East Headland Lighthouse (x=54, z=4) with Rotating Beacon
  const lhX = 54;
  const lhZ = 4;
  const lhBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 2.1, 1.4, 12),
    toonMat(0x9b9488),
  );
  lhBase.position.set(lhX, 0.7, lhZ);
  lhBase.castShadow = true;
  lhBase.receiveShadow = true;
  scene.add(lhBase);
  colliders.push({ minX: lhX - 2.1, maxX: lhX + 2.1, minZ: lhZ - 2.1, maxZ: lhZ + 2.1 });

  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.75, 9.0, 12),
    toonMat(0xffffff, { map: stoneTex }),
  );
  lhTower.position.set(lhX, 5.4, lhZ);
  lhTower.castShadow = true;
  lhTower.receiveShadow = true;
  scene.add(lhTower);

  const lhBand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.48, 1.8, 12),
    toonMat(0xd9433b),
  );
  lhBand.position.set(lhX, 7.6, lhZ);
  lhBand.castShadow = true;
  scene.add(lhBand);

  const lhGallery = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.5, 0.25, 12),
    toonMat(0x3a3f4a),
  );
  lhGallery.position.set(lhX, 9.9, lhZ);
  scene.add(lhGallery);

  const lhBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b8,
    emissive: 0xffd56b,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  nightGlowMats.push(lhBulbMat);
  const lhGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.3, 12), lhBulbMat);
  lhGlass.position.set(lhX, 10.6, lhZ);
  scene.add(lhGlass);

  const lhCap = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.3, 12), toonMat(0xd9433b));
  lhCap.position.set(lhX, 11.85, lhZ);
  lhCap.castShadow = true;
  scene.add(lhCap);

  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(lhX, 10.6, lhZ);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe89e,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(3.2, 26, 16, 1, true), beamMat);
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.x = 13.0;
  beaconGroup.add(beamCone);
  scene.add(beaconGroup);

  // 9. Pines & Apple-Oak Trees across the Expanded Island
  const treeCanopies: Array<{ group: THREE.Group; phase: number }> = [];
  const treeDefs: Array<[number, number, number, 'pine' | 'oak']> = [
    [-58, -8, 1.1, 'pine'],
    [-64, -22, 1.15, 'pine'],
    [-62, -46, 1.1, 'oak'],
    [-54, -56, 1.2, 'pine'],
    [-34, -54, 1.05, 'oak'],
    [-22, -55, 1.15, 'pine'],
    [2, -56, 1.2, 'pine'],
    [28, -54, 1.1, 'oak'],
    [44, -55, 1.15, 'pine'],
    [60, -48, 1.1, 'pine'],
    [64, -32, 1.05, 'oak'],
    [65, -4, 1.0, 'pine'],
    [-48, -18, 1.05, 'oak'],
    [-52, -32, 1.0, 'pine'],
    [-28, -42, 0.95, 'oak'],
    [-21, -22, 0.95, 'oak'],
    [38, -38, 1.05, 'oak'],
    [58, -32, 1.1, 'pine'],
    [-4, -10, 0.9, 'oak'],
    [14, -10, 0.95, 'oak'],
    [-49, 2, 1.0, 'pine'],
    [63, 2, 0.95, 'pine'],
  ];
  treeDefs.forEach(([tx, tz, sc, kind], i) => {
    const canopy = buildTree(ctx, tx, tz, sc, kind);
    treeCanopies.push({ group: canopy, phase: i * 1.15 });
  });

  // 10. Bushes & Wildflowers
  const bushCoords: Array<[number, number, number]> = [
    [-20, -10, 0.9],
    [-10, -10, 0.85],
    [-23.5, 2.5, 0.75],
    [-6.5, 2.5, 0.75],
    [4.5, -7.2, 0.85],
    [11.5, -7.2, 0.85],
    [49, 5.5, 0.9],
    [-16, -42, 0.95],
    [-4, -42, 0.95],
    [9, -42, 0.9],
    [23, -42, 0.9],
    [-43, -24, 0.85],
    [52, -10, 0.85],
  ];
  for (const [x, z, s] of bushCoords) {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);
    bGroup.scale.setScalar(s);
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 9, 8), toonMat(0x3f964e));
    b1.position.y = 0.45;
    b1.castShadow = true;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 9, 8), toonMat(0x4ead5a));
    b2.position.set(0.42, 0.35, 0.15);
    b2.castShadow = true;
    bGroup.add(b1, b2);
    scene.add(bGroup);
  }

  const flowerColors = [0xff5e78, 0xffd54a, 0xffffff, 0x73b9ff];
  const flowerCoords: Array<[number, number]> = [
    [-19, -8.5],
    [-12, -8.5],
    [-21, 1.5],
    [-9, 1.2],
    [3.5, -3],
    [12.5, -3.5],
    [-4, 6.4],
    [5, 6.4],
    [48, 2.2],
    [-33, -23],
    [-33, -29],
    [-8, -33.5],
    [16, -33.5],
    [25, -18],
    [25, -12],
    [-52, -38],
  ];
  flowerCoords.forEach(([fx, fz], idx) => {
    for (let j = 0; j < 3; j++) {
      const ox = (j - 1) * 0.45 + (idx % 2) * 0.12;
      const oz = ((j % 2) - 0.5) * 0.4;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.22, 5),
        toonMat(0x3e9144),
      );
      stem.position.set(fx + ox, 0.11, fz + oz);
      const bloom = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.12, 0),
        toonMat(flowerColors[(idx + j) % flowerColors.length]),
      );
      bloom.position.set(fx + ox, 0.25, fz + oz);
      scene.add(stem, bloom);
    }
  });

  // 11. Puffy Low-Poly 3DS Sky Clouds across the Wider Island
  const clouds: Array<{ group: THREE.Group; speed: number; mat: THREE.MeshBasicMaterial }> = [];
  for (let i = 0; i < 11; i++) {
    const cGroup = new THREE.Group();
    const cMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
    const puffs: Array<[number, number, number, number]> = [
      [0, 0, 0, 2.3],
      [-1.8, -0.35, 0.2, 1.6],
      [1.9, -0.3, -0.1, 1.7],
      [0.4, 0.7, 0.15, 1.5],
    ];
    for (const [px, py, pz, r] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), cMat);
      m.position.set(px, py, pz);
      m.scale.y = 0.68;
      cGroup.add(m);
    }
    cGroup.position.set(-85 + i * 17, 23 + (i % 3) * 4, -52 + (i % 4) * 18);
    scene.add(cGroup);
    clouds.push({ group: cGroup, speed: 0.45 + (i % 3) * 0.18, mat: cMat });
  }

  const doors: DoorPortal[] = [
    { id: 'cottage', label: 'Your Cottage', doorX: -15, doorZ: -8.6, exitX: -15, exitZ: -8.1, exitRotY: 0 },
    { id: 'town_hall', label: 'Town Hall', doorX: -10, doorZ: -39.9, exitX: -10, exitZ: -39.2, exitRotY: 0 },
    { id: 'saloon', label: 'Salted Anchor Saloon', doorX: 16, doorZ: -40.4, exitX: 16, exitZ: -39.6, exitRotY: 0 },
    { id: 'store', label: 'General Store', doorX: 27.5, doorZ: -9.5, exitX: 26.8, exitZ: -9.5, exitRotY: -Math.PI / 2 },
    { id: 'bakery', label: 'Harbor Bakery', doorX: 27.5, doorZ: -24.4, exitX: 26.8, exitZ: -24.4, exitRotY: -Math.PI / 2 },
    { id: 'blacksmith', label: 'Blacksmith Forge', doorX: 47.6, doorZ: -20.1, exitX: 47.6, exitZ: -19.4, exitRotY: 0 },
    { id: 'brock_house', label: "Brock's Cabin", doorX: -34.7, doorZ: -6.1, exitX: -34.0, exitZ: -6.1, exitRotY: Math.PI / 2 },
    { id: 'hazel_house', label: "Hazel's Cottage", doorX: -34.7, doorZ: -25.1, exitX: -34.0, exitZ: -25.1, exitRotY: Math.PI / 2 },
    { id: 'vix_house', label: "Vix's Den", doorX: 46.1, doorZ: -3.7, exitX: 46.1, exitZ: -3.0, exitRotY: 0 },
    { id: 'sorrel_house', label: "Sorrel's Boathouse", doorX: 58.1, doorZ: -11.7, exitX: 58.1, exitZ: -11.0, exitRotY: 0 },
  ];

  // Visual welcome mats outside every enterable doorway
  for (const d of doors) {
    const matY = d.id === 'saloon' ? 0.23 : 0.025;
    addBox(1.4, 0.04, 0.85, 0xc94a3c, d.doorX, matY, d.doorZ, scene, { castShadow: false });
    addBox(1.05, 0.045, 0.55, 0xf5dfb8, d.doorX, matY + 0.004, d.doorZ, scene, { castShadow: false });
  }

  const interactables: OutdoorInteractable[] = [
    { id: 'shipping_bin', prompt: 'E: Ship all fish in Shipping Bin', x: -11.4, z: -8.2, radius: 2.2 },
    { id: 'notice_board', prompt: 'E: Read Town Notice Board', x: -4, z: -15.5, radius: 2.3 },
    { id: 'wishing_well', prompt: 'E: Toss a lucky coin in the Well (1g)', x: -56, z: -40, radius: 2.4 },
  ];

  return {
    colliders,
    doors,
    interactables,
    update(elapsed: number, daylight: number) {
      waterTex.offset.x = (elapsed * 0.025) % 1;
      waterTex.offset.y = Math.sin(elapsed * 0.4) * 0.04;
      shoreFoam.position.z = 10.45 + Math.sin(elapsed * 1.8) * 0.14;
      foamMat.opacity = 0.55 + Math.sin(elapsed * 1.8) * 0.18;

      for (const tc of treeCanopies) {
        tc.group.rotation.z = Math.sin(elapsed * 1.2 + tc.phase) * 0.032;
        tc.group.rotation.x = Math.cos(elapsed * 0.9 + tc.phase) * 0.022;
      }

      for (const sp of smokePuffs) {
        const cycle = (elapsed * 0.35 + sp.offset) % 1;
        sp.mesh.position.y = sp.baseY + cycle * 2.8;
        sp.mesh.position.x = sp.baseX + Math.sin(cycle * 4 + elapsed) * 0.25;
        sp.mesh.position.z = sp.baseZ;
        sp.mesh.scale.setScalar(0.6 + cycle * 1.1);
        (sp.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.55;
      }

      const cloudColor = new THREE.Color(0xffffff);
      if (daylight < 0.35) {
        cloudColor.lerp(new THREE.Color(0x3a4870), 1 - daylight / 0.35);
      }
      for (const cl of clouds) {
        cl.group.position.x += cl.speed * 0.016;
        if (cl.group.position.x > 105) cl.group.position.x = -105;
        cl.mat.color.copy(cloudColor);
      }

      const nightGlow = THREE.MathUtils.clamp((0.45 - daylight) * 2.4, 0, 1);
      for (const mat of nightGlowMats) {
        mat.emissiveIntensity = 0.2 + nightGlow * 1.45;
      }

      for (const fn of updaters) {
        fn(elapsed, daylight);
      }

      beaconGroup.rotation.y = elapsed * 0.9;
      beamMat.opacity = nightGlow * 0.28;
    },
  };
}

export function createDecorMesh(name: DecorName): THREE.Group {
  const g = new THREE.Group();
  const add = (
    geo: THREE.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    emissive = false,
  ) => {
    const mat = emissive ? new THREE.MeshBasicMaterial({ color: c }) : toonMat(c);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = !emissive;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  if (name === 'Crate') {
    const tex = createWoodPlankTexture('#be8742', '#7a5020', '#d49d56', 1, 1);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), toonMat(0xffffff, { map: tex }));
    m.position.set(0, 0.5, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  } else if (name === 'Rug') {
    add(new THREE.BoxGeometry(2.4, 0.05, 1.6), 0xc94a5e, 0, 0.03, 0);
    add(new THREE.BoxGeometry(2.0, 0.06, 1.2), 0xf3d6a4, 0, 0.032, 0);
  } else if (name === 'Plant') {
    add(new THREE.CylinderGeometry(0.32, 0.22, 0.5, 10), 0xc4683a, 0, 0.25, 0);
    add(new THREE.SphereGeometry(0.48, 10, 8), 0x3fa352, 0, 0.85, 0);
    add(new THREE.DodecahedronGeometry(0.14, 0), 0xff6b8b, 0.18, 1.2, 0.15);
    add(new THREE.DodecahedronGeometry(0.12, 0), 0xffe05a, -0.2, 1.15, -0.1);
  } else if (name === 'Lamp') {
    add(new THREE.CylinderGeometry(0.07, 0.11, 1.65, 8), 0x3b404d, 0, 0.82, 0);
    add(new THREE.SphereGeometry(0.26, 10, 8), 0xfff0a0, 0, 1.72, 0, true);
  } else if (name === 'Anchor') {
    const ring = add(new THREE.TorusGeometry(0.5, 0.08, 8, 14, Math.PI), 0x555e6e, 0, 0.7, 0);
    ring.rotation.z = Math.PI;
    add(new THREE.CylinderGeometry(0.07, 0.07, 1.35, 8), 0x555e6e, 0, 0.8, 0);
    add(new THREE.BoxGeometry(0.55, 0.08, 0.08), 0x555e6e, 0, 1.25, 0);
  } else if (name === 'Lantern') {
    add(new THREE.BoxGeometry(0.4, 0.55, 0.4), 0xffc04a, 0, 0.8, 0, true);
    add(new THREE.CylinderGeometry(0.07, 0.09, 0.52, 8), 0x3b404d, 0, 0.26, 0);
    add(new THREE.ConeGeometry(0.34, 0.22, 4), 0x3b404d, 0, 1.18, 0).rotation.y = Math.PI / 4;
  } else if (name === 'Wheel') {
    add(new THREE.TorusGeometry(0.58, 0.08, 8, 16), 0x7a4a22, 0, 1.1, 0);
    add(new THREE.CylinderGeometry(0.06, 0.08, 0.85, 8), 0x7a4a22, 0, 0.42, 0);
    for (let i = 0; i < 4; i++) {
      const spoke = add(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), 0x8f592b, 0, 1.1, 0);
      spoke.rotation.z = (i * Math.PI) / 4;
    }
  } else {
    add(new THREE.CylinderGeometry(0.52, 0.38, 0.58, 14), 0xf4e6c8, 0, 0.29, 0);
    add(new THREE.CylinderGeometry(0.4, 0.4, 0.35, 12), 0xf7b2c4, 0, 0.76, 0);
    add(new THREE.SphereGeometry(0.11, 8, 8), 0xe63b52, 0, 1.0, 0);
  }

  return g;
}

export function inYardPlot(x: number, z: number): boolean {
  return x > -23 && x < -7 && z > -8.8 && z < 3;
}
