import type { DecorName, FishDef, NpcDef, Species } from './types';

export const CHAR_HEIGHT = 2.5;

export const SPECIES_EARS: Record<Species, [number, number, number]> = {
  wolf: [0.14, 0.4, 0.32],
  fox: [0.14, 0.38, 0.3],
  lynx: [0.13, 0.34, 0.22],
  rabbit: [0.1, 0.75, 0.2],
};

export const NPCS: NpcDef[] = [
  {
    name: 'Brock',
    species: 'wolf',
    fur: 0x3a4560,
    belly: 0xe8e8ee,
    cloth: 0xc9a35a,
    hat: 0xe8631a,
    like: 'Bass',
    role: 'Dock-master',
    schedule: [
      { hour: 5, pos: [-32.5, -7] },
      { hour: 7, pos: [3, 11] },
      { hour: 12, pos: [2, -20] },
      { hour: 16, pos: [4, 8] },
      { hour: 19, pos: [13.2, -39.2] },
      { hour: 22, pos: null },
    ],
    lines: [
      'Mornin’. Don’t scare the fish.',
      'Good casts today. Bass bite best around here.',
      'Pull up a crate and fish beside me anytime.',
      'Best harbor in the world, and I’ve got the best view of it.',
    ],
  },
  {
    name: 'Vix',
    species: 'fox',
    fur: 0xd9642a,
    belly: 0xf6e8d0,
    cloth: 0x3f8f6a,
    hat: 0x6b8f3a,
    like: 'Perch',
    role: 'Bait & tackle',
    schedule: [
      { hour: 6, pos: [47, -2] },
      { hour: 8, pos: [8, -3.5] },
      { hour: 14, pos: [24.5, -8] },
      { hour: 17, pos: [8, -3.5] },
      { hour: 19, pos: [18.8, -39.2] },
      { hour: 22, pos: null },
    ],
    lines: [
      'Fresh bait, fair prices. I buy fish too!',
      'You’re getting the hang of it. Rod upgrade, maybe?',
      'I saved you the good worms. Don’t tell the others.',
      'You’re my favorite customer. Don’t tell the others.',
    ],
  },
  {
    name: 'Sorrel',
    species: 'lynx',
    fur: 0xa88a5e,
    belly: 0xf0e6d2,
    cloth: 0x2f5f8a,
    hat: 0x222a3a,
    like: 'Eel',
    role: 'Retired sailor',
    schedule: [
      { hour: 5, pos: [1.2, 20] },
      { hour: 11, pos: [51, 5.5] },
      { hour: 14, pos: [6, -21] },
      { hour: 18, pos: [14.5, -38.5] },
      { hour: 21, pos: null },
    ],
    lines: [
      'Hmph. Another landlubber.',
      'Eels come out at night. Quiet, patient, tasty.',
      'I’ve sailed forty seas. This dock is better.',
      'Sit. Let me tell you about the storm of ’89.',
    ],
  },
  {
    name: 'Hazel',
    species: 'rabbit',
    fur: 0xd8cfc4,
    belly: 0xffffff,
    cloth: 0xd96a8a,
    hat: null,
    like: 'Trout',
    role: 'Baker',
    schedule: [
      { hour: 6, pos: [-32.5, -26] },
      { hour: 8, pos: [25, -23] },
      { hour: 13, pos: [0, -21] },
      { hour: 16, pos: [14, 8.5] },
      { hour: 19, pos: [17.2, -38.5] },
      { hour: 22, pos: null },
    ],
    lines: [
      'Oh! Hello! I’m Hazel. I bake things.',
      'Trout is perfect in a pie, if you ever catch one!',
      'Your yard is coming along. Come by for pastries!',
      'You always make my day brighter. Thank you.',
    ],
  },
];

export const DECOR_COST: Record<DecorName, number> = {
  Crate: 20,
  Rug: 15,
  Plant: 25,
  Lamp: 30,
  Anchor: 0,
  Lantern: 0,
  Wheel: 0,
  'Cake stand': 0,
};

export const NPC_REWARD: Record<string, DecorName> = {
  Brock: 'Anchor',
  Vix: 'Lantern',
  Sorrel: 'Wheel',
  Hazel: 'Cake stand',
};

export const FISH_TABLE: FishDef[] = [
  { name: 'Minnow', value: 5, rarity: 'c' },
  { name: 'Perch', value: 12, rarity: 'c' },
  { name: 'Bass', value: 25, rarity: 'u' },
  { name: 'Trout', value: 30, rarity: 'u' },
  { name: 'Eel', value: 45, rarity: 'r' },
  { name: 'Golden Koi', value: 120, rarity: 'l' },
];

export const AFFECTION_TIERS = ['Stranger', 'Acquaintance', 'Friend', 'Close friend'] as const;

export function tierOf(affection: number): number {
  return Math.min(3, Math.floor(affection / 25));
}
