import * as THREE from 'three';
import { addBox, toonMat } from './materials';
import { createClockFaceTexture, createPlazaTexture, createSignTexture, createWoodPlankTexture } from './textures';
import type { BoxCollider, BuildingId, InteriorRoom, InteriorTrigger } from './types';

function addInteriorCollider(
  colliders: BoxCollider[],
  cx: number,
  cz: number,
  w: number,
  d: number,
) {
  colliders.push({
    minX: cx - w / 2 - 0.15,
    maxX: cx + w / 2 + 0.15,
    minZ: cz - d / 2 - 0.15,
    maxZ: cz + d / 2 + 0.15,
  });
}

function buildShell(
  group: THREE.Group,
  w: number,
  d: number,
  h: number,
  wallColor: number,
  trimColor: number,
  floorTex: THREE.Texture,
  rugColor: number,
  label: string,
) {
  // Floor
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.3, d),
    toonMat(0xffffff, { map: floorTex }),
  );
  floor.position.set(0, -0.15, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // Back wall + Left & Right cutaway side walls
  addBox(w + 0.4, h, 0.3, wallColor, 0, h / 2, -d / 2 - 0.15, group);
  addBox(0.3, h, d + 0.3, wallColor, -w / 2 - 0.15, h / 2, 0, group);
  addBox(0.3, h, d + 0.3, wallColor, w / 2 + 0.15, h / 2, 0, group);

  // Baseboard & crown molding
  addBox(w + 0.4, 0.24, 0.36, trimColor, 0, 0.12, -d / 2 - 0.14, group);
  addBox(0.36, 0.24, d + 0.3, trimColor, -w / 2 - 0.14, 0.12, 0, group);
  addBox(0.36, 0.24, d + 0.3, trimColor, w / 2 + 0.14, 0.12, 0, group);

  // Center rug
  addBox(w * 0.48, 0.03, d * 0.42, rugColor, 0, 0.02, 0.3, group, { castShadow: false });

  // Framed interior sign on back wall
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.72),
    new THREE.MeshBasicMaterial({ map: createSignTexture(label) }),
  );
  sign.position.set(0, h - 0.9, -d / 2 + 0.03);
  group.add(sign);

  // Exit doormat at the south front edge (x=0, z=d/2 - 0.55)
  addBox(1.9, 0.04, 1.0, 0xb8463c, 0, 0.025, d / 2 - 0.55, group, { castShadow: false });
  addBox(1.5, 0.045, 0.68, 0xf2dfb8, 0, 0.028, d / 2 - 0.55, group, { castShadow: false });
}

function addBed(
  group: THREE.Group,
  colliders: BoxCollider[],
  x: number,
  z: number,
  blanketColor: number,
) {
  addBox(2.2, 0.55, 3.0, 0x7a4b25, x, 0.28, z, group);
  addBox(2.0, 0.25, 2.75, 0xf7f2e8, x, 0.66, z, group);
  addBox(2.04, 0.28, 1.85, blanketColor, x, 0.68, z + 0.45, group);
  addBox(1.3, 0.22, 0.65, 0xffffff, x, 0.85, z - 0.95, group);
  addBox(2.2, 1.2, 0.22, 0x6b401e, x, 0.6, z - 1.45, group);
  addInteriorCollider(colliders, x, z, 2.2, 3.0);
}

function addFireplace(
  group: THREE.Group,
  colliders: BoxCollider[],
  x: number,
  z: number,
): THREE.Mesh {
  addBox(2.2, 2.8, 1.0, 0x8a7e72, x, 1.4, z, group);
  addBox(2.4, 0.22, 1.15, 0x6b4322, x, 1.9, z + 0.05, group);
  addBox(1.2, 1.0, 0.4, 0x262220, x, 0.52, z + 0.35, group);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.68, 7),
    new THREE.MeshBasicMaterial({ color: 0xff8c2b }),
  );
  flame.position.set(x, 0.48, z + 0.42);
  group.add(flame);
  addInteriorCollider(colliders, x, z, 2.2, 1.05);
  return flame;
}

function addBookshelf(
  group: THREE.Group,
  colliders: BoxCollider[],
  x: number,
  z: number,
) {
  addBox(2.1, 2.6, 0.7, 0x734925, x, 1.3, z, group);
  for (const sy of [0.75, 1.45, 2.15]) {
    addBox(1.8, 0.45, 0.5, 0xd64d56, x - 0.45, sy, z + 0.08, group);
    addBox(1.0, 0.45, 0.5, 0x4587c4, x + 0.45, sy, z + 0.08, group);
  }
  addInteriorCollider(colliders, x, z, 2.1, 0.75);
}

function addTableWithLamp(
  group: THREE.Group,
  colliders: BoxCollider[],
  x: number,
  z: number,
  clothColor = 0xf5ebd6,
) {
  addBox(1.7, 0.14, 1.3, 0x8f5b30, x, 0.85, z, group);
  addBox(1.4, 0.06, 1.0, clothColor, x, 0.94, z, group);
  addBox(0.2, 0.85, 0.2, 0x6b4322, x, 0.42, z, group);
  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.3, 8),
    toonMat(0x52341c),
  );
  lampBase.position.set(x, 1.1, z);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.34, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe49e }),
  );
  lampShade.position.set(x, 1.36, z);
  group.add(lampBase, lampShade);
  addInteriorCollider(colliders, x, z, 1.7, 1.3);
}

export function buildInteriorRoom(id: BuildingId): InteriorRoom {
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const triggers: InteriorTrigger[] = [];
  const animFns: Array<(elapsed: number) => void> = [];

  // Warm interior lights inside the group so the diorama feels sunlit/lamplit
  const roomAmbient = new THREE.PointLight(0xffe5b8, 1.6, 30, 1.2);
  roomAmbient.position.set(0, 6.5, 1.5);
  group.add(roomAmbient);

  const woodFloor = createWoodPlankTexture('#b57c46', '#784c23', '#ca915a', 4, 4);
  const checkFloor = createPlazaTexture(5, 4);

  let label = 'Interior';
  let w = 12;
  let d = 9.5;
  let residentNpc: string | undefined;
  let residentPos: [number, number] | undefined;

  if (id === 'cottage') {
    label = 'YOUR COTTAGE';
    w = 12;
    d = 9.5;
    buildShell(group, w, d, 4.6, 0xf2dfc2, 0x734925, woodFloor, 0xc94a5e, label);
    addBed(group, colliders, -4.1, -2.5, 0x3f77b5);
    const flame = addFireplace(group, colliders, 0, -4.1);
    animFns.push((t) => {
      flame.scale.set(1 + Math.sin(t * 14) * 0.08, 1 + Math.cos(t * 17) * 0.14, 1);
    });
    addBookshelf(group, colliders, 4.0, -4.2);
    addTableWithLamp(group, colliders, 3.6, 0.8, 0xfaf0dc);

    // Wall fish trophy plaque
    addBox(1.5, 0.8, 0.12, 0x6b4322, -3.5, 2.5, -4.7, group);
    const fish = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), toonMat(0x52b6e8));
    fish.scale.set(1.6, 0.7, 0.4);
    fish.position.set(-3.5, 2.5, -4.58);
    group.add(fish);

    triggers.push({
      action: 'sleep',
      prompt: 'E: Sleep in bed (advance to morning)',
      x: -2.4,
      z: -2.2,
      radius: 2.0,
    });
  } else if (id === 'saloon') {
    label = 'SALTED ANCHOR SALOON';
    w = 16;
    d = 11.5;
    buildShell(group, w, d, 5.2, 0xe0c59c, 0x5c371d, woodFloor, 0x9e323c, label);

    // Long mahogany bar counter along back-right
    addBox(7.2, 1.25, 1.3, 0x6b3c1e, 3.2, 0.62, -2.8, group);
    addBox(7.4, 0.16, 1.5, 0x995a2e, 3.2, 1.3, -2.8, group);
    addInteriorCollider(colliders, 3.2, -2.8, 7.4, 1.5);

    // Keg barrels behind bar + bottle shelf
    for (let i = 0; i < 3; i++) {
      const keg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 1.0, 10),
        toonMat(0x8a5429),
      );
      keg.rotation.z = Math.PI / 2;
      keg.position.set(1.0 + i * 1.9, 1.0, -4.9);
      group.add(keg);
    }
    addBox(5.5, 0.14, 0.6, 0x5c371d, 3.2, 2.1, -5.3, group);
    for (let i = 0; i < 6; i++) {
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 0.42, 7),
        toonMat(i % 2 === 0 ? 0x4ca662 : 0xe8a838),
      );
      bottle.position.set(1.0 + i * 0.85, 2.38, -5.3);
      group.add(bottle);
    }

    // Bar stools
    for (let i = 0; i < 4; i++) {
      const sx = 0.6 + i * 1.75;
      const stool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.24, 0.68, 8),
        toonMat(0x7d4c24),
      );
      stool.position.set(sx, 0.34, -1.4);
      group.add(stool);
    }

    // Cozy fireplace + jukebox on left
    const flame = addFireplace(group, colliders, -4.8, -5.1);
    animFns.push((t) => {
      flame.scale.set(1 + Math.sin(t * 13) * 0.1, 1 + Math.cos(t * 16) * 0.16, 1);
    });

    // Jukebox
    addBox(1.2, 2.1, 0.9, 0xb8433b, -6.8, 1.05, -2.5, group);
    addBox(0.9, 0.8, 0.15, 0xffd166, -6.8, 1.45, -2.0, group);
    addInteriorCollider(colliders, -6.8, -2.5, 1.2, 0.95);

    // Tavern tables
    addTableWithLamp(group, colliders, -4.2, 1.4, 0xd9a86c);
    addTableWithLamp(group, colliders, 3.6, 1.8, 0xd9a86c);

    triggers.push({
      action: 'buy_cider',
      prompt: 'E: Order Spiced Harbor Cider (10 coins)',
      x: 3.2,
      z: -1.1,
      radius: 2.6,
    });
  } else if (id === 'town_hall') {
    label = 'HARBOR TOWN HALL';
    w = 15;
    d = 11;
    buildShell(group, w, d, 5.2, 0xf5ebd6, 0x2f6e52, woodFloor, 0x2f6e52, label);

    // Mayor's Desk
    addBox(3.8, 1.0, 1.4, 0x6e4526, 0, 0.5, -2.8, group);
    addBox(0.5, 0.12, 0.4, 0xfff3d1, -0.5, 1.06, -2.7, group); // Ledger
    addInteriorCollider(colliders, 0, -2.8, 3.8, 1.45);

    // Clock & Map on back wall
    const clock = new THREE.Mesh(
      new THREE.CircleGeometry(0.8, 16),
      new THREE.MeshBasicMaterial({ map: createClockFaceTexture() }),
    );
    clock.position.set(0, 2.8, -5.45);
    group.add(clock);

    addBookshelf(group, colliders, -5.2, -4.9);
    addBookshelf(group, colliders, 5.2, -4.9);
    addTableWithLamp(group, colliders, -4.6, 1.4, 0xf2ebd9);
    addTableWithLamp(group, colliders, 4.6, 1.4, 0xf2ebd9);

    triggers.push({
      action: 'town_stats',
      prompt: 'E: Read Town Ledger',
      x: 0,
      z: -1.2,
      radius: 2.2,
    });
  } else if (id === 'bakery') {
    label = 'HARBOR BAKERY';
    w = 13;
    d = 10;
    buildShell(group, w, d, 4.8, 0xfae3dc, 0xc44965, checkFloor, 0xf7b2c4, label);

    // Brick baking oven
    addBox(2.6, 2.8, 1.4, 0xb05a4a, -4.0, 1.4, -4.1, group);
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.75, 0.25),
      new THREE.MeshBasicMaterial({ color: 0xff8a2b }),
    );
    glow.position.set(-4.0, 0.85, -3.38);
    group.add(glow);
    addInteriorCollider(colliders, -4.0, -4.1, 2.6, 1.4);

    // Pastry Display Counter
    addBox(4.8, 1.1, 1.3, 0xfaf2e8, 2.2, 0.55, -2.4, group);
    for (let i = 0; i < 3; i++) {
      const pastry = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.26, 10),
        toonMat(i === 1 ? 0xf7b2c4 : 0xd9964e),
      );
      pastry.position.set(0.8 + i * 1.4, 1.24, -2.4);
      group.add(pastry);
    }
    addInteriorCollider(colliders, 2.2, -2.4, 4.8, 1.3);

    addTableWithLamp(group, colliders, -3.6, 1.2, 0xfff0f5);
    triggers.push({
      action: 'buy_pastry',
      prompt: 'E: Buy Fresh Berry Pastry (15 coins)',
      x: 2.2,
      z: -0.9,
      radius: 2.4,
    });
  } else if (id === 'store') {
    label = 'GENERAL STORE';
    w = 13;
    d = 10;
    buildShell(group, w, d, 4.8, 0xdfeee8, 0x3a8267, woodFloor, 0x3b9c69, label);

    // Stocked merchandise shelves
    for (const sx of [-4.4, -1.6, 1.6]) {
      addBox(2.2, 2.4, 0.8, 0x8f5b30, sx, 1.2, -4.3, group);
      addBox(0.55, 0.42, 0.55, 0xe87a24, sx - 0.5, 1.6, -4.15, group);
      addBox(0.55, 0.42, 0.55, 0x4cb856, sx + 0.5, 1.6, -4.15, group);
      addInteriorCollider(colliders, sx, -4.3, 2.2, 0.85);
    }

    // Checkout counter
    addBox(4.0, 1.1, 1.3, 0x8a562c, 3.6, 0.55, -1.4, group);
    addBox(0.75, 0.5, 0.6, 0x454a54, 3.6, 1.35, -1.4, group);
    addInteriorCollider(colliders, 3.6, -1.4, 4.0, 1.3);

    triggers.push({
      action: 'sell_fish',
      prompt: 'E: Sell all fish at counter',
      x: 3.2,
      z: 0.2,
      radius: 2.2,
    });
  } else if (id === 'blacksmith') {
    label = 'HARBOR BLACKSMITH';
    w = 13;
    d = 10;
    buildShell(group, w, d, 4.8, 0xb8b2a8, 0x464e5c, checkFloor, 0x5c5854, label);

    // Roaring Forge
    addBox(3.0, 3.2, 1.6, 0x5c5854, -4.2, 1.6, -3.9, group);
    const fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 0.9, 7),
      new THREE.MeshBasicMaterial({ color: 0xff6b1a }),
    );
    fire.position.set(-4.2, 0.9, -3.1);
    group.add(fire);
    animFns.push((t) => {
      fire.scale.setScalar(0.95 + Math.sin(t * 16) * 0.12);
    });
    addInteriorCollider(colliders, -4.2, -3.9, 3.0, 1.6);

    // Anvil center-right
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.8, 9), toonMat(0x6e4726));
    stump.position.set(1.5, 0.4, -1.5);
    group.add(stump);
    addBox(1.2, 0.42, 0.5, 0x3b4048, 1.5, 1.0, -1.5, group);
    addInteriorCollider(colliders, 1.5, -1.5, 1.3, 0.9);

    addBookshelf(group, colliders, 4.4, -4.3);
    triggers.push({
      action: 'upgrade_rod',
      prompt: 'E: Upgrade Fishing Rod at Anvil',
      x: 1.5,
      z: -0.1,
      radius: 2.2,
    });
  } else if (id === 'brock_house') {
    label = "BROCK'S CABIN";
    residentNpc = 'Brock';
    residentPos = [2.6, -1.8];
    buildShell(group, w, d, 4.6, 0xd9e4ef, 0x3a587a, woodFloor, 0x466d99, label);
    addBed(group, colliders, -4.0, -2.5, 0x3a587a);
    addTableWithLamp(group, colliders, 3.4, 0.8, 0xe8eff5);
    addBookshelf(group, colliders, 0.2, -4.2);
  } else if (id === 'hazel_house') {
    label = "HAZEL'S COTTAGE";
    residentNpc = 'Hazel';
    residentPos = [2.6, -1.8];
    buildShell(group, w, d, 4.6, 0xfcebf0, 0x4b8757, woodFloor, 0xe88ba3, label);
    addBed(group, colliders, -4.0, -2.5, 0xe88ba3);
    addTableWithLamp(group, colliders, 3.4, 0.8, 0xfff5f8);
    addBookshelf(group, colliders, 0.2, -4.2);
  } else if (id === 'vix_house') {
    label = "VIX'S DEN";
    residentNpc = 'Vix';
    residentPos = [2.6, -1.8];
    buildShell(group, w, d, 4.6, 0xf2dfc2, 0x6b4526, woodFloor, 0x3f8f6a, label);
    addBed(group, colliders, -4.0, -2.5, 0x3f8f6a);
    addTableWithLamp(group, colliders, 3.4, 0.8, 0xf6e8d0);
    addBookshelf(group, colliders, 0.2, -4.2);
  } else {
    label = "SORREL'S BOATHOUSE";
    residentNpc = 'Sorrel';
    residentPos = [2.6, -1.8];
    buildShell(group, w, d, 4.6, 0xe3e8ed, 0x2f4e73, woodFloor, 0x2f5f8a, label);
    addBed(group, colliders, -4.0, -2.5, 0x2f4e73);
    addTableWithLamp(group, colliders, 3.4, 0.8, 0xd8e2ec);
    addBookshelf(group, colliders, 0.2, -4.2);
  }

  // Exit trigger on the doormat
  triggers.push({
    action: 'exit',
    prompt: 'E: Step back outside',
    x: 0,
    z: d / 2 - 0.65,
    radius: 1.8,
  });

  return {
    id,
    label,
    group,
    spawnX: 0,
    spawnZ: d / 2 - 1.45,
    bounds: {
      minX: -w / 2 + 0.55,
      maxX: w / 2 - 0.55,
      minZ: -d / 2 + 0.55,
      maxZ: d / 2 - 0.35,
    },
    colliders,
    triggers,
    residentNpc,
    residentPos,
    update(elapsed: number) {
      for (const fn of animFns) fn(elapsed);
    },
  };
}
