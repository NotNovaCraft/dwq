import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CustomizePanel } from '../components/CustomizePanel';
import { RobloxInventory } from '../components/RobloxInventory';
import {
  animateCharacters,
  applyCharacterCustomization,
  createCharacterEntry,
  dressCharacter,
  loadCharacterTemplate,
} from './characterRig';
import { DEFAULT_CUSTOMIZATION } from './customization';
import {
  AFFECTION_TIERS,
  DECOR_COST,
  FISH_TABLE,
  NPC_REWARD,
  NPCS,
  tierOf,
} from './data';
import { buildInteriorRoom } from './interiors';
import type {
  CharacterCustomization,
  CharacterEntry,
  CharacterTemplate,
  DecorName,
  DialogueState,
  DoorPortal,
  FishDef,
  FishState,
  GameMode,
  HudSnapshot,
  InteriorRoom,
  InteriorTrigger,
  InventoryItem,
  NpcRuntime,
  OutdoorInteractable,
} from './types';
import { addBox, buildHarborWorld, createDecorMesh, inYardPlot, toonMat } from './world';

const CUSTOM_STORAGE_KEY = 'furry-harbor-custom-v1';

function loadSavedCustomization(): CharacterCustomization {
  try {
    const raw = window.localStorage.getItem(CUSTOM_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_CUSTOMIZATION, ...JSON.parse(raw) };
    }
  } catch {
    // ignore storage parse failures
  }
  return { ...DEFAULT_CUSTOMIZATION };
}

function fishIcon(name: string): string {
  switch (name) {
    case 'Golden Koi':
      return '🐠';
    case 'Eel':
      return '🐍';
    case 'Trout':
    case 'Bass':
      return '🐟';
    default:
      return '🐡';
  }
}

function fishColorHex(name: string): number {
  switch (name) {
    case 'Golden Koi':
      return 0xffc833;
    case 'Eel':
      return 0x3a4860;
    case 'Trout':
      return 0xd6899a;
    case 'Bass':
      return 0x3b8a4b;
    case 'Perch':
      return 0x89aa4f;
    default:
      return 0x9bb8d4;
  }
}

const DAY_TOP = new THREE.Color(0x47a4f5);
const DAY_HORIZON = new THREE.Color(0xb6e4ff);
const DUSK_TOP = new THREE.Color(0x525d99);
const DUSK_HORIZON = new THREE.Color(0xf7a278);
const NIGHT_TOP = new THREE.Color(0x091026);
const NIGHT_HORIZON = new THREE.Color(0x1a284d);
const SUN_DAY = new THREE.Color(0xfff5dc);
const SUN_DUSK = new THREE.Color(0xffb478);
const SUN_NIGHT = new THREE.Color(0x7c9ad8);
const INTERIOR_BG = new THREE.Color(0x191522);

interface GameEngineApi {
  chatWithCurrentNpc: () => void;
  openGiftMenu: () => void;
  giveFishToCurrentNpc: (fishName: string) => void;
  backToMainDialogue: () => void;
  sellAllFish: () => void;
  upgradeRod: () => void;
  closeDialogue: () => void;
  updateCustomization: (next: CharacterCustomization) => void;
  selectHotbarSlot: (idx: number) => void;
  swapBackpackItem: (bpIdx: number, targetHotbarIdx?: number) => void;
  useEquippedItem: () => void;
}

const INITIAL_HOTBAR: Array<InventoryItem | null> = [
  { id: 'tool_rod', name: 'Fishing Rod', category: 'tool', count: 1, icon: '🎣' },
  { id: 'tool_lantern', name: 'Lantern', category: 'tool', count: 1, icon: '🏮' },
  { id: 'tool_hammer', name: 'Yard Hammer', category: 'tool', count: 1, icon: '🔨' },
  null,
  null,
  null,
  null,
  null,
  null,
];

export function FurryHarborGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<GameEngineApi | null>(null);

  const [customization, setCustomization] = useState<CharacterCustomization>(() =>
    loadSavedCustomization(),
  );
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [backpackOpen, setBackpackOpen] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>({
    coins: 30,
    day: 1,
    hour: 8,
    rod: 1,
    inventory: {},
    hotbar: INITIAL_HOTBAR,
    backpack: [],
    equippedSlot: 0,
    prompt: '',
    mode: 'play',
    fishState: 'idle',
    reelZoneLeftPct: 40,
    reelZoneWidthPct: 20,
    reelCursorPct: 0,
    reelTitle: 'Reel it in!',
    toast: null,
  });
  const [dialogue, setDialogue] = useState<DialogueState | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      340,
    );

    const hemi = new THREE.HemisphereLight(0xdff4ff, 0x5c7a49, 0.85);
    const sun = new THREE.DirectionalLight(0xfff5dc, 0.9);
    sun.position.set(20, 30, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -34;
    sun.shadow.camera.right = 34;
    sun.shadow.camera.top = 34;
    sun.shadow.camera.bottom = -34;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 95;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    scene.add(hemi, sun, sun.target);

    // Stylized 3DS sky gradient dome
    const skyTopColor = new THREE.Color().copy(DAY_TOP);
    const skyHorizonColor = new THREE.Color().copy(DAY_HORIZON);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTopColor: { value: skyTopColor },
        uHorizonColor: { value: skyHorizonColor },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = pow(clamp(h, 0.0, 1.0), 0.65);
          gl_FragColor = vec4(mix(uHorizonColor, uTopColor, t), 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(240, 24, 16), skyMat);
    scene.add(skyDome);

    const outdoorGroup = new THREE.Group();
    scene.add(outdoorGroup);
    const world = buildHarborWorld(outdoorGroup);

    const registry: CharacterEntry[] = [];
    const npcs: NpcRuntime[] = NPCS.map((def) => {
      const entry = createCharacterEntry(
        def.fur,
        def.belly,
        def.cloth,
        def.hat,
        def.species,
        scene,
        registry,
      );
      return { ...def, root: entry.root, entry };
    });

    const playerEntry = createCharacterEntry(
      0xe0a050,
      0xfff1d6,
      0x3f77b5,
      0xc4a24a,
      'fox',
      scene,
      registry,
    );
    let currentCustom = loadSavedCustomization();
    playerEntry.customization = currentCustom;
    const player = playerEntry.root;
    player.position.set(-8, 0, 6);
    player.rotation.y = Math.PI / 2;

    const rodPivot = new THREE.Group();
    rodPivot.rotation.order = 'YXZ';
    addBox(0.045, 2.2, 0.045, 0x7a4a22, 0, 1.05, 0, rodPivot);
    const rodTip = new THREE.Object3D();
    rodTip.position.set(0, 2.15, 0);
    rodPivot.add(rodTip);
    scene.add(rodPivot);

    // Held non-rod 3D items (Lantern, Yard Hammer, Fish, Cider, Pastry)
    const heldItemPivot = new THREE.Group();
    heldItemPivot.rotation.order = 'YXZ';
    scene.add(heldItemPivot);

    const heldLantern = new THREE.Group();
    addBox(0.04, 0.22, 0.04, 0x4b3b2c, 0, 0.11, 0, heldLantern);
    addBox(0.22, 0.28, 0.22, 0x2f343f, 0, -0.08, 0, heldLantern);
    const lanternCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.2, 0.15),
      new THREE.MeshBasicMaterial({ color: 0xffd166 }),
    );
    lanternCore.position.set(0, -0.08, 0);
    const lanternLight = new THREE.PointLight(0xffb85c, 0, 18, 1.5);
    lanternLight.position.set(0, -0.08, 0);
    heldLantern.add(lanternCore, lanternLight);
    heldLantern.visible = false;
    heldItemPivot.add(heldLantern);

    const heldHammer = new THREE.Group();
    addBox(0.05, 0.72, 0.05, 0x8b5a2b, 0, 0.3, 0, heldHammer);
    addBox(0.16, 0.18, 0.36, 0x6f7987, 0, 0.64, 0.04, heldHammer);
    heldHammer.visible = false;
    heldItemPivot.add(heldHammer);

    const heldFishGroup = new THREE.Group();
    const heldFishBodyMat = toonMat(0x9bb8d4);
    const fishBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), heldFishBodyMat);
    fishBody.scale.set(0.6, 0.9, 1.6);
    fishBody.position.set(0, 0.12, 0.16);
    const fishTail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 5), heldFishBodyMat);
    fishTail.rotation.x = Math.PI / 2;
    fishTail.position.set(0, 0.12, -0.1);
    heldFishGroup.add(fishBody, fishTail);
    heldFishGroup.visible = false;
    heldItemPivot.add(heldFishGroup);

    const heldCider = new THREE.Group();
    const mugBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.1, 0.22, 10),
      toonMat(0x8b542b),
    );
    mugBody.position.set(0, 0.1, 0.08);
    const mugFoam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.05, 10),
      toonMat(0xf8edd1),
    );
    mugFoam.position.set(0, 0.21, 0.08);
    heldCider.add(mugBody, mugFoam);
    heldCider.visible = false;
    heldItemPivot.add(heldCider);

    const heldPastry = new THREE.Group();
    const pastryBase = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), toonMat(0xe2a858));
    pastryBase.scale.set(1.15, 0.65, 1.15);
    pastryBase.position.set(0, 0.08, 0.12);
    const pastryGlaze = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), toonMat(0xe85a71));
    pastryGlaze.scale.set(1.05, 0.4, 1.05);
    pastryGlaze.position.set(0, 0.12, 0.12);
    heldPastry.add(pastryBase, pastryGlaze);
    heldPastry.visible = false;
    heldItemPivot.add(heldPastry);

    // Fishing props (two-tone 3DS bobber, water ripple & fish shadow)
    const bobber = new THREE.Group();
    const bobberLower = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      toonMat(0xe83b3b),
    );
    bobberLower.castShadow = true;
    const bobberCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 10, 8),
      toonMat(0xfafafa),
    );
    bobberCap.position.y = 0.06;
    bobber.add(bobberLower, bobberCap);
    bobber.visible = false;
    scene.add(bobber);

    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    });
    const bobberRipple = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.28, 16), rippleMat);
    bobberRipple.rotation.x = -Math.PI / 2;
    bobberRipple.visible = false;
    scene.add(bobberRipple);

    const fishShadow = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshBasicMaterial({
        color: 0x0b2942,
        transparent: true,
        opacity: 0.52,
      }),
    );
    fishShadow.scale.set(0.65, 0.14, 1.65);
    fishShadow.visible = false;
    scene.add(fishShadow);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const fishingLine = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color: 0xffffff }),
    );
    fishingLine.visible = false;
    fishingLine.frustumCulled = false;
    scene.add(fishingLine);

    // Mutable game state
    const affection: Record<string, number> = {};
    npcs.forEach((n) => {
      affection[n.name] = 0;
    });

    let hour = 8;
    let day = 1;
    let coins = 30;
    let rod = 1;
    let currentNpc: NpcRuntime | null = null;
    const hotbar: Array<InventoryItem | null> = INITIAL_HOTBAR.map((item) =>
      item ? { ...item } : null,
    );
    const backpack: InventoryItem[] = [];
    let equippedSlot: number | null = 0;
    const inv: Record<string, number> = {};
    const lastChat: Record<string, number> = {};
    const lastGift: Record<string, number> = {};
    const gotGift: Record<string, boolean> = {};
    const unlocked = new Set<DecorName>(['Crate', 'Rug', 'Plant', 'Lamp']);
    const placed: THREE.Group[] = [];

    const syncInvFromSlots = () => {
      Object.keys(inv).forEach((k) => {
        delete inv[k];
      });
      for (const slot of hotbar) {
        if (slot && slot.category === 'fish' && slot.count > 0) {
          inv[slot.name] = (inv[slot.name] || 0) + slot.count;
        }
      }
      for (const item of backpack) {
        if (item.category === 'fish' && item.count > 0) {
          inv[item.name] = (inv[item.name] || 0) + item.count;
        }
      }
    };

    const addInventoryItem = (newItem: InventoryItem) => {
      for (const slot of hotbar) {
        if (slot && slot.id === newItem.id) {
          slot.count += newItem.count;
          syncInvFromSlots();
          return;
        }
      }
      for (const bpItem of backpack) {
        if (bpItem.id === newItem.id) {
          bpItem.count += newItem.count;
          syncInvFromSlots();
          return;
        }
      }
      const emptyIdx = hotbar.findIndex((s) => s === null);
      if (emptyIdx >= 0) {
        hotbar[emptyIdx] = { ...newItem };
      } else {
        backpack.push({ ...newItem });
      }
      syncInvFromSlots();
    };

    const removeOneByName = (name: string): boolean => {
      for (let i = 0; i < hotbar.length; i++) {
        const slot = hotbar[i];
        if (slot && slot.name === name && slot.count > 0) {
          slot.count -= 1;
          if (slot.count <= 0) {
            hotbar[i] = null;
            if (equippedSlot === i) equippedSlot = null;
          }
          syncInvFromSlots();
          return true;
        }
      }
      for (let i = 0; i < backpack.length; i++) {
        if (backpack[i].name === name && backpack[i].count > 0) {
          backpack[i].count -= 1;
          if (backpack[i].count <= 0) backpack.splice(i, 1);
          syncInvFromSlots();
          return true;
        }
      }
      return false;
    };

    const equipToolById = (id: string) => {
      const hIdx = hotbar.findIndex((s) => s?.id === id);
      if (hIdx >= 0) {
        equippedSlot = hIdx;
        return;
      }
      const bIdx = backpack.findIndex((s) => s.id === id);
      if (bIdx >= 0) {
        const emptyIdx = hotbar.findIndex((s) => s === null);
        const targetIdx = emptyIdx >= 0 ? emptyIdx : 0;
        const displaced = hotbar[targetIdx];
        hotbar[targetIdx] = backpack[bIdx];
        backpack.splice(bIdx, 1);
        if (displaced) backpack.push(displaced);
        equippedSlot = targetIdx;
      }
    };

    let mode: GameMode = 'play';
    let yaw = 0;
    let pitch = 0.35;
    let targetCamDist = 9;
    let camDist = 9;
    let dragging = false;
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist: number | null = null;
    const keys: Record<string, boolean> = {};

    let fishState: FishState = 'idle';
    let fishTimer = 0;
    let biteTimer = 0;
    let reelCenter = 0.5;
    let reelWidth = 0.2;
    let reelPos = 0;
    let reelDir = 1;
    let reelTitle = 'Reel it in!';

    let ghostDecor: THREE.Group | null = null;
    let decorIdx = 0;
    let decorRot = 0;

    let toastText: string | null = null;
    let toastTimer: number | undefined;
    let template: CharacterTemplate | null = null;
    let disposed = false;

    let activeInterior: InteriorRoom | null = null;
    let outdoorReturn = { x: -15, z: -8.1, rotY: 0 };
    let insideEnteredAt = 0;

    const showToast = (msg: string) => {
      toastText = msg;
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        toastText = null;
      }, 2800);
    };

    const getDecorList = (): DecorName[] => Array.from(unlocked);

    const setGhostDecor = () => {
      if (ghostDecor) outdoorGroup.remove(ghostDecor);
      const list = getDecorList();
      const name = list[decorIdx % list.length];
      ghostDecor = createDecorMesh(name);
      ghostDecor.rotation.y = decorRot;
      outdoorGroup.add(ghostDecor);
    };

    const toggleDecor = () => {
      if (activeInterior) {
        showToast('Step outside to decorate your yard.');
        return;
      }
      if (mode === 'decor') {
        mode = 'play';
        if (ghostDecor) outdoorGroup.remove(ghostDecor);
        ghostDecor = null;
        return;
      }
      if (mode !== 'play') return;
      equipToolById('tool_hammer');
      mode = 'decor';
      decorIdx = 0;
      decorRot = 0;
      setGhostDecor();
      showToast('Decorating: [ ] choose · R rotate · Enter place · X remove nearest · T done');
    };

    const pickFish = (): FishDef => {
      const night = hour >= 20 || hour < 5;
      const dusk = (hour >= 5 && hour < 8) || (hour >= 17 && hour < 20);
      const weights = FISH_TABLE.map((f) => {
        let w = { c: 55, u: 30, r: 12, l: 3 }[f.rarity];
        if (f.rarity !== 'c') w *= 1 + 0.3 * (rod - 1);
        if (f.name === 'Eel' && night) w *= 3;
        if (f.name === 'Golden Koi' && dusk) w *= 3;
        return w;
      });
      let r = Math.random() * weights.reduce((a, b) => a + b, 0);
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i];
        if (r < 0) return FISH_TABLE[i];
      }
      return FISH_TABLE[0];
    };

    const endFish = () => {
      fishState = 'idle';
      bobber.visible = false;
      bobberRipple.visible = false;
      fishShadow.visible = false;
      fishingLine.visible = false;
    };

    const handleFishKey = () => {
      if (fishState === 'bite') {
        fishState = 'reel';
        reelPos = 0;
        reelDir = 1;
        reelWidth = 0.14 + 0.04 * rod;
        reelCenter = 0.2 + Math.random() * 0.6;
        reelTitle = 'Press Space in the green!';
      } else if (fishState === 'reel') {
        const ok = Math.abs(reelPos - reelCenter) < reelWidth / 2;
        endFish();
        if (ok) {
          const caught = pickFish();
          addInventoryItem({
            id: `fish_${caught.name}`,
            name: caught.name,
            category: 'fish',
            count: 1,
            icon: fishIcon(caught.name),
            value: caught.value,
          });
          showToast(`Caught a ${caught.name}! Added to your inventory (${caught.value}c)`);
        } else {
          showToast('It got away…');
        }
      } else if (fishState === 'cast') {
        showToast('Too early! Wait for the “!”.');
        endFish();
      }
    };

    const startFish = () => {
      if (activeInterior) return;
      if (fishState !== 'idle') {
        endFish();
        return;
      }
      if (player.position.z < 8.5) {
        showToast('Head to the dock or the shoreline to fish.');
        return;
      }
      equipToolById('tool_rod');
      fishState = 'cast';
      playerEntry.castElapsed = 0;
      fishTimer = 2 + Math.random() * 4;
    };

    const enterBuilding = (door: DoorPortal) => {
      if (mode === 'decor') toggleDecor();
      if (fishState !== 'idle') endFish();
      outdoorReturn = { x: door.exitX, z: door.exitZ, rotY: door.exitRotY };
      outdoorGroup.visible = false;
      skyDome.visible = false;
      scene.fog = null;
      scene.background = INTERIOR_BG;
      activeInterior = buildInteriorRoom(door.id);
      scene.add(activeInterior.group);
      player.position.set(activeInterior.spawnX, 0, activeInterior.spawnZ);
      player.rotation.y = Math.PI;
      playerEntry.hasPrevPos = false;
      yaw = 0;
      pitch = 0.44;
      targetCamDist = Math.min(targetCamDist, 10.5);
      insideEnteredAt = performance.now();
      showToast(`Entered ${door.label}`);
    };

    const exitBuilding = () => {
      if (!activeInterior) return;
      scene.remove(activeInterior.group);
      activeInterior = null;
      outdoorGroup.visible = true;
      skyDome.visible = true;
      player.position.set(outdoorReturn.x, 0, outdoorReturn.z);
      player.rotation.y = outdoorReturn.rotY;
      playerEntry.hasPrevPos = false;
      // Restore NPC outdoor positions cleanly
      npcs.forEach((n) => {
        let target: [number, number] | null = n.schedule[n.schedule.length - 1].pos;
        for (const stop of n.schedule) {
          if (hour >= stop.hour) target = stop.pos;
        }
        if (target) {
          n.root.visible = true;
          n.root.position.set(target[0], 0, target[1]);
        } else {
          n.root.visible = false;
        }
      });
    };

    const sellInventoryFish = (): number => {
      let total = 0;
      for (let i = 0; i < hotbar.length; i++) {
        const slot = hotbar[i];
        if (slot && slot.category === 'fish') {
          const def = FISH_TABLE.find((f) => f.name === slot.name);
          total += slot.count * (slot.value ?? def?.value ?? 0);
          hotbar[i] = null;
          if (equippedSlot === i) equippedSlot = null;
        }
      }
      for (let i = backpack.length - 1; i >= 0; i--) {
        const item = backpack[i];
        if (item.category === 'fish') {
          const def = FISH_TABLE.find((f) => f.name === item.name);
          total += item.count * (item.value ?? def?.value ?? 0);
          backpack.splice(i, 1);
        }
      }
      syncInvFromSlots();
      coins += total;
      return total;
    };

    const useEquippedItem = () => {
      if (equippedSlot === null) return;
      const item = hotbar[equippedSlot];
      if (!item) return;
      if (item.id === 'tool_rod') {
        startFish();
      } else if (item.id === 'tool_hammer') {
        toggleDecor();
      } else if (item.id === 'tool_lantern') {
        showToast('Your Harbor Lantern lights up the shore!');
      } else if (item.category === 'consumable') {
        item.count -= 1;
        if (item.count <= 0) {
          hotbar[equippedSlot] = null;
          equippedSlot = null;
        }
        if (item.id === 'consumable_cider') {
          showToast('Sipping Spiced Harbor Cider! Warm and cozy.');
        } else {
          showToast('Ate a flaky Berry Pastry! Fresh from Hazel’s oven.');
        }
      }
    };

    const findNearestDoor = (): DoorPortal | null => {
      if (activeInterior) return null;
      let best: DoorPortal | null = null;
      let bestDist = 1.95;
      for (const d of world.doors) {
        const dist = Math.hypot(player.position.x - d.doorX, player.position.z - d.doorZ);
        if (dist < bestDist) {
          bestDist = dist;
          best = d;
        }
      }
      return best;
    };

    const findNearestOutdoorInteractable = (): OutdoorInteractable | null => {
      if (activeInterior) return null;
      let best: OutdoorInteractable | null = null;
      let bestDist = Infinity;
      for (const item of world.interactables) {
        const dist = Math.hypot(player.position.x - item.x, player.position.z - item.z);
        if (dist < item.radius && dist < bestDist) {
          bestDist = dist;
          best = item;
        }
      }
      return best;
    };

    const findNearestInteriorTrigger = (): InteriorTrigger | null => {
      if (!activeInterior) return null;
      let best: InteriorTrigger | null = null;
      let bestDist = Infinity;
      for (const trig of activeInterior.triggers) {
        const dist = Math.hypot(player.position.x - trig.x, player.position.z - trig.z);
        if (dist < trig.radius && dist < bestDist) {
          bestDist = dist;
          best = trig;
        }
      }
      return best;
    };

    const findNearestNpc = (): NpcRuntime | null => {
      let best: NpcRuntime | null = null;
      let bestDist = 3.2;
      npcs.forEach((n) => {
        if (!n.root.visible) return;
        const d = n.root.position.distanceTo(player.position);
        if (d < bestDist) {
          bestDist = d;
          best = n;
        }
      });
      return best;
    };

    const publishDialogue = (
      npc: NpcRuntime | null,
      message: string,
      view: 'main' | 'gift' = 'main',
    ) => {
      if (!npc) {
        setDialogue(null);
        return;
      }
      const aff = Math.round(affection[npc.name]);
      const giftOptions = Object.keys(inv)
        .filter((k) => inv[k] > 0)
        .map((k) => ({ name: k, count: inv[k] }));
      setDialogue({
        npcName: npc.name,
        role: npc.role,
        message,
        affection: aff,
        tierLabel: AFFECTION_TIERS[tierOf(aff)],
        view,
        giftOptions,
        alreadyGiftedToday: lastGift[npc.name] === day,
        isShopkeeper: npc.name === 'Vix',
        rodLevel: rod,
      });
    };

    const openTalk = (npc: NpcRuntime, msg: string) => {
      currentNpc = npc;
      mode = 'talk';
      publishDialogue(npc, msg, 'main');
    };

    const closeTalk = () => {
      mode = 'play';
      currentNpc = null;
      setDialogue(null);
    };

    apiRef.current = {
      chatWithCurrentNpc: () => {
        if (!currentNpc) return;
        if (lastChat[currentNpc.name] !== day) {
          lastChat[currentNpc.name] = day;
          affection[currentNpc.name] = Math.min(100, affection[currentNpc.name] + 4);
        }
        let msg = currentNpc.lines[tierOf(affection[currentNpc.name])];
        if (placed.length >= 5 && Math.random() < 0.5) {
          msg = 'I love what you’ve done with your yard!';
        }
        if (affection[currentNpc.name] >= 40 && !gotGift[currentNpc.name]) {
          gotGift[currentNpc.name] = true;
          const reward = NPC_REWARD[currentNpc.name];
          if (reward) {
            unlocked.add(reward);
            msg = `I made something for you: a ${reward} for your yard! (Unlocked)`;
          }
        }
        publishDialogue(currentNpc, msg, 'main');
      },
      openGiftMenu: () => {
        if (!currentNpc) return;
        publishDialogue(currentNpc, '', 'gift');
      },
      giveFishToCurrentNpc: (fishName: string) => {
        if (!currentNpc || !removeOneByName(fishName)) return;
        lastGift[currentNpc.name] = day;
        const gain = fishName === 'Golden Koi' ? 25 : fishName === currentNpc.like ? 14 : 5;
        affection[currentNpc.name] = Math.min(100, affection[currentNpc.name] + gain);
        publishDialogue(
          currentNpc,
          gain >= 14 ? 'Oh wow, my favorite! Thank you!' : 'Thanks, that’s kind of you.',
          'main',
        );
      },
      backToMainDialogue: () => {
        if (!currentNpc) return;
        publishDialogue(currentNpc, '', 'main');
      },
      sellAllFish: () => {
        if (!currentNpc) return;
        const total = sellInventoryFish();
        publishDialogue(
          currentNpc,
          total > 0 ? `Here’s ${total} coins for the lot!` : 'Nothing to sell yet.',
          'main',
        );
      },
      upgradeRod: () => {
        if (!currentNpc) return;
        if (rod >= 4) {
          publishDialogue(currentNpc, 'That’s the best rod I’ve got!', 'main');
        } else if (coins < rod * 100) {
          publishDialogue(currentNpc, `Come back with ${rod * 100} coins.`, 'main');
        } else {
          coins -= rod * 100;
          rod += 1;
          publishDialogue(
            currentNpc,
            'Rod upgraded: wider catch zone, better odds!',
            'main',
          );
        }
      },
      closeDialogue: closeTalk,
      updateCustomization: (next: CharacterCustomization) => {
        currentCustom = { ...next };
        try {
          window.localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(currentCustom));
        } catch {
          // ignore quota errors
        }
        applyCharacterCustomization(playerEntry, currentCustom);
      },
      selectHotbarSlot: (idx: number) => {
        if (idx < 0 || idx >= hotbar.length) return;
        if (!hotbar[idx]) {
          equippedSlot = null;
          return;
        }
        equippedSlot = equippedSlot === idx ? null : idx;
      },
      swapBackpackItem: (bpIdx: number, targetHotbarIdx?: number) => {
        if (bpIdx < 0 || bpIdx >= backpack.length) return;
        const bpItem = backpack[bpIdx];
        const slotIdx =
          targetHotbarIdx !== undefined
            ? targetHotbarIdx
            : hotbar.findIndex((s) => s === null) >= 0
              ? hotbar.findIndex((s) => s === null)
              : equippedSlot ?? 3;
        const existing = hotbar[slotIdx];
        hotbar[slotIdx] = bpItem;
        backpack.splice(bpIdx, 1);
        if (existing) backpack.push(existing);
        equippedSlot = slotIdx;
      },
      useEquippedItem,
    };

    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (/^[1-9]$/.test(k) && mode !== 'talk') {
        const idx = Number(k) - 1;
        apiRef.current?.selectHotbarSlot(idx);
        return;
      }
      if (k === 'c' && mode !== 'talk') {
        setCustomizeOpen((v) => !v);
      } else if (k === 'b' && mode !== 'talk') {
        setBackpackOpen((v) => !v);
      } else if (k === 'g' && mode === 'play') {
        useEquippedItem();
      } else if (k === ' ') {
        e.preventDefault();
        if (mode === 'play') handleFishKey();
      } else if (k === 'f' && mode === 'play') {
        startFish();
      } else if (k === 'e') {
        if (mode === 'talk') closeTalk();
        else if (mode === 'play') {
          const n = findNearestNpc();
          if (n) {
            openTalk(n, n.lines[tierOf(affection[n.name])]);
          } else if (activeInterior) {
            const trig = findNearestInteriorTrigger();
            if (trig) {
              if (trig.action === 'exit') {
                exitBuilding();
              } else if (trig.action === 'sleep') {
                day += 1;
                hour = 7;
                showToast(`Good morning! Day ${day} — rested and ready.`);
              } else if (trig.action === 'buy_cider') {
                if (coins < 10) showToast('Need 10 coins for a Spiced Cider.');
                else {
                  coins -= 10;
                  addInventoryItem({
                    id: 'consumable_cider',
                    name: 'Spiced Cider',
                    category: 'consumable',
                    count: 1,
                    icon: '🍺',
                    value: 10,
                  });
                  showToast('Bought Spiced Cider! Stored in your inventory (G to drink).');
                }
              } else if (trig.action === 'buy_pastry') {
                if (coins < 15) showToast('Need 15 coins for a Berry Pastry.');
                else {
                  coins -= 15;
                  addInventoryItem({
                    id: 'consumable_pastry',
                    name: 'Berry Pastry',
                    category: 'consumable',
                    count: 1,
                    icon: '🥐',
                    value: 15,
                  });
                  showToast('Bought Berry Pastry! Stored in your inventory (G to eat).');
                }
              } else if (trig.action === 'sell_fish') {
                const total = sellInventoryFish();
                showToast(total > 0 ? `Sold fish for ${total} coins!` : 'No fish to sell.');
              } else if (trig.action === 'upgrade_rod') {
                if (rod >= 4) showToast('Your fishing rod is already max level!');
                else if (coins < rod * 100) showToast(`Need ${rod * 100} coins to upgrade rod.`);
                else {
                  coins -= rod * 100;
                  rod += 1;
                  showToast(`Forged Rod Lv ${rod}! Wider catch zone & better odds!`);
                }
              } else if (trig.action === 'town_stats') {
                showToast(
                  `Day ${day} · ${coins} coins · Rod Lv ${rod} · ${placed.length} yard decor`,
                );
              }
            }
          } else {
            const door = findNearestDoor();
            if (door) {
              enterBuilding(door);
            } else {
              const item = findNearestOutdoorInteractable();
              if (item) {
                if (item.id === 'shipping_bin') {
                  const total = sellInventoryFish();
                  showToast(
                    total > 0 ? `Shipped fish for ${total} coins!` : 'Shipping Bin is empty.',
                  );
                } else if (item.id === 'notice_board') {
                  const tip =
                    hour >= 20 || hour < 5
                      ? 'Notice: Rare Eels bite best in the harbor after 8 PM!'
                      : hour >= 17
                        ? 'Notice: Golden Koi shimmer near the piers at dusk!'
                        : 'Notice: Everyone gathers at the Salted Anchor Saloon at 7 PM!';
                  showToast(tip);
                } else if (item.id === 'wishing_well') {
                  if (coins < 1) showToast('Need 1 coin to make a wish.');
                  else {
                    coins -= 1;
                    showToast('Plink! You tossed a lucky coin into the Wishing Well.');
                  }
                }
              }
            }
          }
        }
      } else if (k === 't') {
        toggleDecor();
      } else if (mode === 'decor') {
        const list = getDecorList();
        if (k === '[') {
          decorIdx = (decorIdx + list.length - 1) % list.length;
          setGhostDecor();
        } else if (k === ']') {
          decorIdx = (decorIdx + 1) % list.length;
          setGhostDecor();
        } else if (k === 'r' && ghostDecor) {
          decorRot += Math.PI / 4;
          ghostDecor.rotation.y = decorRot;
        } else if (k === 'enter' && ghostDecor) {
          const nm = list[decorIdx % list.length];
          const cost = DECOR_COST[nm];
          if (!inYardPlot(ghostDecor.position.x, ghostDecor.position.z)) {
            showToast('Keep it inside your yard.');
          } else if (coins < cost) {
            showToast(`Need ${cost} coins.`);
          } else {
            coins -= cost;
            const mesh = createDecorMesh(nm);
            mesh.position.copy(ghostDecor.position);
            mesh.rotation.y = decorRot;
            mesh.userData.name = nm;
            outdoorGroup.add(mesh);
            placed.push(mesh);
          }
        } else if (k === 'x' && ghostDecor) {
          let best: THREE.Group | null = null;
          let bestDist = 3;
          placed.forEach((m) => {
            const d = m.position.distanceTo(ghostDecor!.position);
            if (d < bestDist) {
              bestDist = d;
              best = m;
            }
          });
          if (best) {
            const target = best as THREE.Group;
            outdoorGroup.remove(target);
            placed.splice(placed.indexOf(target), 1);
            const nm = target.userData.name as DecorName;
            coins += Math.floor((DECOR_COST[nm] || 0) / 2);
          }
        }
      } else if (k === '=' || k === '+') {
        targetCamDist = THREE.MathUtils.clamp(targetCamDist * 0.85, 3.2, 34);
      } else if (k === '-' || k === '_') {
        targetCamDist = THREE.MathUtils.clamp(targetCamDist / 0.85, 3.2, 34);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        dragging = true;
        lastPinchDist = null;
      } else if (activePointers.size === 2) {
        dragging = false;
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = null;
      if (activePointers.size === 0) dragging = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist && d > 0) {
          targetCamDist = THREE.MathUtils.clamp(targetCamDist * (lastPinchDist / d), 3.2, 34);
        }
        lastPinchDist = d;
        return;
      }
      if (!dragging) return;
      yaw -= e.movementX * 0.006;
      pitch = Math.max(0.08, Math.min(1.15, pitch + e.movementY * 0.004));
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      targetCamDist = THREE.MathUtils.clamp(targetCamDist * Math.exp(delta * 0.0012), 3.2, 34);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);

    // Load GLB character rig and dress all characters
    loadCharacterTemplate('/models/character.glb')
      .then((tpl) => {
        if (disposed) return;
        template = tpl;
        registry.forEach((entry) => dressCharacter(entry, tpl));
        applyCharacterCustomization(playerEntry, currentCustom);
        showToast('Character models loaded!');
      })
      .catch((err) => {
        console.error('Failed to load character GLB:', err);
      });

    const clock = new THREE.Clock();
    const skyColor = new THREE.Color();
    let rafId = 0;
    let lastHudEmit = 0;

    const lerpAngle = (cur: number, target: number, alpha: number) => {
      const diff = ((target - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      return cur + diff * alpha;
    };

    const rodTipWorld = new THREE.Vector3();
    let playerVelX = 0;
    let playerVelZ = 0;
    let rodPitch = 0.85;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;
      const rotAlpha = 1 - Math.exp(-12 * dt);
      const velAlpha = 1 - Math.exp(-14 * dt);

      hour += dt / 25;
      if (hour >= 24) {
        hour -= 24;
        day += 1;
      }

      const dl = Math.max(0, Math.sin((Math.PI * (hour - 6)) / 12));
      const tw = Math.max(0, 1 - Math.abs(dl - 0.15) * 6);
      const dayBlend = Math.min(1, dl * 1.6);

      if (activeInterior) {
        scene.background = INTERIOR_BG;
        scene.fog = null;
        hemi.intensity = 0.85;
        sun.intensity = 0.65;
        sun.color.copy(SUN_DAY);
        sun.target.position.set(0, 0, 0);
        sun.position.set(6, 16, 10);
        activeInterior.update(elapsed);
      } else {
        skyTopColor
          .copy(NIGHT_TOP)
          .lerp(DAY_TOP, dayBlend)
          .lerp(DUSK_TOP, tw * 0.65);
        skyHorizonColor
          .copy(NIGHT_HORIZON)
          .lerp(DAY_HORIZON, dayBlend)
          .lerp(DUSK_HORIZON, tw * 0.72);
        skyColor.copy(skyHorizonColor);
        scene.background = skyColor;
        scene.fog = new THREE.Fog(skyColor, 90, 210);
        skyDome.position.copy(player.position);

        hemi.intensity = 0.34 + 0.62 * dl;
        sun.intensity = 0.18 + 0.85 * dl;
        sun.color
          .copy(SUN_NIGHT)
          .lerp(SUN_DAY, dayBlend)
          .lerp(SUN_DUSK, tw * 0.7);
        const sunAngle = ((hour - 6) / 12) * Math.PI;
        sun.target.position.set(player.position.x, 0, player.position.z);
        sun.position.set(
          player.position.x + (dl > 0 ? Math.cos(sunAngle) * -28 : -16),
          dl > 0 ? 14 + dl * 22 : 18,
          player.position.z + 12 + (1 - dl) * 8,
        );

        world.update(elapsed, dl);
      }

      // Player smooth movement & turning
      let targetVelX = 0;
      let targetVelZ = 0;
      if (mode === 'play' && fishState === 'idle') {
        const fwd = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
        const right = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
        if (fwd || right) {
          const sx = Math.sin(yaw);
          const cz = Math.cos(yaw);
          const vx = sx * fwd - cz * right;
          const vz = cz * fwd + sx * right;
          const len = Math.hypot(vx, vz);
          if (len > 0) {
            targetVelX = (vx / len) * 6.6;
            targetVelZ = (vz / len) * 6.6;
            player.rotation.y = lerpAngle(player.rotation.y, Math.atan2(vx, vz), rotAlpha);
          }
        }
      } else if (fishState !== 'idle') {
        player.rotation.y = lerpAngle(player.rotation.y, 0, rotAlpha);
      }

      playerVelX = THREE.MathUtils.lerp(playerVelX, targetVelX, velAlpha);
      playerVelZ = THREE.MathUtils.lerp(playerVelZ, targetVelZ, velAlpha);
      if (Math.hypot(playerVelX, playerVelZ) > 0.02) {
        let nx = player.position.x + playerVelX * dt;
        let nz = player.position.z + playerVelZ * dt;

        if (activeInterior) {
          const b = activeInterior.bounds;
          nx = Math.max(b.minX, Math.min(b.maxX, nx));
          nz = Math.max(b.minZ, Math.min(b.maxZ, nz));

          const playerRadius = 0.55;
          for (const box of activeInterior.colliders) {
            const cx = THREE.MathUtils.clamp(nx, box.minX, box.maxX);
            const cz = THREE.MathUtils.clamp(nz, box.minZ, box.maxZ);
            const dx = nx - cx;
            const dz = nz - cz;
            const distSq = dx * dx + dz * dz;
            if (distSq < playerRadius * playerRadius && distSq > 1e-6) {
              const dist = Math.sqrt(distSq);
              const push = playerRadius - dist;
              nx += (dx / dist) * push;
              nz += (dz / dist) * push;
            }
          }

          player.position.x = nx;
          player.position.z = nz;

          // Walk straight back out the front doormat to exit automatically
          if (
            performance.now() - insideEnteredAt > 650 &&
            Math.abs(nx) < 1.15 &&
            nz >= b.maxZ - 0.1 &&
            targetVelZ > 0.5
          ) {
            exitBuilding();
          }
        } else {
          nx = Math.max(-69, Math.min(69, nx));
          if (player.position.z > 9.6) {
            if (Math.abs(player.position.x) < 2.2) {
              nx = Math.max(-1.6, Math.min(1.6, nx));
            } else if (Math.abs(player.position.x + 38) < 2.0) {
              nx = Math.max(-39.2, Math.min(-36.8, nx));
            }
          }
          const onDock = Math.abs(nx) < 1.8;
          const onWestPier = Math.abs(nx + 38) < 1.4;
          const maxZ = onDock ? 21.5 : onWestPier ? 15.8 : 9.5;
          nz = Math.max(-61, Math.min(maxZ, nz));

          const playerRadius = 0.55;
          for (const box of world.colliders) {
            const cx = THREE.MathUtils.clamp(nx, box.minX, box.maxX);
            const cz = THREE.MathUtils.clamp(nz, box.minZ, box.maxZ);
            const dx = nx - cx;
            const dz = nz - cz;
            const distSq = dx * dx + dz * dz;
            if (distSq < playerRadius * playerRadius) {
              if (distSq > 1e-6) {
                const dist = Math.sqrt(distSq);
                const push = playerRadius - dist;
                nx += (dx / dist) * push;
                nz += (dz / dist) * push;
              } else {
                const dlEdge = Math.abs(nx - box.minX);
                const drEdge = Math.abs(box.maxX - nx);
                const dtEdge = Math.abs(nz - box.minZ);
                const dbEdge = Math.abs(box.maxZ - nz);
                const m = Math.min(dlEdge, drEdge, dtEdge, dbEdge);
                if (m === dlEdge) nx = box.minX - playerRadius;
                else if (m === drEdge) nx = box.maxX + playerRadius;
                else if (m === dtEdge) nz = box.minZ - playerRadius;
                else nz = box.maxZ + playerRadius;
              }
            }
          }

          player.position.x = nx;
          player.position.z = nz;
        }
      }

      // Sync character action states
      playerEntry.fishState = fishState;
      playerEntry.isTalking = currentNpc !== null;

      // NPC schedules & indoor home presence
      if (activeInterior) {
        const isNightHome = hour >= 21 || hour < 6;
        npcs.forEach((n) => {
          n.entry.isTalking = currentNpc === n;
          if (isNightHome && activeInterior?.residentNpc === n.name && activeInterior.residentPos) {
            n.root.visible = true;
            n.root.position.set(activeInterior.residentPos[0], 0, activeInterior.residentPos[1]);
            n.root.rotation.y = lerpAngle(
              n.root.rotation.y,
              Math.atan2(player.position.x - n.root.position.x, player.position.z - n.root.position.z),
              rotAlpha * 0.7,
            );
          } else {
            n.root.visible = false;
          }
        });
      } else {
        npcs.forEach((n) => {
          n.entry.isTalking = currentNpc === n;
          let target: [number, number] | null = n.schedule[n.schedule.length - 1].pos;
          for (const stop of n.schedule) {
            if (hour >= stop.hour) target = stop.pos;
          }
          if (!target) {
            n.root.visible = false;
            return;
          }
          if (!n.root.visible) {
            n.root.visible = true;
            n.root.position.set(target[0], 0, target[1]);
          }
          const dx = target[0] - n.root.position.x;
          const dz = target[1] - n.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.15 && currentNpc !== n) {
            n.root.position.x += (dx / dist) * 2.2 * dt;
            n.root.position.z += (dz / dist) * 2.2 * dt;
            n.root.rotation.y = lerpAngle(n.root.rotation.y, Math.atan2(dx, dz), rotAlpha * 0.7);
          } else if (currentNpc === n || n.root.position.distanceTo(player.position) < 6) {
            n.root.rotation.y = lerpAngle(
              n.root.rotation.y,
              Math.atan2(player.position.x - n.root.position.x, player.position.z - n.root.position.z),
              rotAlpha * 0.7,
            );
          }
        });
      }

      if (fishState === 'cast') {
        fishTimer -= dt;
        if (fishTimer <= 0) {
          fishState = 'bite';
          biteTimer = 1.2;
          showToast('❗ A bite! Press Space!');
        }
      } else if (fishState === 'bite') {
        biteTimer -= dt;
        if (biteTimer <= 0) {
          showToast('Too slow… it swam off.');
          endFish();
        }
      } else if (fishState === 'reel') {
        reelPos += reelDir * dt * (0.9 + 0.15 * rod);
        if (reelPos > 1) {
          reelPos = 1;
          reelDir = -1;
        }
        if (reelPos < 0) {
          reelPos = 0;
          reelDir = 1;
        }
      }

      if (ghostDecor) {
        const fx = Math.sin(player.rotation.y);
        const fz = Math.cos(player.rotation.y);
        ghostDecor.position.set(
          Math.round((player.position.x + fx * 2.5) * 2) / 2,
          0,
          Math.round((player.position.z + fz * 2.5) * 2) / 2,
        );
      }

      // Orbit camera with smooth zoom
      const desiredCamDist = activeInterior ? Math.min(targetCamDist, 12.5) : targetCamDist;
      camDist = THREE.MathUtils.lerp(camDist, desiredCamDist, 1 - Math.exp(-14 * dt));
      const lookY = THREE.MathUtils.lerp(1.35, 1.7, THREE.MathUtils.clamp((camDist - 3.2) / 10, 0, 1));
      camera.position.set(
        player.position.x - Math.sin(yaw) * Math.cos(pitch) * camDist,
        player.position.y + lookY + Math.sin(pitch) * camDist,
        player.position.z - Math.cos(yaw) * Math.cos(pitch) * camDist,
      );
      camera.lookAt(player.position.x, lookY, player.position.z);

      animateCharacters(registry, template, elapsed, dt);

      // Update held tool / item meshes & lantern light to match player's right hand
      const handPos = playerEntry.handRWorldPos;
      if (handPos && handPos.lengthSq() > 0) {
        rodPivot.position.copy(handPos);
        heldItemPivot.position.copy(handPos);
      } else {
        const fbX = player.position.x + 0.4;
        const fbY = player.position.y + 1.2;
        const fbZ = player.position.z + 0.3;
        rodPivot.position.set(fbX, fbY, fbZ);
        heldItemPivot.position.set(fbX, fbY, fbZ);
      }
      rodPivot.rotation.y = player.rotation.y;
      heldItemPivot.rotation.y = player.rotation.y;
      heldItemPivot.rotation.x = Math.sin(playerEntry.walkPhase) * 0.1 * playerEntry.moveBlend;

      const equippedItem = equippedSlot !== null ? hotbar[equippedSlot] : null;
      const showRod = fishState !== 'idle' || equippedItem?.id === 'tool_rod';
      rodPivot.visible = showRod;
      heldLantern.visible = !showRod && equippedItem?.id === 'tool_lantern';
      lanternLight.intensity = heldLantern.visible ? 2.5 + Math.sin(elapsed * 5) * 0.2 : 0;
      heldHammer.visible = !showRod && equippedItem?.id === 'tool_hammer';
      heldCider.visible = !showRod && equippedItem?.id === 'consumable_cider';
      heldPastry.visible = !showRod && equippedItem?.id === 'consumable_pastry';
      if (!showRod && equippedItem?.category === 'fish') {
        heldFishGroup.visible = true;
        heldFishBodyMat.color.setHex(fishColorHex(equippedItem.name));
      } else {
        heldFishGroup.visible = false;
      }

      let targetRodPitch = 0.85 + Math.sin(playerEntry.walkPhase) * 0.12 * playerEntry.moveBlend;
      if (fishState === 'cast') {
        if (playerEntry.castElapsed < 0.55) {
          const u = playerEntry.castElapsed / 0.55;
          targetRodPitch = u < 0.38
            ? THREE.MathUtils.lerp(0.6, -0.35, u / 0.38)
            : THREE.MathUtils.lerp(-0.35, 1.12, (u - 0.38) / 0.62);
        } else {
          targetRodPitch = 1.05 + Math.sin(elapsed * 2.2) * 0.03;
        }
      } else if (fishState === 'bite') {
        targetRodPitch = 0.78 + Math.sin(elapsed * 30) * 0.16;
      } else if (fishState === 'reel') {
        targetRodPitch = 0.72 + Math.sin(elapsed * 14) * 0.14;
      }
      rodPitch = THREE.MathUtils.lerp(rodPitch, targetRodPitch, 1 - Math.exp(-18 * dt));
      rodPivot.rotation.x = rodPitch;
      rodPivot.updateMatrixWorld(true);

      // Fishing bobber, ripple, underwater fish silhouette & line
      if (fishState !== 'idle') {
        bobber.visible = true;
        fishingLine.visible = true;
        rodTip.getWorldPosition(rodTipWorld);

        const targetBobX = player.position.x;
        const targetBobZ = player.position.z + 3.5;
        const waterY =
          -0.25 +
          Math.sin(elapsed * 3) * 0.04 +
          (fishState === 'bite' ? Math.sin(elapsed * 30) * 0.08 : 0);

        const inFlight = fishState === 'cast' && playerEntry.castElapsed < 0.55;
        if (inFlight) {
          const arc = THREE.MathUtils.clamp((playerEntry.castElapsed - 0.2) / 0.35, 0, 1);
          bobber.position.set(
            THREE.MathUtils.lerp(rodTipWorld.x, targetBobX, arc),
            THREE.MathUtils.lerp(rodTipWorld.y, waterY, arc) + Math.sin(arc * Math.PI) * 1.4,
            THREE.MathUtils.lerp(rodTipWorld.z, targetBobZ, arc),
          );
          bobberRipple.visible = false;
          fishShadow.visible = false;
        } else {
          bobber.position.set(targetBobX, waterY, targetBobZ);
          bobberRipple.visible = true;
          const rp = (elapsed * (fishState === 'bite' ? 3.2 : 1.1)) % 1;
          bobberRipple.position.set(targetBobX, -0.325, targetBobZ);
          bobberRipple.scale.setScalar(0.8 + rp * (fishState === 'bite' ? 2.4 : 1.5));
          rippleMat.opacity = (1 - rp) * (fishState === 'bite' ? 0.85 : 0.45);

          if (fishState === 'cast' || fishState === 'bite') {
            fishShadow.visible = true;
            const orbit = fishState === 'bite' ? 0.25 : 0.75 + Math.sin(elapsed * 1.4) * 0.2;
            const fAngle = fishState === 'bite' ? Math.PI : elapsed * 0.9;
            fishShadow.position.set(
              targetBobX + Math.sin(fAngle) * orbit,
              -0.34,
              targetBobZ + Math.cos(fAngle) * orbit,
            );
            fishShadow.rotation.y = fAngle + Math.PI / 2;
          } else {
            fishShadow.visible = false;
          }
        }

        const linePos = fishingLine.geometry.attributes.position as THREE.BufferAttribute;
        linePos.setXYZ(0, rodTipWorld.x, rodTipWorld.y, rodTipWorld.z);
        linePos.setXYZ(1, bobber.position.x, bobber.position.y, bobber.position.z);
        linePos.needsUpdate = true;
      }

      renderer.render(scene, camera);

      // Update React HUD smoothly (every frame during reel, ~15fps otherwise)
      if (fishState === 'reel' || elapsed - lastHudEmit > 0.06) {
        lastHudEmit = elapsed;
        const nearNpc = mode === 'play' ? findNearestNpc() : null;
        const nearTrig = mode === 'play' && activeInterior ? findNearestInteriorTrigger() : null;
        const nearDoor = mode === 'play' && !activeInterior ? findNearestDoor() : null;
        const nearItem =
          mode === 'play' && !activeInterior ? findNearestOutdoorInteractable() : null;
        const decorList = getDecorList();
        const selectedDecor = decorList[decorIdx % decorList.length];
        let prompt = '';
        if (mode === 'decor') {
          prompt = `Decorating: ${selectedDecor} (${DECOR_COST[selectedDecor]} coins)`;
        } else if (fishState === 'cast') {
          prompt = 'Waiting for a bite… (F to reel in)';
        } else if (nearNpc) {
          prompt = `E: talk to ${nearNpc.name}`;
        } else if (nearTrig) {
          prompt = nearTrig.prompt;
        } else if (nearDoor) {
          prompt = `E: Enter ${nearDoor.label}`;
        } else if (nearItem) {
          prompt = nearItem.prompt;
        } else if (!activeInterior && player.position.z > 8.5) {
          prompt = 'F: cast your line';
        }

        setHud({
          coins,
          day,
          hour,
          rod,
          inventory: { ...inv },
          hotbar: hotbar.map((s) => (s ? { ...s } : null)),
          backpack: backpack.map((s) => ({ ...s })),
          equippedSlot,
          prompt,
          mode,
          fishState,
          reelZoneLeftPct: (reelCenter - reelWidth / 2) * 100,
          reelZoneWidthPct: reelWidth * 100,
          reelCursorPct: reelPos * 100,
          reelTitle,
          toast: toastText,
        });
      }
    };

    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(toastTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleChat = useCallback(() => apiRef.current?.chatWithCurrentNpc(), []);
  const handleGiftMenu = useCallback(() => apiRef.current?.openGiftMenu(), []);
  const handleGiveFish = useCallback(
    (fishName: string) => apiRef.current?.giveFishToCurrentNpc(fishName),
    [],
  );
  const handleBack = useCallback(() => apiRef.current?.backToMainDialogue(), []);
  const handleSell = useCallback(() => apiRef.current?.sellAllFish(), []);
  const handleUpgrade = useCallback(() => apiRef.current?.upgradeRod(), []);
  const handleBye = useCallback(() => apiRef.current?.closeDialogue(), []);

  const handleCustomizationChange = useCallback((next: CharacterCustomization) => {
    setCustomization(next);
    apiRef.current?.updateCustomization(next);
  }, []);
  const handleSelectHotbarSlot = useCallback(
    (idx: number) => apiRef.current?.selectHotbarSlot(idx),
    [],
  );
  const handleSwapBackpackItem = useCallback(
    (bpIdx: number, targetHotbarIdx?: number) =>
      apiRef.current?.swapBackpackItem(bpIdx, targetHotbarIdx),
    [],
  );
  const handleUseEquipped = useCallback(() => apiRef.current?.useEquippedItem(), []);

  const hh = String(Math.floor(hud.hour)).padStart(2, '0');
  const mm = String(Math.floor(((hud.hour % 1) * 60) / 10) * 10).padStart(2, '0');

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <div ref={containerRef} className="h-full w-full touch-none" />

      {/* Top-left HUD */}
      <div className="harbor-panel fixed top-2 left-2 z-20 flex flex-col gap-1.5 text-[15px] leading-relaxed">
        <div>
          🪙 {hud.coins} · Day {hud.day} · {hh}:{mm} · Rod Lv {hud.rod}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCustomizeOpen((v) => !v)}
            className="harbor-btn m-0! px-2.5! py-1! text-xs font-bold"
          >
            {customizeOpen ? '✨ Close Studio (C)' : '✨ Customize (C)'}
          </button>
          <button
            type="button"
            onClick={() => setBackpackOpen((v) => !v)}
            className="harbor-btn m-0! bg-[#3c5c85]! px-2.5! py-1! text-xs font-bold"
          >
            🎒 Bag (B)
          </button>
        </div>
      </div>

      {/* Character Customization Drawer */}
      {customizeOpen && (
        <CustomizePanel
          value={customization}
          onChange={handleCustomizationChange}
          onClose={() => setCustomizeOpen(false)}
        />
      )}

      {/* Top-right Controls Help */}
      <div className="harbor-panel fixed top-2 right-2 z-20 max-w-[245px] text-xs leading-relaxed">
        WASD move · drag mouse to look · scroll/+/- to zoom
        <br />
        1–9 equip tool/item · B bag · C customize
        <br />
        F fish · Space reel · E talk / enter / use · T decor
      </div>

      {/* Bottom Action Prompt */}
      {hud.prompt && hud.mode !== 'talk' && hud.fishState !== 'reel' && (
        <div className="harbor-panel fixed bottom-[108px] left-1/2 z-20 -translate-x-1/2 text-[15px]">
          {hud.prompt}
        </div>
      )}

      {/* Toast */}
      <div
        className="harbor-panel pointer-events-none fixed top-[22%] left-1/2 z-30 -translate-x-1/2 text-[17px] transition-opacity duration-400"
        style={{ opacity: hud.toast ? 1 : 0 }}
      >
        {hud.toast || ''}
      </div>

      {/* Fishing Reel Bar */}
      {hud.fishState === 'reel' && (
        <div className="harbor-panel fixed top-[34%] left-1/2 z-30 w-[min(340px,80vw)] -translate-x-1/2 text-center">
          <b>{hud.reelTitle}</b>
          <div className="relative mt-1.5 h-[18px] overflow-hidden rounded-[9px] bg-[var(--bar)]">
            <div
              className="absolute top-0 h-full bg-[#58b368]"
              style={{
                left: `${hud.reelZoneLeftPct}%`,
                width: `${hud.reelZoneWidthPct}%`,
              }}
            />
            <div
              className="absolute top-0 h-full w-1.5 bg-[#d33]"
              style={{ left: `calc(${hud.reelCursorPct}% - 3px)` }}
            />
          </div>
        </div>
      )}

      {/* Roblox-Style 9-Slot Hotbar + Backpack */}
      {hud.mode !== 'talk' && (
        <RobloxInventory
          hotbar={hud.hotbar}
          backpack={hud.backpack}
          equippedSlot={hud.equippedSlot}
          backpackOpen={backpackOpen}
          onToggleBackpack={() => setBackpackOpen((v) => !v)}
          onSelectSlot={handleSelectHotbarSlot}
          onSwapBackpackItem={handleSwapBackpackItem}
          onUseEquipped={handleUseEquipped}
        />
      )}

      {/* NPC Dialogue Modal */}
      {dialogue && (
        <div className="harbor-panel fixed bottom-[92px] left-1/2 z-30 box-border w-[min(560px,92vw)] -translate-x-1/2">
          {dialogue.view === 'main' ? (
            <>
              <h3 className="m-0 mb-1 text-lg font-bold">
                {dialogue.npcName} <small className="font-normal">· {dialogue.role}</small>
              </h3>
              {dialogue.message && <div>{dialogue.message}</div>}
              <small>
                {dialogue.tierLabel} · {dialogue.affection}/100
              </small>
              <div className="my-1.5 h-2.5 rounded-md bg-[var(--bar)]">
                <i
                  className="block h-full rounded-md bg-[#e0566e]"
                  style={{ width: `${dialogue.affection}%` }}
                />
              </div>
              <div>
                <button type="button" className="harbor-btn" onClick={handleChat}>
                  Chat
                </button>
                <button type="button" className="harbor-btn" onClick={handleGiftMenu}>
                  Give fish
                </button>
                {dialogue.isShopkeeper && (
                  <>
                    <button type="button" className="harbor-btn" onClick={handleSell}>
                      Sell all fish
                    </button>
                    <button type="button" className="harbor-btn" onClick={handleUpgrade}>
                      Better rod ({dialogue.rodLevel * 100})
                    </button>
                  </>
                )}
                <button type="button" className="harbor-btn" onClick={handleBye}>
                  Bye
                </button>
              </div>
            </>
          ) : (
            <>
              <h3 className="m-0 mb-1 text-lg font-bold">Gift a fish to {dialogue.npcName}</h3>
              {dialogue.alreadyGiftedToday ? (
                <div>{dialogue.npcName} already got a gift today.</div>
              ) : dialogue.giftOptions.length === 0 ? (
                <div>You have no fish.</div>
              ) : (
                <div>
                  {dialogue.giftOptions.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      className="harbor-btn"
                      onClick={() => handleGiveFish(item.name)}
                    >
                      {item.name} ×{item.count}
                    </button>
                  ))}
                </div>
              )}
              <div>
                <button type="button" className="harbor-btn" onClick={handleBack}>
                  Back
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
