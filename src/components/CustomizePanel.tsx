import { useState } from 'react';
import { DEFAULT_CUSTOMIZATION } from '../game/customization';
import type {
  CharacterCustomization,
  HairStyle,
  HatStyle,
  LegwearStyle,
  TopwearStyle,
} from '../game/types';

interface CustomizePanelProps {
  value: CharacterCustomization;
  onChange: (next: CharacterCustomization) => void;
  onClose: () => void;
}

type TabId = 'body' | 'fur' | 'clothes' | 'extras';

const FUR_SWATCHES = [
  '#e8a85a',
  '#f5efe6',
  '#3e4659',
  '#d9642a',
  '#6ea8e5',
  '#f2a2c0',
  '#b39ddb',
  '#7ec49b',
];

const CLOTH_SWATCHES = [
  '#232634',
  '#ffffff',
  '#e85a71',
  '#3f77b5',
  '#62a866',
  '#f5c842',
  '#8c62d9',
  '#d97b38',
];

const HAIR_OPTIONS: Array<{ id: HairStyle; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'tuft', label: 'Tuft' },
  { id: 'fluffy', label: 'Fluffy' },
  { id: 'bob', label: 'Bob' },
  { id: 'twintails', label: 'Twintails' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'spiky', label: 'Spiky' },
];

const LEGWEAR_OPTIONS: Array<{ id: LegwearStyle; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'thighhighs', label: 'Thigh-Highs' },
  { id: 'kneehighs', label: 'Knee Socks' },
  { id: 'anklesocks', label: 'Ankle Socks' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'pants', label: 'Pants' },
];

const TOPWEAR_OPTIONS: Array<{ id: TopwearStyle; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'croptop', label: 'Crop Top' },
  { id: 'tshirt', label: 'T-Shirt' },
  { id: 'tank', label: 'Tank Top' },
  { id: 'sweater', label: 'Sweater' },
  { id: 'overalls', label: 'Overalls' },
];

const HAT_OPTIONS: Array<{ id: HatStyle; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'sunhat', label: 'Sun Hat' },
  { id: 'beret', label: 'Beret' },
  { id: 'cap', label: 'Cap' },
  { id: 'crown', label: 'Crown' },
];

interface SliderRowProps {
  label: string;
  val: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}

function SliderRow({ label, val, min, max, step = 0.02, onChange }: SliderRowProps) {
  return (
    <label className="block py-1">
      <div className="mb-0.5 flex items-center justify-between text-xs font-semibold">
        <span>{label}</span>
        <span className="tabular-nums opacity-75">{Math.round(val * 100)}%</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={val}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-2 w-full cursor-pointer accent-[#e8802a]"
      />
    </label>
  );
}

interface ColorRowProps {
  label: string;
  val: string;
  swatches: string[];
  onChange: (c: string) => void;
}

function ColorRow({ label, val, swatches, onChange }: ColorRowProps) {
  return (
    <div className="py-1">
      <div className="mb-1 flex items-center justify-between text-xs font-semibold">
        <span>{label}</span>
        <input
          type="color"
          value={val}
          onChange={(e) => onChange(e.target.value)}
          className="h-5 w-8 cursor-pointer rounded border border-black/20 bg-transparent p-0"
          aria-label={label}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {swatches.map((hex) => (
          <button
            key={hex}
            type="button"
            onClick={() => onChange(hex)}
            title={hex}
            className={`h-5 w-5 cursor-pointer rounded-md border-2 transition-transform hover:scale-110 ${
              val.toLowerCase() === hex.toLowerCase()
                ? 'border-[#e8802a] ring-1 ring-white'
                : 'border-black/25'
            }`}
            style={{ backgroundColor: hex }}
          />
        ))}
      </div>
    </div>
  );
}

export function CustomizePanel({ value, onChange, onClose }: CustomizePanelProps) {
  const [tab, setTab] = useState<TabId>('body');

  const patch = (partial: Partial<CharacterCustomization>) => {
    onChange({ ...value, ...partial });
  };

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'body', label: 'Body' },
    { id: 'fur', label: 'Fur & Hair' },
    { id: 'clothes', label: 'Clothes' },
    { id: 'extras', label: 'Extras' },
  ];

  return (
    <div
      className="harbor-panel fixed top-20 left-2 z-30 flex max-h-[calc(100vh-176px)] w-[308px] flex-col overflow-hidden p-0 text-sm"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-black/15 px-3 py-2">
        <span className="font-bold tracking-tight">Customize Character</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_CUSTOMIZATION })}
            className="cursor-pointer rounded-md bg-black/10 px-2 py-0.5 text-xs font-semibold hover:bg-black/20"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md bg-[#e8802a] px-2 py-0.5 text-xs font-bold text-white hover:brightness-110"
          >
            Done (C)
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-4 gap-1 border-b border-black/15 px-2 py-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`cursor-pointer rounded-md px-1 py-1 text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#e8802a] text-white'
                : 'bg-black/10 hover:bg-black/20'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-2.5">
        {tab === 'body' && (
          <>
            <p className="m-0 text-[11px] opacity-75">
              Drag the 3D harbor view to orbit &amp; zoom while adjusting proportions.
            </p>
            <SliderRow
              label="Height"
              val={value.height}
              min={0.78}
              max={1.25}
              onChange={(height) => patch({ height })}
            />
            <SliderRow
              label="Head Size"
              val={value.headSize}
              min={0.78}
              max={1.32}
              onChange={(headSize) => patch({ headSize })}
            />
            <SliderRow
              label="Ear Size"
              val={value.earSize}
              min={0.6}
              max={1.75}
              onChange={(earSize) => patch({ earSize })}
            />
            <SliderRow
              label="Chest / Torso"
              val={value.chestSize}
              min={0.75}
              max={1.45}
              onChange={(chestSize) => patch({ chestSize })}
            />
            <SliderRow
              label="Waist Size"
              val={value.waistSize ?? 1.0}
              min={0.7}
              max={1.45}
              onChange={(waistSize) => patch({ waistSize })}
            />
            <SliderRow
              label="Belly Size"
              val={value.bellySize ?? 1.0}
              min={0.75}
              max={1.65}
              onChange={(bellySize) => patch({ bellySize })}
            />
            <SliderRow
              label="Hip / Rear Size"
              val={value.assSize}
              min={0.7}
              max={1.75}
              onChange={(assSize) => patch({ assSize })}
            />
            <SliderRow
              label="Thigh Size"
              val={value.thighSize}
              min={0.7}
              max={1.65}
              onChange={(thighSize) => patch({ thighSize })}
            />
            <SliderRow
              label="Calf Size"
              val={value.calfSize ?? 1.0}
              min={0.75}
              max={1.45}
              onChange={(calfSize) => patch({ calfSize })}
            />
            <SliderRow
              label="Tail Size"
              val={value.tailSize}
              min={0.6}
              max={1.75}
              onChange={(tailSize) => patch({ tailSize })}
            />
          </>
        )}

        {tab === 'fur' && (
          <>
            <ColorRow
              label="Fur Color"
              val={value.furColor}
              swatches={FUR_SWATCHES}
              onChange={(furColor) => patch({ furColor })}
            />
            <ColorRow
              label="Belly & Muzzle Fur"
              val={value.bellyColor}
              swatches={['#fff1d6', '#ffffff', '#f3e5d0', '#d8d2cb', '#ffe1ec', '#d9eefc']}
              onChange={(bellyColor) => patch({ bellyColor })}
            />
            <div>
              <div className="mb-1 text-xs font-semibold">Hair Style (matches fur)</div>
              <div className="grid grid-cols-3 gap-1">
                {HAIR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => patch({ hairStyle: opt.id })}
                    className={`cursor-pointer rounded-md px-2 py-1 text-xs font-semibold ${
                      value.hairStyle === opt.id
                        ? 'bg-[#e8802a] text-white'
                        : 'bg-black/10 hover:bg-black/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'clothes' && (
          <>
            <div>
              <div className="mb-1 text-xs font-semibold">UV Legwear</div>
              <div className="grid grid-cols-3 gap-1">
                {LEGWEAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => patch({ legwear: opt.id })}
                    className={`cursor-pointer rounded-md px-1.5 py-1 text-xs font-semibold ${
                      value.legwear === opt.id
                        ? 'bg-[#e8802a] text-white'
                        : 'bg-black/10 hover:bg-black/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <ColorRow
              label="Legwear Color"
              val={value.legwearColor}
              swatches={CLOTH_SWATCHES}
              onChange={(legwearColor) => patch({ legwearColor })}
            />
            <ColorRow
              label="Stripe / Trim Color"
              val={value.legwearAccent}
              swatches={CLOTH_SWATCHES}
              onChange={(legwearAccent) => patch({ legwearAccent })}
            />
            <div className="flex gap-2 py-0.5">
              <label className="flex flex-1 cursor-pointer items-center gap-1.5 rounded-md bg-black/10 px-2 py-1 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={value.legwearStripes}
                  onChange={(e) => patch({ legwearStripes: e.target.checked })}
                  className="accent-[#e8802a]"
                />
                Top Stripes
              </label>
              <label className="flex flex-1 cursor-pointer items-center gap-1.5 rounded-md bg-black/10 px-2 py-1 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={value.armWarmers}
                  onChange={(e) => patch({ armWarmers: e.target.checked })}
                  className="accent-[#e8802a]"
                />
                Arm Warmers
              </label>
            </div>

            <div className="border-t border-black/10 pt-2">
              <div className="mb-1 text-xs font-semibold">UV Topwear</div>
              <div className="grid grid-cols-3 gap-1">
                {TOPWEAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => patch({ topwear: opt.id })}
                    className={`cursor-pointer rounded-md px-1.5 py-1 text-xs font-semibold ${
                      value.topwear === opt.id
                        ? 'bg-[#e8802a] text-white'
                        : 'bg-black/10 hover:bg-black/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <ColorRow
              label="Topwear Color"
              val={value.topwearColor}
              swatches={CLOTH_SWATCHES}
              onChange={(topwearColor) => patch({ topwearColor })}
            />
            <ColorRow
              label="Top Accent Color"
              val={value.topwearAccent}
              swatches={CLOTH_SWATCHES}
              onChange={(topwearAccent) => patch({ topwearAccent })}
            />
          </>
        )}

        {tab === 'extras' && (
          <>
            <div>
              <div className="mb-1 text-xs font-semibold">Hat</div>
              <div className="grid grid-cols-3 gap-1">
                {HAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => patch({ hat: opt.id })}
                    className={`cursor-pointer rounded-md px-2 py-1 text-xs font-semibold ${
                      value.hat === opt.id
                        ? 'bg-[#e8802a] text-white'
                        : 'bg-black/10 hover:bg-black/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {(
                [
                  ['bowtie', 'Bowtie'],
                  ['collar', 'Collar & Bell'],
                  ['glasses', 'Glasses'],
                  ['backpack', 'Backpack'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 rounded-md bg-black/10 px-2.5 py-1.5 text-xs font-semibold"
                >
                  <input
                    type="checkbox"
                    checked={value[key]}
                    onChange={(e) => patch({ [key]: e.target.checked })}
                    className="accent-[#e8802a]"
                  />
                  {label}
                </label>
              ))}
            </div>

            <ColorRow
              label="Accessory Color"
              val={value.accessoryColor}
              swatches={CLOTH_SWATCHES}
              onChange={(accessoryColor) => patch({ accessoryColor })}
            />
          </>
        )}
      </div>
    </div>
  );
}
