import * as THREE from 'three';
import { addBox, createBlobShadow, toonMat } from './materials';
import {
  createClockFaceTexture,
  createPlazaTexture,
  createRoofTileTexture,
  createSignTexture,
  createStoneTexture,
  createWoodPlankTexture,
} from './textures';
import type { BoxCollider } from './types';

export interface TownBuildContext {
  scene: THREE.Object3D;
  colliders: BoxCollider[];
  nightGlowMats: THREE.MeshStandardMaterial[];
  smokePuffs: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; offset: number }>;
  updaters: Array<(elapsed: number, daylight: number) => void>;
}

function addCollider(
  ctx: TownBuildContext,
  cx: number,
  cz: number,
  w: number,
  d: number,
  pad = 0.25,
) {
  ctx.colliders.push({
    minX: cx - w / 2 - pad,
    maxX: cx + w / 2 + pad,
    minZ: cz - d / 2 - pad,
    maxZ: cz + d / 2 + pad,
  });
}

function makeGlowMat(color: number, emissive: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
}

function addSmoke(ctx: TownBuildContext, x: number, y: number, z: number, count = 4) {
  for (let i = 0; i < count; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf7f5f2, transparent: true, opacity: 0.6 }),
    );
    puff.position.set(x, y + i * 0.65, z);
    ctx.scene.add(puff);
    ctx.smokePuffs.push({ mesh: puff, baseX: x, baseY: y, baseZ: z, offset: i / count });
  }
}

function addSignBoard(
  parent: THREE.Object3D,
  label: string,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  width = 2.6,
  bgHex = '#f5e2ba',
  borderHex = '#6e4522',
  textHex = '#4a2912',
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  addBox(width + 0.14, 0.72, 0.1, 0x5c3a1e, 0, 0, -0.02, g);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.62),
    new THREE.MeshBasicMaterial({ map: createSignTexture(label, bgHex, borderHex, textHex) }),
  );
  face.position.z = 0.04;
  g.add(face);
  parent.add(g);
}

export function buildLampPost(ctx: TownBuildContext, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addBox(0.22, 0.35, 0.22, 0x454a54, 0, 0.18, 0, g);
  addBox(0.12, 2.7, 0.12, 0x353942, 0, 1.55, 0, g);
  addBox(0.45, 0.1, 0.45, 0x353942, 0, 2.95, 0, g);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.25, 4), toonMat(0x2a2d36));
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 3.35;
  g.add(cap);

  const bulbMat = makeGlowMat(0xffeaa8, 0xffbe55);
  ctx.nightGlowMats.push(bulbMat);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.26), bulbMat);
  bulb.position.y = 3.12;
  g.add(bulb);
  ctx.scene.add(g);
}

export function buildBench(ctx: TownBuildContext, x: number, z: number, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  addBox(1.8, 0.1, 0.56, 0x996234, 0, 0.48, 0, g);
  addBox(1.8, 0.42, 0.1, 0x855229, 0, 0.82, -0.24, g);
  addBox(0.12, 0.48, 0.44, 0x474a52, -0.74, 0.24, 0, g);
  addBox(0.12, 0.48, 0.44, 0x474a52, 0.74, 0.24, 0, g);
  ctx.scene.add(g);
}

export function buildTree(
  ctx: TownBuildContext,
  x: number,
  z: number,
  scale = 1,
  type: 'pine' | 'oak' = 'pine',
): THREE.Group {
  const tGroup = new THREE.Group();
  tGroup.position.set(x, 0, z);
  tGroup.scale.setScalar(scale);
  tGroup.add(createBlobShadow(type === 'pine' ? 1.65 : 1.85));

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.38, 2.2, 8),
    toonMat(0x6e4728),
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  tGroup.add(trunk);

  const canopy = new THREE.Group();
  canopy.position.y = 1.95;
  if (type === 'pine') {
    const tiers: Array<[number, number, number, number]> = [
      [2.1, 2.4, 0.9, 0x2f7d44],
      [1.65, 2.1, 2.25, 0x378e4d],
      [1.15, 1.8, 3.45, 0x42a357],
    ];
    for (const [rad, h, y, col] of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 9), toonMat(col));
      cone.position.y = y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      canopy.add(cone);
    }
  } else {
    const puffs: Array<[number, number, number, number, number]> = [
      [0, 1.35, 0, 1.55, 0x3e9b4b],
      [-0.85, 0.95, 0.35, 1.05, 0x4aad56],
      [0.85, 1.0, -0.3, 1.05, 0x378c43],
      [0.1, 2.15, 0.1, 1.1, 0x57bc62],
    ];
    for (const [px, py, pz, r, col] of puffs) {
      const sphere = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), toonMat(col));
      sphere.position.set(px, py, pz);
      sphere.castShadow = true;
      sphere.receiveShadow = true;
      canopy.add(sphere);
    }
    // Cute Stardew-style red apples
    for (const [ax, ay, az] of [
      [-0.95, 0.9, 1.0],
      [0.7, 1.2, 0.85],
      [-0.2, 1.65, -1.15],
    ]) {
      const apple = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), toonMat(0xe83b4a));
      apple.position.set(ax, ay, az);
      canopy.add(apple);
    }
  }
  tGroup.add(canopy);
  ctx.scene.add(tGroup);
  return canopy;
}

export function buildTownPlaza(ctx: TownBuildContext) {
  // Cobblestone plaza centered at (4, -24), size 28 x 18
  const plazaTex = createPlazaTexture(12, 8);
  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 18),
    toonMat(0xffffff, { map: plazaTex }),
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(4, 0.02, -24);
  plaza.receiveShadow = true;
  ctx.scene.add(plaza);

  // Decorative stone curb border around plaza
  addBox(28.4, 0.14, 0.35, 0xb8aa94, 4, 0.07, -15, ctx.scene, { castShadow: false });
  addBox(28.4, 0.14, 0.35, 0xb8aa94, 4, 0.07, -33, ctx.scene, { castShadow: false });

  // Central Stone Fountain at (4, -24)
  const fg = new THREE.Group();
  fg.position.set(4, 0, -24);
  const outerRim = new THREE.Mesh(
    new THREE.CylinderGeometry(2.45, 2.65, 0.55, 12),
    toonMat(0xc7bfb2),
  );
  outerRim.position.y = 0.28;
  outerRim.castShadow = true;
  outerRim.receiveShadow = true;
  fg.add(outerRim);

  const waterDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(2.05, 2.05, 0.12, 12),
    toonMat(0x4cb8f5),
  );
  waterDisk.position.y = 0.52;
  fg.add(waterDisk);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.58, 1.75, 10),
    toonMat(0xd6cfc2),
  );
  pillar.position.y = 1.1;
  pillar.castShadow = true;
  fg.add(pillar);

  const upperBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 0.35, 0.4, 10),
    toonMat(0xc7bfb2),
  );
  upperBowl.position.y = 1.65;
  upperBowl.castShadow = true;
  fg.add(upperBowl);

  const spout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.26, 0.75, 8),
    new THREE.MeshBasicMaterial({ color: 0x9ce3ff, transparent: true, opacity: 0.85 }),
  );
  spout.position.y = 2.15;
  fg.add(spout);

  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.05, 16),
    new THREE.MeshBasicMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.7 }),
  );
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = 0.6;
  fg.add(ripple);

  ctx.scene.add(fg);
  addCollider(ctx, 4, -24, 4.6, 4.6, 0.15);

  ctx.updaters.push((elapsed) => {
    const p = (elapsed * 0.9) % 1;
    ripple.scale.setScalar(0.8 + p * 1.15);
    (ripple.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.65;
    spout.scale.y = 0.92 + Math.sin(elapsed * 8) * 0.1;
  });

  // Benches around the fountain
  buildBench(ctx, 4, -19.2, 0);
  buildBench(ctx, 4, -28.8, Math.PI);
  buildBench(ctx, -1.2, -24, -Math.PI / 2);
  buildBench(ctx, 9.2, -24, Math.PI / 2);

  // Town Square Notice Board at (-4, -16) facing south
  const nb = new THREE.Group();
  nb.position.set(-4, 0, -16);
  addBox(0.18, 2.2, 0.18, 0x6b4526, -1.05, 1.1, 0, nb);
  addBox(0.18, 2.2, 0.18, 0x6b4526, 1.05, 1.1, 0, nb);
  addBox(2.0, 1.2, 0.12, 0xc7955b, 0, 1.45, 0, nb);
  addBox(2.45, 0.22, 0.55, 0x874e2c, 0, 2.18, 0, nb);
  // Colorful posted flyers & calendar notes
  addBox(0.45, 0.55, 0.04, 0xfff5d6, -0.55, 1.5, 0.08, nb);
  addBox(0.42, 0.48, 0.04, 0xffd1dc, 0.02, 1.56, 0.08, nb);
  addBox(0.48, 0.5, 0.04, 0xd4f0ff, 0.56, 1.42, 0.08, nb);
  addSignBoard(nb, 'TOWN SQUARE', 0, 2.52, 0.18, 0, 2.1, '#f4dfb6', '#5e3b1e');
  ctx.scene.add(nb);
  addCollider(ctx, -4, -16, 2.2, 0.5);

  // Corner lampposts & flower planters
  for (const [lx, lz] of [
    [-8.5, -16],
    [16.5, -16],
    [-8.5, -32],
    [16.5, -32],
  ]) {
    buildLampPost(ctx, lx, lz);
  }
}

export function buildTownHall(ctx: TownBuildContext) {
  const g = new THREE.Group();
  g.position.set(-10, 0, -45);

  // Stone plinth & cream civic walls
  addBox(11.4, 0.45, 7.4, 0xa8a196, 0, 0.22, 0, g);
  addBox(11.0, 4.6, 7.0, 0xf5ebd6, 0, 2.5, 0, g);

  // Forest-green hipped roof
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(8.5, 2.8, 4),
    toonMat(0x2f6e52),
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.0, 1.0, 0.72);
  roof.position.y = 6.2;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Front columns & portico
  addBox(4.4, 0.35, 1.8, 0xc7bfb2, 0, 0.18, 4.1, g);
  for (const px of [-1.7, 1.7]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.8, 10), toonMat(0xfaf5eb));
    col.position.set(px, 2.1, 4.3);
    col.castShadow = true;
    g.add(col);
  }
  addBox(4.4, 0.35, 1.7, 0xe8ddc8, 0, 4.15, 4.1, g);

  // Double arched doors + windows
  addBox(1.8, 2.6, 0.18, 0x6e4526, 0, 1.5, 3.52, g);
  addSignBoard(g, 'TOWN HALL', 0, 3.45, 3.62, 0, 3.1, '#f4e6c8', '#2f6e52', '#1f4d39');

  const winMat = makeGlowMat(0xa5daf7, 0xffcc70);
  ctx.nightGlowMats.push(winMat);
  for (const wx of [-3.6, 3.6]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.7, 0.16), winMat);
    w.position.set(wx, 2.6, 3.52);
    g.add(w);
    addBox(1.7, 0.14, 0.28, 0x5c3e24, wx, 1.65, 3.55, g);
  }

  // Clock tower
  addBox(2.3, 3.4, 2.3, 0xf2e4c9, 0, 7.6, 0.2, g);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.85, 2.0, 4), toonMat(0x285c45));
  spire.rotation.y = Math.PI / 4;
  spire.position.set(0, 10.25, 0.2);
  spire.castShadow = true;
  g.add(spire);

  const clock = new THREE.Mesh(
    new THREE.CircleGeometry(0.75, 16),
    new THREE.MeshBasicMaterial({ map: createClockFaceTexture() }),
  );
  clock.position.set(0, 7.8, 1.38);
  g.add(clock);

  ctx.scene.add(g);
  addCollider(ctx, -10, -45, 11.2, 7.6);
}

export function buildSaloon(ctx: TownBuildContext) {
  const g = new THREE.Group();
  g.position.set(16, 0, -45);

  const plankTex = createWoodPlankTexture('#8c532c', '#573015', '#a6683c', 3, 2);
  const roofTex = createRoofTileTexture(5, 3);

  // Main tavern body
  addBox(12.2, 0.4, 7.8, 0x877c72, 0, 0.2, 0, g);
  addBox(11.8, 4.6, 7.4, 0xe8d0aa, 0, 2.5, 0, g);
  // Timber beams
  for (const bx of [-5.85, -2.2, 2.2, 5.85]) {
    addBox(0.28, 4.6, 0.28, 0x5c371d, bx, 2.5, 3.72, g);
  }
  addBox(12.0, 0.26, 0.26, 0x5c371d, 0, 2.8, 3.72, g);

  // Burgundy pitched roof
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(9.2, 3.1, 4),
    toonMat(0x9e323c, { map: roofTex }),
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.0, 1.0, 0.72);
  roof.position.y = 6.25;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Stone chimney + warm smoke
  addBox(1.0, 2.6, 1.0, 0x8a7d72, -3.6, 6.8, -1.2, g);
  addSmoke(ctx, 16 - 3.6, 8.3, -45 - 1.2, 4);

  // Double tavern doors & glowing amber stained-glass windows
  addBox(2.0, 2.6, 0.18, 0x5c3318, 0, 1.5, 3.72, g);
  const winMat = makeGlowMat(0xffcf78, 0xff9e2c);
  ctx.nightGlowMats.push(winMat);
  for (const wx of [-4.0, 4.0]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 0.16), winMat);
    w.position.set(wx, 2.35, 3.72);
    g.add(w);
  }

  // Porch canopy + SALOON signboard
  addBox(12.2, 0.22, 1.6, 0x704222, 0, 3.55, 4.35, g);
  addSignBoard(g, 'SALTED ANCHOR SALOON', 0, 4.15, 4.6, 0, 4.4, '#472612', '#d49a45', '#ffe7b3');

  // Outdoor Wooden Patio Deck extending south (z in -41.3..-37.2)
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.22, 4.2),
    toonMat(0xffffff, { map: plankTex }),
  );
  deck.position.set(0, 0.11, 5.7);
  deck.receiveShadow = true;
  g.add(deck);

  // Patio barrels, bistro tables & wooden stools
  for (const bx of [-4.9, 4.9]) {
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.95, 10),
      toonMat(0x8a5429),
    );
    barrel.position.set(bx, 0.68, 4.6);
    barrel.castShadow = true;
    g.add(barrel);
  }

  for (const tx of [-2.8, 2.8]) {
    const tablePost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 0.78, 8),
      toonMat(0x5c371d),
    );
    tablePost.position.set(tx, 0.6, 6.2);
    const tableTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 0.1, 12),
      toonMat(0xa36836),
    );
    tableTop.position.set(tx, 1.0, 6.2);
    tableTop.castShadow = true;
    g.add(tablePost, tableTop);

    // Mugs on table
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 8), toonMat(0xf0b84a));
    mug.position.set(tx + 0.18, 1.14, 6.15);
    g.add(mug);

    for (const sx of [-0.95, 0.95]) {
      const stool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.22, 0.52, 8),
        toonMat(0x7d4c24),
      );
      stool.position.set(tx + sx, 0.46, 6.2);
      stool.castShadow = true;
      g.add(stool);
    }
  }

  // Warm patio lanterns
  buildLampPost(ctx, 16 - 5.6, -45 + 7.5);
  buildLampPost(ctx, 16 + 5.6, -45 + 7.5);

  ctx.scene.add(g);
  addCollider(ctx, 16, -45, 12.0, 7.6);
}

export function buildGeneralStore(ctx: TownBuildContext) {
  const g = new THREE.Group();
  g.position.set(31, 0, -8);
  g.rotation.y = -Math.PI / 2; // Faces west toward East Market Street (x=22)

  addBox(7.4, 0.35, 5.4, 0x8f8478, 0, 0.18, 0, g);
  addBox(7.2, 4.1, 5.2, 0xdfeee8, 0, 2.2, 0, g);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.4, 4), toonMat(0x3a8267));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.0, 1.0, 0.78);
  roof.position.y = 5.35;
  roof.castShadow = true;
  g.add(roof);

  // Striped awning + sign
  for (let i = 0; i < 6; i++) {
    addBox(0.95, 0.18, 1.4, i % 2 === 0 ? 0x3b9c69 : 0xfaf3e0, -2.38 + i * 0.95, 2.75, 3.2, g);
  }
  addBox(1.4, 2.3, 0.15, 0x704726, -1.6, 1.25, 2.62, g);
  const winMat = makeGlowMat(0xa8e0ff, 0xffcf7a);
  ctx.nightGlowMats.push(winMat);
  const win = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.15), winMat);
  win.position.set(1.2, 1.85, 2.62);
  g.add(win);
  addSignBoard(g, 'GENERAL STORE', 0, 3.55, 2.75, 0, 3.2, '#f5ebd1', '#2f6e52', '#204d39');

  // Produce crates outside (apples & pumpkins!)
  addBox(1.0, 0.6, 0.8, 0xb88142, 1.2, 0.4, 3.1, g);
  const pumpkin = new THREE.Mesh(new THREE.SphereGeometry(0.24, 9, 8), toonMat(0xe87a24));
  pumpkin.position.set(1.0, 0.85, 3.1);
  const apple = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), toonMat(0xe03a48));
  apple.position.set(1.42, 0.8, 3.1);
  g.add(pumpkin, apple);

  ctx.scene.add(g);
  addCollider(ctx, 31, -8, 5.6, 7.6);
}

export function buildBakery(ctx: TownBuildContext) {
  const g = new THREE.Group();
  g.position.set(31, 0, -23);
  g.rotation.y = -Math.PI / 2; // Faces west toward Plaza / Market Street

  addBox(7.4, 0.35, 5.4, 0x99877a, 0, 0.18, 0, g);
  addBox(7.2, 4.0, 5.2, 0xfae3dc, 0, 2.15, 0, g);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.5, 4), toonMat(0xc44965));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.0, 1.0, 0.78);
  roof.position.y = 5.3;
  roof.castShadow = true;
  g.add(roof);

  // Brick baking chimney + smoke
  addBox(0.85, 2.0, 0.85, 0xb05a4a, 2.0, 5.8, -0.8, g);
  addSmoke(ctx, 31 - 0.8, 7.0, -23 - 2.0, 3);

  for (let i = 0; i < 6; i++) {
    addBox(0.95, 0.18, 1.3, i % 2 === 0 ? 0xeb6e8a : 0xffffff, -2.38 + i * 0.95, 2.65, 3.15, g);
  }
  addBox(1.3, 2.2, 0.15, 0x804d2c, -1.5, 1.2, 2.62, g);
  const winMat = makeGlowMat(0xffe7ba, 0xffb85c);
  ctx.nightGlowMats.push(winMat);
  const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.15), winMat);
  win.position.set(1.2, 1.85, 2.62);
  g.add(win);
  addSignBoard(g, 'HARBOR BAKERY', 0, 3.45, 2.75, 0, 3.1, '#fff0f3', '#b8425e', '#782238');

  // Outdoor cafe pastry table
  const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 10), toonMat(0xffffff));
  tbl.position.set(2.4, 0.85, 3.6);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.8, 8), toonMat(0x4a4542));
  leg.position.set(2.4, 0.45, 3.6);
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 10), toonMat(0xf7b2c4));
  cake.position.set(2.4, 1.0, 3.6);
  g.add(tbl, leg, cake);

  ctx.scene.add(g);
  addCollider(ctx, 31, -23, 5.6, 7.6);
}

export function buildBlacksmith(ctx: TownBuildContext) {
  const g = new THREE.Group();
  g.position.set(48, 0, -24);

  const stoneTex = createStoneTexture(3, 2);
  addBox(8.2, 0.35, 6.0, 0x6e6a66, 0, 0.18, 0, g);
  addBox(7.8, 3.8, 5.6, 0xffffff, 0, 2.05, 0, g, { map: stoneTex });

  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.4, 4), toonMat(0x464e5c));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.0, 1.0, 0.78);
  roof.position.y = 5.1;
  roof.castShadow = true;
  g.add(roof);

  // Forge chimney + glowing furnace hearth
  addBox(1.3, 3.4, 1.3, 0x5c5854, 2.6, 5.2, -0.8, g);
  addSmoke(ctx, 48 + 2.6, 7.1, -24 - 0.8, 4);

  addBox(1.8, 2.1, 1.2, 0x4f4b48, 2.3, 1.1, 3.1, g);
  const emberMat = makeGlowMat(0xff6b24, 0xff4d00);
  ctx.nightGlowMats.push(emberMat);
  const embers = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 0.3), emberMat);
  embers.position.set(2.3, 0.85, 3.62);
  g.add(embers);

  // Anvil on stump
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.7, 9), toonMat(0x6e4726));
  stump.position.set(-2.1, 0.35, 3.8);
  addBox(0.95, 0.36, 0.42, 0x3b4048, -2.1, 0.88, 3.8, g);
  addBox(0.45, 0.25, 0.32, 0x3b4048, -2.1, 0.68, 3.8, g);
  g.add(stump);

  addBox(1.3, 2.2, 0.15, 0x57371d, -0.4, 1.2, 2.82, g);
  addSignBoard(g, 'BLACKSMITH', 0, 3.25, 2.95, 0, 2.9, '#d6d2cc', '#3b4048', '#22262b');

  ctx.scene.add(g);
  addCollider(ctx, 48, -24, 8.2, 6.6);
}

export function buildNpcHouse(
  ctx: TownBuildContext,
  opts: {
    name: string;
    x: number;
    z: number;
    rotY: number;
    wallColor: number;
    roofColor: number;
    trimColor: number;
    accent: 'brock' | 'hazel' | 'vix' | 'sorrel';
  },
) {
  const g = new THREE.Group();
  g.position.set(opts.x, 0, opts.z);
  g.rotation.y = opts.rotY;

  addBox(6.4, 0.35, 5.2, 0x8d8277, 0, 0.18, 0, g);
  addBox(6.0, 3.7, 4.8, opts.wallColor, 0, 2.0, 0, g);
  addBox(0.22, 3.7, 0.22, opts.trimColor, -2.95, 2.0, 2.35, g);
  addBox(0.22, 3.7, 0.22, opts.trimColor, 2.95, 2.0, 2.35, g);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.2, 4), toonMat(opts.roofColor));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.0, 1.0, 0.82);
  roof.position.y = 4.9;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Door + glowing window + mailbox sign
  addBox(1.2, 2.1, 0.14, 0x6b4222, -0.9, 1.15, 2.42, g);
  const winMat = makeGlowMat(0xa5dbf7, 0xffc66d);
  ctx.nightGlowMats.push(winMat);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.15, 0.14), winMat);
  win.position.set(1.3, 2.05, 2.42);
  g.add(win);
  addBox(1.45, 0.14, 0.3, opts.trimColor, 1.3, 1.4, 2.48, g);

  addSignBoard(g, opts.name, -0.9, 2.75, 2.52, 0, 2.3);

  // Character-specific yard touches
  if (opts.accent === 'brock') {
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 8, 14), toonMat(0xe8513b));
    buoy.position.set(1.3, 2.95, 2.48);
    g.add(buoy);
    addBox(1.1, 0.7, 0.8, 0xa8713c, 2.1, 0.45, 3.0, g);
  } else if (opts.accent === 'hazel') {
    addBox(1.4, 0.2, 0.35, 0x4aa34e, 1.3, 1.56, 2.52, g);
    const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), toonMat(0xff6b8b));
    bloom.position.set(1.1, 1.72, 2.54);
    const bloom2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), toonMat(0xffe05a));
    bloom2.position.set(1.5, 1.72, 2.54);
    g.add(bloom, bloom2);
  } else if (opts.accent === 'vix') {
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.85, 10),
      toonMat(0x87542a),
    );
    barrel.position.set(-2.2, 0.45, 2.95);
    g.add(barrel);
  } else if (opts.accent === 'sorrel') {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 8, 12), toonMat(0x784922));
    wheel.position.set(1.3, 3.15, 2.48);
    g.add(wheel);
  }

  ctx.scene.add(g);
  const rotated = Math.abs(Math.sin(opts.rotY)) > 0.7;
  addCollider(ctx, opts.x, opts.z, rotated ? 5.2 : 6.4, rotated ? 6.4 : 5.2);
}

export function buildWindmill(ctx: TownBuildContext, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.4, 2.0, 10), toonMat(0x8f887d));
  base.position.y = 1.0;
  base.castShadow = true;
  g.add(base);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.0, 6.8, 10), toonMat(0xf4e8cf));
  tower.position.y = 5.2;
  tower.castShadow = true;
  g.add(tower);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.85, 2.0, 10), toonMat(0xc94a38));
  cap.position.y = 9.5;
  cap.castShadow = true;
  g.add(cap);

  addBox(1.1, 1.9, 0.2, 0x6e4526, 0, 1.0, 2.2, g);

  const sails = new THREE.Group();
  sails.position.set(0, 7.6, 1.72);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    addBox(0.18, 4.4, 0.14, 0x6b4322, 0, 2.2, 0, arm);
    addBox(0.95, 3.2, 0.06, 0xfaf2e1, 0.52, 2.4, 0.04, arm);
    sails.add(arm);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.4, 8), toonMat(0x52341c));
  hub.rotation.x = Math.PI / 2;
  sails.add(hub);
  g.add(sails);

  ctx.scene.add(g);
  addCollider(ctx, x, z, 4.6, 4.6);
  ctx.updaters.push((elapsed) => {
    sails.rotation.z = -elapsed * 0.65;
  });
}

export function buildWishingWell(ctx: TownBuildContext, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.85, 10), toonMat(0x9b9286));
  rim.position.y = 0.42;
  rim.castShadow = true;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.1, 10), toonMat(0x3ba6eb));
  water.position.y = 0.65;
  addBox(0.14, 1.8, 0.14, 0x6b4322, -0.88, 1.3, 0, g);
  addBox(0.14, 1.8, 0.14, 0x6b4322, 0.88, 1.3, 0, g);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.95, 4), toonMat(0x874d2c));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.55;
  roof.castShadow = true;
  g.add(rim, water, roof);
  ctx.scene.add(g);
  addCollider(ctx, x, z, 2.2, 2.2);
}

export function buildHomesteadExtras(ctx: TownBuildContext) {
  // Stardew Shipping Bin right next to Player's yard gate
  const bin = new THREE.Group();
  bin.position.set(-11.4, 0, -8.2);
  addBox(1.5, 0.95, 1.1, 0x996132, 0, 0.48, 0, bin);
  addBox(1.6, 0.18, 1.2, 0xb87a42, 0, 1.0, 0, bin);
  addBox(1.54, 0.1, 1.14, 0x454a54, 0, 0.62, 0, bin);
  ctx.scene.add(bin);
  addCollider(ctx, -11.4, -8.2, 1.6, 1.2);

  // Tilled Farm Garden Patch with turnips & pumpkins in Player's yard
  const farm = new THREE.Group();
  farm.position.set(-20.2, 0, -4.5);
  addBox(3.6, 0.08, 4.4, 0x69452a, 0, 0.04, 0, farm, { castShadow: false });
  for (let row = -1.5; row <= 1.5; row += 1.0) {
    addBox(3.1, 0.12, 0.42, 0x4f321c, 0, 0.08, row, farm, { castShadow: false });
    for (let col = -1.0; col <= 1.0; col += 1.0) {
      const crop = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18, 0),
        toonMat(row > 0 ? 0xe87b28 : 0x4cb856),
      );
      crop.position.set(col, 0.22, row);
      farm.add(crop);
    }
  }
  ctx.scene.add(farm);
}
