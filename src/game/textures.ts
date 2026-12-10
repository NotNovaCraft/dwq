import * as THREE from 'three';

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  pixelated = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
  } else {
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * 4-band soft cel-shading gradient map reminiscent of Nintendo 3DS titles
 * (Animal Crossing: New Leaf / Zelda ALBW / Pokemon X/Y).
 */
export function createToonGradientMap(): THREE.DataTexture {
  const shades = [108, 158, 212, 255];
  const data = new Uint8Array(shades.length * 4);
  for (let i = 0; i < shades.length; i++) {
    const v = shades[i];
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, shades.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Smooth wrap-lit gradient map for characters so curved fur & body morphs look
 * silky smooth with zero visible polygon facets.
 */
export function createSmoothCharacterGradientMap(): THREE.DataTexture {
  const steps = 16;
  const data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const v = Math.round(118 + Math.pow(t, 0.72) * 137);
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTexture(repeatX = 18, repeatY = 10): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  ctx.fillStyle = '#6db852';
  ctx.fillRect(0, 0, 64, 64);

  // Checker-ish soft meadow patches (classic Animal Crossing turf feel)
  ctx.fillStyle = '#64ad49';
  for (let y = 0; y < 64; y += 16) {
    for (let x = 0; x < 64; x += 16) {
      if (((x + y) / 16) % 2 === 0) {
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 1);
        ctx.lineTo(x + 15, y + 8);
        ctx.lineTo(x + 8, y + 15);
        ctx.lineTo(x + 1, y + 8);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Tiny crisp blades & clovers
  ctx.fillStyle = '#85cf63';
  const tufts = [
    [10, 12],
    [38, 8],
    [52, 28],
    [22, 44],
    [46, 52],
    [6, 56],
  ];
  for (const [tx, ty] of tufts) {
    ctx.fillRect(tx, ty, 2, 4);
    ctx.fillRect(tx + 3, ty + 1, 2, 3);
  }
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createSandTexture(repeatX = 16, repeatY = 2): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  ctx.fillStyle = '#eed79c';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#e2c583';
  for (let i = 0; i < 24; i++) {
    const x = (i * 19 + 5) % 60;
    const y = (i * 29 + 11) % 60;
    ctx.fillRect(x, y, 4, 2);
  }
  ctx.fillStyle = '#f7e6b7';
  for (let i = 0; i < 14; i++) {
    const x = (i * 23 + 13) % 60;
    const y = (i * 17 + 7) % 60;
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createPathTexture(repeatX = 2, repeatY = 8): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  ctx.fillStyle = '#d3b27e';
  ctx.fillRect(0, 0, 64, 64);

  // Stylized stepping stones
  const stones = [
    [6, 6, 22, 16],
    [34, 4, 24, 18],
    [10, 28, 24, 16],
    [38, 26, 20, 18],
    [4, 48, 26, 12],
    [34, 48, 24, 12],
  ];
  for (const [x, y, w, h] of stones) {
    ctx.fillStyle = '#b99768';
    ctx.fillRect(x + 1, y + 1, w, h);
    ctx.fillStyle = '#dfc393';
    ctx.fillRect(x, y, w - 2, h - 2);
  }
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createWoodPlankTexture(
  baseHex = '#a67241',
  seamHex = '#754b25',
  highlightHex = '#bf8954',
  repeatX = 1,
  repeatY = 4,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 64, 64);

  for (let y = 0; y < 64; y += 16) {
    ctx.fillStyle = highlightHex;
    ctx.fillRect(0, y + 2, 64, 3);
    ctx.fillStyle = seamHex;
    ctx.fillRect(0, y + 14, 64, 2);
    const offset = (y / 16) % 2 === 0 ? 20 : 44;
    ctx.fillRect(offset, y, 2, 16);
  }
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createRoofTileTexture(repeatX = 4, repeatY = 3): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  ctx.fillStyle = '#c4513d';
  ctx.fillRect(0, 0, 64, 64);

  for (let y = 0; y < 64; y += 16) {
    const shift = ((y / 16) % 2) * 8;
    for (let x = -8; x < 72; x += 16) {
      ctx.fillStyle = '#d9644f';
      ctx.beginPath();
      ctx.arc(x + shift + 8, y + 10, 7, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#963526';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + shift + 8, y + 10, 7, 0, Math.PI);
      ctx.stroke();
    }
  }
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createStoneTexture(repeatX = 3, repeatY = 6): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  ctx.fillStyle = '#ebe6da';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#d8d1c2';
  for (let y = 0; y < 64; y += 16) {
    ctx.fillRect(0, y + 14, 64, 2);
    const offset = ((y / 16) % 2) * 16;
    ctx.fillRect(offset + 14, y, 2, 16);
    ctx.fillRect((offset + 46) % 64, y, 2, 16);
  }
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createWaterTexture(repeatX = 14, repeatY = 7): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  ctx.fillStyle = '#2d93dc';
  ctx.fillRect(0, 0, 64, 64);

  // Stylized Wind Waker / 3DS wave crescents
  ctx.strokeStyle = '#6ec6ff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const arcs = [
    [16, 18],
    [48, 34],
    [20, 50],
    [52, 10],
  ];
  for (const [ax, ay] of arcs) {
    ctx.beginPath();
    ctx.arc(ax, ay, 10, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();
  }
  ctx.strokeStyle = '#9fe0ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(34, 44, 6, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  return finalizeTexture(canvas, repeatX, repeatY, false);
}

export function createBlobShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(18, 28, 36, 0.42)');
  grad.addColorStop(0.65, 'rgba(18, 28, 36, 0.22)');
  grad.addColorStop(1, 'rgba(18, 28, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPlazaTexture(repeatX = 9, repeatY = 6): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  ctx.fillStyle = '#c5b8a3';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 16) {
    for (let x = 0; x < 64; x += 16) {
      const alt = ((x + y) / 16) % 2 === 0;
      ctx.fillStyle = alt ? '#dbd0bd' : '#cfc2ae';
      ctx.fillRect(x + 1, y + 1, 14, 14);
      ctx.fillStyle = '#ede4d5';
      ctx.fillRect(x + 2, y + 2, 12, 2);
    }
  }
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export function createClockFaceTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64);
  ctx.fillStyle = '#fdf7e3';
  ctx.beginPath();
  ctx.arc(32, 32, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c4228';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#3b2b1a';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillRect(32 + Math.sin(a) * 23 - 1.5, 32 - Math.cos(a) * 23 - 1.5, 3, 3);
  }
  ctx.strokeStyle = '#2a221c';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(32, 32);
  ctx.lineTo(32, 14);
  ctx.moveTo(32, 32);
  ctx.lineTo(44, 34);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSignTexture(
  label: string,
  bgHex = '#f5e2ba',
  borderHex = '#6e4522',
  textHex = '#4a2912',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = borderHex;
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = bgHex;
  ctx.fillRect(6, 6, 244, 52);
  ctx.strokeStyle = '#b38148';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 236, 44);

  ctx.fillStyle = textHex;
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

