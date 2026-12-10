import { useState } from 'react';
import type { InventoryItem } from '../game/types';

interface RobloxInventoryProps {
  hotbar: Array<InventoryItem | null>;
  backpack: InventoryItem[];
  equippedSlot: number | null;
  backpackOpen: boolean;
  onToggleBackpack: () => void;
  onSelectSlot: (slotIndex: number) => void;
  onSwapBackpackItem: (backpackIndex: number, targetHotbarIndex?: number) => void;
  onUseEquipped: () => void;
}

export function RobloxInventory({
  hotbar,
  backpack,
  equippedSlot,
  backpackOpen,
  onToggleBackpack,
  onSelectSlot,
  onSwapBackpackItem,
  onUseEquipped,
}: RobloxInventoryProps) {
  const [selectedBpIdx, setSelectedBpIdx] = useState<number | null>(null);
  const equippedItem = equippedSlot !== null ? hotbar[equippedSlot] : null;

  const handleHotbarClick = (idx: number) => {
    if (selectedBpIdx !== null) {
      onSwapBackpackItem(selectedBpIdx, idx);
      setSelectedBpIdx(null);
    } else {
      onSelectSlot(idx);
    }
  };

  const handleBackpackClick = (bpIdx: number) => {
    if (selectedBpIdx === bpIdx) {
      onSwapBackpackItem(bpIdx);
      setSelectedBpIdx(null);
    } else {
      setSelectedBpIdx(bpIdx);
    }
  };

  return (
    <>
      {/* Backpack Grid Drawer */}
      {backpackOpen && (
        <div
          className="fixed bottom-[92px] left-1/2 z-30 w-[min(460px,94vw)] -translate-x-1/2 rounded-xl border-2 border-white/25 bg-[#1b202be8] p-3 text-white shadow-2xl backdrop-blur-sm"
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
        >
          <div className="mb-2 flex items-center justify-between border-b border-white/15 pb-1.5">
            <div className="text-sm font-bold tracking-wide">
              🎒 Backpack ({backpack.length})
            </div>
            <div className="flex items-center gap-2 text-[11px] text-white/75">
              <span>
                {selectedBpIdx !== null
                  ? 'Click a hotbar slot (1–9) to place, or click again to auto-equip'
                  : 'Click an item to move into your hotbar'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedBpIdx(null);
                  onToggleBackpack();
                }}
                className="cursor-pointer rounded bg-white/15 px-2 py-0.5 font-semibold text-white hover:bg-white/25"
              >
                Close (B)
              </button>
            </div>
          </div>

          {backpack.length === 0 ? (
            <div className="py-4 text-center text-xs text-white/60">
              Your backpack overflow is empty. Extra fish &amp; snacks go here when slots 1–9 are full!
            </div>
          ) : (
            <div className="grid max-h-[190px] grid-cols-5 gap-2 overflow-y-auto pr-1 sm:grid-cols-6">
              {backpack.map((item, idx) => {
                const isSelected = selectedBpIdx === idx;
                return (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    onClick={() => handleBackpackClick(idx)}
                    className={`relative flex h-16 cursor-pointer flex-col items-center justify-center rounded-lg border-2 p-1 transition-all ${
                      isSelected
                        ? 'border-[#58b3ff] bg-[#2f4b70]'
                        : 'border-white/20 bg-white/10 hover:border-white/45 hover:bg-white/15'
                    }`}
                    title={`${item.name}${item.value ? ` (${item.value} coins)` : ''}`}
                  >
                    <span className="text-xl leading-none">{item.icon}</span>
                    <span className="mt-1 w-full truncate text-center text-[10px] font-semibold">
                      {item.name}
                    </span>
                    {item.count > 1 && (
                      <span className="absolute right-1 bottom-0.5 text-[10px] font-bold text-amber-300">
                        ×{item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Equipped Item Quick Action Badge */}
      {equippedItem && (
        <div
          className="fixed bottom-[76px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-white/20 bg-[#1b202bd9] px-2.5 py-0.5 text-xs text-white shadow"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span>
            {equippedItem.icon} <b>{equippedItem.name}</b>
            {equippedItem.category === 'fish' && equippedItem.value
              ? ` · ${equippedItem.value}c`
              : ''}
          </span>
          {(equippedItem.category === 'consumable' ||
            equippedItem.id === 'tool_hammer' ||
            equippedItem.id === 'tool_rod') && (
            <button
              type="button"
              onClick={onUseEquipped}
              className="cursor-pointer rounded bg-[#e8802a] px-1.5 py-0.5 text-[11px] font-bold text-white hover:brightness-110"
            >
              {equippedItem.category === 'consumable'
                ? 'Use (G)'
                : equippedItem.id === 'tool_hammer'
                  ? 'Decor (T)'
                  : 'Cast (F)'}
            </button>
          )}
        </div>
      )}

      {/* Classic Roblox-Style 9-Slot Hotbar */}
      <div
        className="fixed bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-xl border-2 border-white/20 bg-[#181c26d9] p-1 shadow-xl backdrop-blur-sm"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {hotbar.map((item, idx) => {
          const isEquipped = equippedSlot === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleHotbarClick(idx)}
              className={`relative flex h-[54px] w-[54px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 transition-all sm:h-[58px] sm:w-[58px] ${
                isEquipped
                  ? 'scale-[1.03] border-[#61b9ff] bg-[#2a3f5fd9] shadow-[0_0_10px_rgba(97,185,255,0.45)]'
                  : selectedBpIdx !== null
                    ? 'border-amber-400/70 bg-white/10 hover:bg-white/20'
                    : 'border-white/15 bg-black/35 hover:border-white/40 hover:bg-black/45'
              }`}
              title={item ? `${item.name} (${idx + 1})` : `Empty slot ${idx + 1}`}
            >
              <span className="absolute top-0.5 left-1 text-[10px] font-bold text-white/65">
                {idx + 1}
              </span>
              {item && (
                <>
                  <span className="text-xl leading-none">{item.icon}</span>
                  <span className="mt-0.5 w-[90%] truncate text-center text-[9px] font-semibold text-white/95">
                    {item.name}
                  </span>
                  {item.count > 1 && (
                    <span className="absolute right-1 bottom-0.5 text-[10px] font-bold text-amber-300">
                      ×{item.count}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}

        {/* Backpack Toggle Button */}
        <button
          type="button"
          onClick={() => {
            setSelectedBpIdx(null);
            onToggleBackpack();
          }}
          className={`relative ml-0.5 flex h-[54px] w-[50px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 transition-colors sm:h-[58px] ${
            backpackOpen
              ? 'border-[#e8802a] bg-[#e8802a]/30 text-white'
              : 'border-white/15 bg-white/10 text-white/90 hover:border-white/40 hover:bg-white/20'
          }`}
          title="Open Backpack (B)"
        >
          <span className="text-lg leading-none">🎒</span>
          <span className="mt-0.5 text-[9px] font-bold">Bag (B)</span>
          {backpack.length > 0 && (
            <span className="absolute top-0.5 right-1 rounded bg-[#e8802a] px-1 text-[9px] font-bold text-white">
              {backpack.length}
            </span>
          )}
        </button>
      </div>
    </>
  );
}
