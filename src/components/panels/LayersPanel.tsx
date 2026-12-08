import React, { useState } from 'react';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  GroupIcon,
  LockIcon,
  PencilIcon,
  TrashIcon,
  UnlockIcon,
} from '../icons/StudioIcons';
import type {
  BlendModeValue,
  InteractionMode,
  SmartGuidesConfig,
  StudioLayer,
} from '../../types/editor';

interface LayersPanelProps {
  layers: StudioLayer[];
  selectedLayerId: string | null;
  smartGuides: SmartGuidesConfig;
  interactionMode: InteractionMode;
  maskAction: 'hide' | 'reveal';
  maskEdge: 'soft' | 'hard';
  maskBrushSize: number;
  onSelectLayer: (id: string) => void;
  onUpdateLayer: (id: string, patch: Partial<StudioLayer>, commit?: boolean) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down') => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onAssignGroup: (id: string, groupName: string) => void;
  onToggleGroupVisibility: (groupName: string) => void;
  onAlignLayer: (id: string, alignment: 'left' | 'center-x' | 'right' | 'top' | 'center-y' | 'bottom') => void;
  onUpdateSmartGuides: (patch: Partial<SmartGuidesConfig>) => void;
  onToggleMaskMode: () => void;
  onChangeMaskAction: (action: 'hide' | 'reveal') => void;
  onChangeMaskEdge: (edge: 'soft' | 'hard') => void;
  onChangeMaskBrushSize: (val: number) => void;
  onInvertMask: () => void;
  onResetMask: () => void;
}

const LAYER_TYPE_LABEL: Record<StudioLayer['type'], string> = {
  text: 'TXT',
  emoji: 'GLP',
  sticker: 'STK',
  shape: 'SHP',
  image: 'IMG',
  watermark: 'WMK',
  meme: 'MEM',
};

export const LayersPanel: React.FC<LayersPanelProps> = ({
  layers,
  selectedLayerId,
  smartGuides,
  interactionMode,
  maskAction,
  maskEdge,
  maskBrushSize,
  onSelectLayer,
  onUpdateLayer,
  onMoveLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onAssignGroup,
  onToggleGroupVisibility,
  onAlignLayer,
  onUpdateSmartGuides,
  onToggleMaskMode,
  onChangeMaskAction,
  onChangeMaskEdge,
  onChangeMaskBrushSize,
  onInvertMask,
  onResetMask,
}) => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [groupDraft, setGroupDraft] = useState('');

  const selected = layers.find((l) => l.id === selectedLayerId) || null;
  const groups = Array.from(new Set(layers.map((l) => l.groupName).filter(Boolean) as string[]));

  const commitRename = (id: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed) onUpdateLayer(id, { name: trimmed }, true);
    setRenamingId(null);
  };

  return (
    <div className="space-y-5">
      {/* Layer Stack */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="flex items-center justify-between">
          <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Layers ({layers.length})
          </span>
          {groups.length > 0 && (
            <span className="font-mono-tabular text-[11px] text-[#C8A96A]">{groups.length} group(s)</span>
          )}
        </div>

        {/* Layer Groups Strip */}
        {groups.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {groups.map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => onToggleGroupVisibility(grp)}
                className="rounded-[2px] border border-[#C8A96A]/50 bg-[#242421] px-2.5 py-1 font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
                title={`Toggle visibility of group "${grp}"`}
              >
                Group: {grp}
              </button>
            ))}
          </div>
        )}

        <div className="studio-scroll max-h-56 space-y-1.5 overflow-y-auto rounded-[2px] border border-[#2C2C29] bg-[#10100F] p-2">
          {layers.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-[#7A7872]">
              No overlay layers yet. Add text, emojis, stickers, shapes, or watermarks to manage them here.
            </div>
          ) : (
            [...layers].reverse().map((layer) => {
              const isSel = layer.id === selectedLayerId;
              const isRenaming = renamingId === layer.id;
              return (
                <div
                  key={layer.id}
                  onClick={() => onSelectLayer(layer.id)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 transition-colors ${
                    isSel
                      ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                      : 'border-[#2C2C29] bg-[#141413] text-[#D8D3CA] hover:border-[#42413C]'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="shrink-0 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[#C8A96A]">
                      {LAYER_TYPE_LABEL[layer.type]}
                    </span>
                    {isRenaming ? (
                      <input
                        type="text"
                        value={renameDraft}
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onBlur={() => commitRename(layer.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(layer.id);
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        className="w-full rounded-[2px] border border-[#C8A96A] bg-[#10100F] px-1.5 py-0.5 text-xs text-[#EAE6DF]"
                      />
                    ) : (
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium">{layer.name}</div>
                        <div className="font-mono-tabular text-[10px] text-[#7A7872]">
                          {Math.round(layer.opacity * 100)}%
                          {layer.groupName ? ` · ${layer.groupName}` : ''}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Rename ${layer.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRenamingId(layer.id);
                        setRenameDraft(layer.name);
                      }}
                      className="grid h-7 w-7 place-items-center rounded-[2px] text-[#9E9B94] transition-colors hover:bg-[#1C1C1A] hover:text-[#EAE6DF]"
                    >
                      <PencilIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateLayer(layer.id, { visible: !layer.visible }, true);
                      }}
                      className="grid h-7 w-7 place-items-center rounded-[2px] text-[#9E9B94] transition-colors hover:bg-[#1C1C1A] hover:text-[#C8A96A]"
                    >
                      {layer.visible ? <EyeIcon className="h-3.5 w-3.5" /> : <EyeOffIcon className="h-3.5 w-3.5 text-[#5E5C57]" />}
                    </button>
                    <button
                      type="button"
                      aria-label={layer.locked ? `Unlock ${layer.name}` : `Lock ${layer.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateLayer(layer.id, { locked: !layer.locked }, true);
                      }}
                      className="grid h-7 w-7 place-items-center rounded-[2px] text-[#9E9B94] transition-colors hover:bg-[#1C1C1A] hover:text-[#C8A96A]"
                    >
                      {layer.locked ? <LockIcon className="h-3.5 w-3.5 text-[#C8A96A]" /> : <UnlockIcon className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Layer Controls */}
        {selected && (
          <div className="space-y-3 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-3">
            <div className="space-y-0.5">
              <div className="flex justify-between text-xs text-[#D8D3CA]">
                <label htmlFor="layer-op">Layer Opacity</label>
                <span className="font-mono-tabular text-[#C8A96A]">{Math.round(selected.opacity * 100)}%</span>
              </div>
              <input
                id="layer-op"
                type="range"
                min={0}
                max={100}
                value={Math.round(selected.opacity * 100)}
                onChange={(e) => onUpdateLayer(selected.id, { opacity: Number(e.target.value) / 100 }, false)}
                onPointerUp={() => onUpdateLayer(selected.id, {}, true)}
                className="studio-slider"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="layer-blend" className="block font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#7A7872]">
                Blend Mode
              </label>
              <select
                id="layer-blend"
                value={selected.blendMode}
                onChange={(e) => onUpdateLayer(selected.id, { blendMode: e.target.value as BlendModeValue }, true)}
                className="min-h-[38px] w-full rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-xs text-[#EAE6DF]"
              >
                <option value="source-over">Normal</option>
                <option value="multiply">Multiply</option>
                <option value="screen">Screen</option>
                <option value="overlay">Overlay</option>
                <option value="soft-light">Soft Light</option>
                <option value="darken">Darken</option>
                <option value="lighten">Lighten</option>
              </select>
            </div>

            {/* Layer Order / Duplicate / Delete */}
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => onMoveLayer(selected.id, 'up')}
                title="Move Layer Up"
                className="flex min-h-[40px] flex-col items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] font-mono-tabular text-[10px] text-[#D8D3CA] transition-colors hover:border-[#C8A96A]"
              >
                <ArrowUpIcon className="h-3.5 w-3.5" />
                <span>Up</span>
              </button>
              <button
                type="button"
                onClick={() => onMoveLayer(selected.id, 'down')}
                title="Move Layer Down"
                className="flex min-h-[40px] flex-col items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] font-mono-tabular text-[10px] text-[#D8D3CA] transition-colors hover:border-[#C8A96A]"
              >
                <ArrowDownIcon className="h-3.5 w-3.5" />
                <span>Down</span>
              </button>
              <button
                type="button"
                onClick={() => onDuplicateLayer(selected.id)}
                title="Duplicate Layer"
                className="flex min-h-[40px] flex-col items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] font-mono-tabular text-[10px] text-[#D8D3CA] transition-colors hover:border-[#C8A96A]"
              >
                <CopyIcon className="h-3.5 w-3.5" />
                <span>Clone</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteLayer(selected.id)}
                title="Delete Layer"
                className="flex min-h-[40px] flex-col items-center justify-center rounded-[2px] border border-[#E04F26]/50 bg-[#E04F26]/10 font-mono-tabular text-[10px] text-[#EAE6DF] transition-colors hover:bg-[#E04F26]/20"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>

            {/* Layer Grouping */}
            <div className="flex gap-1.5">
              <input
                type="text"
                value={groupDraft}
                onChange={(e) => setGroupDraft(e.target.value)}
                placeholder="Assign group name..."
                aria-label="Layer group name"
                className="min-h-[38px] flex-1 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-xs text-[#EAE6DF] placeholder:text-[#6E6C66]"
              />
              <button
                type="button"
                onClick={() => {
                  onAssignGroup(selected.id, groupDraft.trim());
                  setGroupDraft('');
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-[2px] border border-[#C8A96A]/60 bg-[#242421] px-2.5 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
              >
                <GroupIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
                <span>Group</span>
              </button>
            </div>

            {/* Quick Layer Alignment */}
            <div className="space-y-1">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#7A7872]">
                Align Selected Layer
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'left', label: 'Left' },
                    { id: 'center-x', label: 'Center X' },
                    { id: 'right', label: 'Right' },
                    { id: 'top', label: 'Top' },
                    { id: 'center-y', label: 'Center Y' },
                    { id: 'bottom', label: 'Bottom' },
                  ] as const
                ).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onAlignLayer(selected.id, a.id)}
                    className="min-h-[34px] rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] text-[11px] text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Smart Guides & Alignment Settings */}
      <div className="space-y-2 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Smart Guides &amp; Snapping
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#D8D3CA]">
          <input
            type="checkbox"
            checked={smartGuides.enabled}
            onChange={(e) => onUpdateSmartGuides({ enabled: e.target.checked })}
            className="h-4 w-4 accent-[#E04F26]"
          />
          <span>Smart Alignment Guides (Center, Edge, Spacing)</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#D8D3CA]">
          <input
            type="checkbox"
            checked={smartGuides.snapToGrid}
            onChange={(e) => onUpdateSmartGuides({ snapToGrid: e.target.checked })}
            className="h-4 w-4 accent-[#E04F26]"
          />
          <span>Snap Layers to Active Grid</span>
        </label>
      </div>

      {/* Non-Destructive Layer Masking */}
      <div className="space-y-2.5">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Edit Masking (Hide / Reveal)
        </div>
        <button
          type="button"
          onClick={onToggleMaskMode}
          className={`min-h-[42px] w-full rounded-[2px] border text-xs font-medium transition-colors ${
            interactionMode === 'mask'
              ? 'border-[#E04F26] bg-[#E04F26]/20 text-[#EAE6DF]'
              : 'border-[#2C2C29] bg-[#141413] text-[#D8D3CA] hover:border-[#C8A96A]'
          }`}
        >
          {interactionMode === 'mask' ? 'Mask Brush: ACTIVE (Paint on Photo)' : 'Enable Mask Brush'}
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onChangeMaskAction('hide')}
            className={`min-h-[36px] rounded-[2px] border text-xs font-medium transition-colors ${
              maskAction === 'hide' ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]' : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94]'
            }`}
          >
            Hide Edits
          </button>
          <button
            type="button"
            onClick={() => onChangeMaskAction('reveal')}
            className={`min-h-[36px] rounded-[2px] border text-xs font-medium transition-colors ${
              maskAction === 'reveal' ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]' : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94]'
            }`}
          >
            Reveal Edits
          </button>
          <button
            type="button"
            onClick={() => onChangeMaskEdge('soft')}
            className={`min-h-[36px] rounded-[2px] border text-xs font-medium transition-colors ${
              maskEdge === 'soft' ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]' : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94]'
            }`}
          >
            Soft Edge
          </button>
          <button
            type="button"
            onClick={() => onChangeMaskEdge('hard')}
            className={`min-h-[36px] rounded-[2px] border text-xs font-medium transition-colors ${
              maskEdge === 'hard' ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]' : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94]'
            }`}
          >
            Hard Edge
          </button>
        </div>

        <div className="space-y-0.5">
          <div className="flex justify-between text-xs text-[#D8D3CA]">
            <label htmlFor="mask-sz">Mask Brush Size</label>
            <span className="font-mono-tabular text-[#C8A96A]">{maskBrushSize}px</span>
          </div>
          <input
            id="mask-sz"
            type="range"
            min={10}
            max={150}
            value={maskBrushSize}
            onChange={(e) => onChangeMaskBrushSize(Number(e.target.value))}
            className="studio-slider"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onInvertMask}
            className="min-h-[40px] rounded-[2px] border border-[#2C2C29] bg-[#141413] text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A]"
          >
            Invert Mask
          </button>
          <button
            type="button"
            onClick={onResetMask}
            className="min-h-[40px] rounded-[2px] border border-[#2C2C29] bg-[#141413] text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A]"
          >
            Reset Mask
          </button>
        </div>
      </div>
    </div>
  );
};
