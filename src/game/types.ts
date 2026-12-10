import type * as THREE from 'three';

export type Species = 'wolf' | 'fox' | 'lynx' | 'rabbit';

export type GameMode = 'play' | 'talk' | 'decor';

export type FishState = 'idle' | 'cast' | 'bite' | 'reel';

export type DecorName =
  | 'Crate'
  | 'Rug'
  | 'Plant'
  | 'Lamp'
  | 'Anchor'
  | 'Lantern'
  | 'Wheel'
  | 'Cake stand';

export type FishRarity = 'c' | 'u' | 'r' | 'l';

export interface FishDef {
  name: string;
  value: number;
  rarity: FishRarity;
}

export interface NpcScheduleStop {
  hour: number;
  pos: [number, number] | null;
}

export interface NpcDef {
  name: string;
  species: Species;
  fur: number;
  belly: number;
  cloth: number;
  hat: number | null;
  like: string;
  role: string;
  schedule: NpcScheduleStop[];
  lines: [string, string, string, string];
}

export interface NpcRuntime extends NpcDef {
  root: THREE.Group;
  entry: CharacterEntry;
}

export interface CharacterBones {
  spine: THREE.Object3D | null;
  hips: THREE.Object3D | null;
  chest: THREE.Object3D | null;
  neck: THREE.Object3D | null;
  head: THREE.Object3D | null;
  jaw: THREE.Object3D | null;
  earL: THREE.Object3D | null;
  earL2: THREE.Object3D | null;
  earR: THREE.Object3D | null;
  earR2: THREE.Object3D | null;
  eyeL: THREE.Object3D | null;
  eyeR: THREE.Object3D | null;
  tailRoot: THREE.Object3D | null;
  tail: THREE.Object3D | null;
  tail2: THREE.Object3D | null;
  tail3: THREE.Object3D | null;
  tail4: THREE.Object3D | null;
  popkaL: THREE.Object3D | null;
  popkaR: THREE.Object3D | null;
  lL: THREE.Object3D | null;
  kL: THREE.Object3D | null;
  fL: THREE.Object3D | null;
  lR: THREE.Object3D | null;
  kR: THREE.Object3D | null;
  fR: THREE.Object3D | null;
  sL: THREE.Object3D | null;
  aL: THREE.Object3D | null;
  eL: THREE.Object3D | null;
  wL: THREE.Object3D | null;
  sR: THREE.Object3D | null;
  aR: THREE.Object3D | null;
  eR: THREE.Object3D | null;
  wR: THREE.Object3D | null;
}

export type LegwearStyle = 'none' | 'thighhighs' | 'kneehighs' | 'anklesocks' | 'shorts' | 'pants';
export type TopwearStyle = 'none' | 'tshirt' | 'croptop' | 'sweater' | 'tank' | 'overalls';
export type HairStyle = 'none' | 'tuft' | 'bob' | 'twintails' | 'ponytail' | 'spiky' | 'fluffy';
export type HatStyle = 'none' | 'sunhat' | 'beret' | 'cap' | 'crown';

export interface CharacterCustomization {
  furColor: string;
  bellyColor: string;
  hairColor: string;
  height: number;
  assSize: number;
  thighSize: number;
  calfSize: number;
  bellySize: number;
  waistSize: number;
  chestSize: number;
  earSize: number;
  tailSize: number;
  headSize: number;
  hairStyle: HairStyle;
  legwear: LegwearStyle;
  legwearColor: string;
  legwearAccent: string;
  legwearStripes: boolean;
  topwear: TopwearStyle;
  topwearColor: string;
  topwearAccent: string;
  armWarmers: boolean;
  bowtie: boolean;
  collar: boolean;
  glasses: boolean;
  hat: HatStyle;
  backpack: boolean;
  accessoryColor: string;
}

export interface CharacterEntry {
  root: THREE.Group;
  fallback: THREE.Group;
  appearance: [number, number, number, number | null];
  lastX: number;
  lastZ: number;
  phase: number;
  moveBlend: number;
  walkPhase: number;
  tailPhase: number;
  hasPrevPos?: boolean;
  blinkTimer: number;
  castElapsed: number;
  fishState: FishState;
  isTalking: boolean;
  talkBlend: number;
  fishBlend: number;
  baseInnerY: number;
  baseEyeScaleZ: number;
  handRWorldPos?: THREE.Vector3;
  blobShadow?: THREE.Mesh;
  inner?: THREE.Group;
  bones?: CharacterBones;
  baseQuats?: Partial<Record<keyof CharacterBones, THREE.Quaternion>>;
  basePositions?: Partial<Record<keyof CharacterBones, THREE.Vector3>>;
  customization?: CharacterCustomization;
  bodyMesh?: THREE.SkinnedMesh;
  bellyMesh?: THREE.SkinnedMesh;
  baseBodyRestWorld?: Float32Array;
  bodyMorphMask?: Uint8Array;
  bodyInvMW?: THREE.Matrix4;
  bodyWeldIds?: Int32Array;
  bodyWeldCount?: number;
  bowMeshes?: THREE.Mesh[];
  bodyCanvas?: HTMLCanvasElement;
  bodyTexture?: THREE.CanvasTexture;
  hairGroup?: THREE.Group;
  headAccGroup?: THREE.Group;
  neckAccGroup?: THREE.Group;
  backAccGroup?: THREE.Group;
}

export interface CharacterTemplate {
  scene: THREE.Group;
  scale: number;
  minY: number;
  centerX: number;
  centerZ: number;
  rotY: number;
  lat: THREE.Vector3;
  forwardAxis: THREE.Vector3;
}

export type ItemCategory = 'tool' | 'fish' | 'consumable';

export interface InventoryItem {
  id: string;
  name: string;
  category: ItemCategory;
  count: number;
  icon: string;
  value?: number;
}

export interface HudSnapshot {
  coins: number;
  day: number;
  hour: number;
  rod: number;
  inventory: Record<string, number>;
  hotbar: Array<InventoryItem | null>;
  backpack: InventoryItem[];
  equippedSlot: number | null;
  prompt: string;
  mode: GameMode;
  fishState: FishState;
  reelZoneLeftPct: number;
  reelZoneWidthPct: number;
  reelCursorPct: number;
  reelTitle: string;
  toast: string | null;
}

export interface DialogueState {
  npcName: string;
  role: string;
  message: string;
  affection: number;
  tierLabel: string;
  view: 'main' | 'gift';
  giftOptions: Array<{ name: string; count: number }>;
  alreadyGiftedToday: boolean;
  isShopkeeper: boolean;
  rodLevel: number;
}

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type BuildingId =
  | 'cottage'
  | 'saloon'
  | 'town_hall'
  | 'bakery'
  | 'store'
  | 'blacksmith'
  | 'brock_house'
  | 'hazel_house'
  | 'vix_house'
  | 'sorrel_house';

export interface DoorPortal {
  id: BuildingId;
  label: string;
  doorX: number;
  doorZ: number;
  exitX: number;
  exitZ: number;
  exitRotY: number;
}

export interface OutdoorInteractable {
  id: 'shipping_bin' | 'notice_board' | 'wishing_well';
  prompt: string;
  x: number;
  z: number;
  radius: number;
}

export type InteriorPropAction =
  | 'exit'
  | 'sleep'
  | 'buy_cider'
  | 'buy_pastry'
  | 'sell_fish'
  | 'upgrade_rod'
  | 'town_stats';

export interface InteriorTrigger {
  action: InteriorPropAction;
  prompt: string;
  x: number;
  z: number;
  radius: number;
}

export interface InteriorRoom {
  id: BuildingId;
  label: string;
  group: THREE.Group;
  spawnX: number;
  spawnZ: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: BoxCollider[];
  triggers: InteriorTrigger[];
  residentNpc?: string;
  residentPos?: [number, number];
  update: (elapsed: number) => void;
}



