import * as THREE from 'three';
import { smoothCharMat } from './materials';
import type { CharacterCustomization, HairStyle } from './types';

export const DEFAULT_CUSTOMIZATION: CharacterCustomization = {
  furColor: '#e8a85a',
  bellyColor: '#fff1d6',
  hairColor: '#e8a85a',
  height: 1.0,
  assSize: 1.0,
  thighSize: 1.0,
  calfSize: 1.0,
  bellySize: 1.0,
  waistSize: 1.0,
  chestSize: 1.0,
  earSize: 1.0,
  tailSize: 1.0,
  headSize: 1.0,
  hairStyle: 'tuft',
  legwear: 'thighhighs',
  legwearColor: '#232634',
  legwearAccent: '#ffffff',
  legwearStripes: true,
  topwear: 'croptop',
  topwearColor: '#3f77b5',
  topwearAccent: '#f5d76e',
  armWarmers: false,
  bowtie: false,
  collar: false,
  glasses: false,
  hat: 'none',
  backpack: false,
  accessoryColor: '#d94c64',
};

const TEX_SIZE = 512;

function drawSymRect(
  ctx: CanvasRenderingContext2D,
  nx0: number,
  nx1: number,
  ny0: number,
  ny1: number,
  color: string,
  side: 'both' | 'front' | 'back' = 'both',
) {
  ctx.fillStyle = color;
  const cy1 = (1 - ny1) * TEX_SIZE;
  const cy0 = (1 - ny0) * TEX_SIZE;
  const h = Math.max(1, cy0 - cy1);

  if (side === 'both' || side === 'front') {
    const x0 = (0.25 + nx0 * 0.44) * TEX_SIZE;
    const x1 = (0.25 + nx1 * 0.44) * TEX_SIZE;
    ctx.fillRect(x0, cy1, Math.max(1, x1 - x0), h);
  }
  if (side === 'both' || side === 'back') {
    const x0 = (0.75 + nx0 * 0.44) * TEX_SIZE;
    const x1 = (0.75 + nx1 * 0.44) * TEX_SIZE;
    ctx.fillRect(x0, cy1, Math.max(1, x1 - x0), h);
  }
}

export function renderBodyClothingTexture(
  canvas: HTMLCanvasElement,
  custom: CharacterCustomization,
): void {
  const ctx = canvas.getContext('2d')!;
  // Fill base fur color across whole atlas (includes Tail swatch at top-right)
  ctx.fillStyle = custom.furColor;
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  // Soft front belly patch
  ctx.fillStyle = custom.bellyColor;
  ctx.beginPath();
  ctx.ellipse(0.25 * TEX_SIZE, (1 - 0.56) * TEX_SIZE, 22, 68, 0, 0, Math.PI * 2);
  ctx.fill();

  // 1. UV-Placed Legwear
  if (custom.legwear === 'thighhighs') {
    drawSymRect(ctx, -0.19, 0.19, 0.0, 0.355, custom.legwearColor);
    if (custom.legwearStripes) {
      drawSymRect(ctx, -0.19, 0.19, 0.305, 0.32, custom.legwearAccent);
      drawSymRect(ctx, -0.19, 0.19, 0.33, 0.344, custom.legwearAccent);
    }
  } else if (custom.legwear === 'kneehighs') {
    drawSymRect(ctx, -0.19, 0.19, 0.0, 0.235, custom.legwearColor);
    if (custom.legwearStripes) {
      drawSymRect(ctx, -0.19, 0.19, 0.195, 0.208, custom.legwearAccent);
      drawSymRect(ctx, -0.19, 0.19, 0.216, 0.228, custom.legwearAccent);
    }
  } else if (custom.legwear === 'anklesocks') {
    drawSymRect(ctx, -0.19, 0.19, 0.0, 0.105, custom.legwearColor);
    if (custom.legwearStripes) {
      drawSymRect(ctx, -0.19, 0.19, 0.085, 0.1, custom.legwearAccent);
    }
  } else if (custom.legwear === 'shorts') {
    drawSymRect(ctx, -0.19, 0.19, 0.335, 0.495, custom.legwearColor);
    drawSymRect(ctx, -0.19, 0.19, 0.335, 0.352, custom.legwearAccent);
    drawSymRect(ctx, -0.19, 0.19, 0.478, 0.495, custom.legwearAccent);
  } else if (custom.legwear === 'pants') {
    drawSymRect(ctx, -0.19, 0.19, 0.03, 0.495, custom.legwearColor);
    drawSymRect(ctx, -0.19, 0.19, 0.475, 0.495, custom.legwearAccent);
  }

  // 2. UV-Placed Topwear
  if (custom.topwear === 'tshirt') {
    drawSymRect(ctx, -0.19, 0.19, 0.47, 0.755, custom.topwearColor);
    // Short sleeves on arms
    drawSymRect(ctx, -0.3, -0.18, 0.62, 0.76, custom.topwearColor);
    drawSymRect(ctx, 0.18, 0.3, 0.62, 0.76, custom.topwearColor);
    // Collar & chest stripe
    drawSymRect(ctx, -0.12, 0.12, 0.61, 0.635, custom.topwearAccent, 'front');
    drawSymRect(ctx, -0.06, 0.06, 0.725, 0.755, custom.furColor, 'front');
  } else if (custom.topwear === 'croptop') {
    drawSymRect(ctx, -0.19, 0.19, 0.565, 0.755, custom.topwearColor);
    drawSymRect(ctx, -0.28, -0.18, 0.62, 0.76, custom.topwearColor);
    drawSymRect(ctx, 0.18, 0.28, 0.62, 0.76, custom.topwearColor);
    drawSymRect(ctx, -0.19, 0.19, 0.565, 0.582, custom.topwearAccent);
    drawSymRect(ctx, -0.06, 0.06, 0.725, 0.755, custom.furColor, 'front');
  } else if (custom.topwear === 'sweater') {
    drawSymRect(ctx, -0.19, 0.19, 0.46, 0.755, custom.topwearColor);
    // Full sleeves
    drawSymRect(ctx, -0.42, -0.18, 0.62, 0.76, custom.topwearColor);
    drawSymRect(ctx, 0.18, 0.42, 0.62, 0.76, custom.topwearColor);
    // Ribbed hem & cuffs
    drawSymRect(ctx, -0.19, 0.19, 0.46, 0.482, custom.topwearAccent);
    drawSymRect(ctx, -0.42, -0.39, 0.62, 0.76, custom.topwearAccent);
    drawSymRect(ctx, 0.39, 0.42, 0.62, 0.76, custom.topwearAccent);
    drawSymRect(ctx, -0.07, 0.07, 0.735, 0.755, custom.topwearAccent);
  } else if (custom.topwear === 'tank') {
    drawSymRect(ctx, -0.16, 0.16, 0.48, 0.69, custom.topwearColor);
    drawSymRect(ctx, -0.13, -0.07, 0.68, 0.755, custom.topwearColor);
    drawSymRect(ctx, 0.07, 0.13, 0.68, 0.755, custom.topwearColor);
    drawSymRect(ctx, -0.16, 0.16, 0.48, 0.5, custom.topwearAccent);
  } else if (custom.topwear === 'overalls') {
    drawSymRect(ctx, -0.19, 0.19, 0.32, 0.5, custom.topwearColor);
    drawSymRect(ctx, -0.12, 0.12, 0.49, 0.675, custom.topwearColor, 'front');
    drawSymRect(ctx, -0.12, -0.075, 0.66, 0.755, custom.topwearColor);
    drawSymRect(ctx, 0.075, 0.12, 0.66, 0.755, custom.topwearColor);
    // Pocket & brass buttons
    drawSymRect(ctx, -0.06, 0.06, 0.54, 0.6, custom.topwearAccent, 'front');
    drawSymRect(ctx, -0.11, -0.08, 0.655, 0.675, '#f2c94c', 'front');
    drawSymRect(ctx, 0.08, 0.11, 0.655, 0.675, '#f2c94c', 'front');
  }

  // 3. UV-Placed Arm Warmers
  if (custom.armWarmers) {
    drawSymRect(ctx, -0.44, -0.27, 0.62, 0.765, custom.legwearColor);
    drawSymRect(ctx, 0.27, 0.44, 0.62, 0.765, custom.legwearColor);
    if (custom.legwearStripes) {
      drawSymRect(ctx, -0.3, -0.28, 0.62, 0.765, custom.legwearAccent);
      drawSymRect(ctx, 0.28, 0.3, 0.62, 0.765, custom.legwearAccent);
      drawSymRect(ctx, -0.43, -0.41, 0.62, 0.765, custom.legwearAccent);
      drawSymRect(ctx, 0.41, 0.43, 0.62, 0.765, custom.legwearAccent);
    }
  }

  // Dedicated Pure White Eye Sclera Swatch (UV top-left corner: u in [0, 0.055], v in [0.945, 1.0])
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 28, 28);
}

export function buildHairGroup(style: HairStyle, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  if (style === 'none') return g;
  const col = new THREE.Color(colorHex).getHex();
  const mat = smoothCharMat(col);

  const addCone = (r: number, h: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const addSphere = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    g.add(m);
    return m;
  };

  // Head_017 skull true bounds: x in [-0.53, 0.53], y in [-0.06, 0.73], z in [-0.45, 0.48]
  // Eyes sit at |x| in [0.06, 0.34], y in [0.16, 0.38], z in [0.14, 0.38]
  // All hair below stays cleanly outside the skull & above y = 0.50 in front!
  if (style === 'tuft') {
    addCone(0.14, 0.34, 0, 0.79, 0.03, -0.18, 0, 0);
    addCone(0.11, 0.27, -0.13, 0.73, 0.04, -0.1, 0, 0.42);
    addCone(0.11, 0.27, 0.13, 0.73, 0.04, -0.1, 0, -0.42);
  } else if (style === 'bob') {
    // Upper crown cap above eyes + back curtain + cheek side locks
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
      mat,
    );
    cap.position.set(0, 0.34, -0.04);
    cap.rotation.x = -0.24;
    cap.scale.set(1.02, 0.92, 0.96);
    cap.castShadow = true;
    g.add(cap);
    addSphere(0.42, 0, 0.32, -0.34, 1.18, 1.06, 0.72);
    addSphere(0.15, -0.5, 0.22, -0.02, 0.58, 1.65, 0.75);
    addSphere(0.15, 0.5, 0.22, -0.02, 0.58, 1.65, 0.75);
  } else if (style === 'twintails') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
      mat,
    );
    cap.position.set(0, 0.35, -0.05);
    cap.rotation.x = -0.24;
    cap.scale.set(1.0, 0.9, 0.94);
    cap.castShadow = true;
    g.add(cap);
    for (const side of [-1, 1]) {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.036, 6, 10), smoothCharMat(0xe85a71));
      tie.position.set(side * 0.52, 0.44, -0.24);
      tie.rotation.y = Math.PI / 2;
      g.add(tie);
      addCone(0.18, 0.66, side * 0.62, 0.16, -0.3, -0.22, 0, side * 0.24);
    }
  } else if (style === 'ponytail') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
      mat,
    );
    cap.position.set(0, 0.35, -0.05);
    cap.rotation.x = -0.24;
    cap.scale.set(1.0, 0.9, 0.94);
    cap.castShadow = true;
    g.add(cap);
    addCone(0.12, 0.28, 0, 0.76, 0.02, -0.15, 0, 0);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.036, 6, 10), smoothCharMat(0x52a6e8));
    tie.position.set(0, 0.48, -0.48);
    g.add(tie);
    addCone(0.2, 0.72, 0, 0.2, -0.64, -2.55, 0, 0);
  } else if (style === 'spiky') {
    addCone(0.15, 0.38, 0, 0.82, -0.04, -0.15, 0, 0);
    addCone(0.13, 0.34, -0.19, 0.76, -0.02, -0.1, 0, 0.48);
    addCone(0.13, 0.34, 0.19, 0.76, -0.02, -0.1, 0, -0.48);
    addCone(0.14, 0.36, 0, 0.7, -0.34, -0.65, 0, 0);
    addCone(0.11, 0.28, 0, 0.72, 0.16, 0.35, 0, 0);
  } else if (style === 'fluffy') {
    const locs: Array<[number, number, number, number]> = [
      [0, 0.74, -0.02, 0.22],
      [-0.22, 0.69, 0.02, 0.18],
      [0.22, 0.69, 0.02, 0.18],
      [-0.36, 0.56, -0.14, 0.21],
      [0.36, 0.56, -0.14, 0.21],
      [0, 0.64, -0.36, 0.24],
    ];
    for (const [x, y, z, r] of locs) {
      addSphere(r, x, y, z);
    }
  }
  return g;
}

export function populateAccessoryGroups(
  custom: CharacterCustomization,
  headAcc: THREE.Group,
  neckAcc: THREE.Group,
  backAcc: THREE.Group,
): void {
  headAcc.clear();
  neckAcc.clear();
  backAcc.clear();

  const accColor = new THREE.Color(custom.accessoryColor).getHex();

  // Glasses on Head_017 (sitting cleanly in front of eye sockets)
  if (custom.glasses) {
    const frameMat = smoothCharMat(0x2a2d36);
    for (const sx of [-0.175, 0.175]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 6, 14), frameMat);
      rim.position.set(sx, 0.27, 0.37);
      headAcc.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.024, 0.024), frameMat);
    bridge.position.set(0, 0.28, 0.37);
    headAcc.add(bridge);
  }

  // Hat on Head_017 (perched cleanly above y = 0.70 crown)
  if (custom.hat === 'sunhat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.045, 16), smoothCharMat(0xe8c77b));
    brim.position.set(0, 0.71, -0.02);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.22, 14), smoothCharMat(0xe8c77b));
    crown.position.set(0, 0.83, -0.02);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.41, 0.07, 14), smoothCharMat(accColor));
    band.position.set(0, 0.76, -0.02);
    headAcc.add(brim, crown, band);
  } else if (custom.hat === 'beret') {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), smoothCharMat(accColor));
    beret.scale.set(1.15, 0.42, 1.15);
    beret.position.set(0.08, 0.76, -0.04);
    beret.rotation.z = -0.18;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 6), smoothCharMat(accColor));
    stem.position.set(0.11, 0.92, -0.04);
    headAcc.add(beret, stem);
  } else if (custom.hat === 'cap') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), smoothCharMat(accColor));
    dome.position.set(0, 0.65, -0.02);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.34), smoothCharMat(accColor));
    visor.position.set(0, 0.66, 0.42);
    visor.rotation.x = 0.14;
    headAcc.add(dome, visor);
  } else if (custom.hat === 'crown') {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.18, 6), smoothCharMat(0xf5c842));
    ring.position.set(0, 0.79, 0);
    headAcc.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 5), smoothCharMat(0xf5c842));
      tip.position.set(Math.sin(a) * 0.21, 0.94, Math.cos(a) * 0.21);
      headAcc.add(tip);
    }
  }

  // Collar & Bowtie on Neck_016
  if (custom.collar) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.034, 6, 14), smoothCharMat(accColor));
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.06, 0.02);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), smoothCharMat(0xf5c842));
    bell.position.set(0, 0.01, 0.25);
    neckAcc.add(strap, bell);
  }

  if (custom.bowtie) {
    const bowMat = smoothCharMat(accColor);
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06), bowMat);
    knot.position.set(0, 0.01, 0.26);
    const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 4), bowMat);
    wingL.rotation.z = -Math.PI / 2;
    wingL.position.set(-0.095, 0.01, 0.26);
    const wingR = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 4), bowMat);
    wingR.rotation.z = Math.PI / 2;
    wingR.position.set(0.095, 0.01, 0.26);
    neckAcc.add(knot, wingL, wingR);
  }

  // Backpack on Chest_015
  if (custom.backpack) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.28), smoothCharMat(accColor));
    pack.position.set(0, 0.16, -0.28);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.08), smoothCharMat(0xf5e2ba));
    pocket.position.set(0, 0.08, -0.43);
    backAcc.add(pack, pocket);
  }
}
