import React, { useState } from 'react';
import {
  CheckIcon,
  CloseIcon,
  CropIcon,
  FlipHIcon,
  FlipVIcon,
  GridIcon,
  MoveIcon,
  RotateLeftIcon,
  RotateRightIcon,
} from '../icons/StudioIcons';
import type { GridConfig, GridLayoutSize, InteractionMode } from '../../types/editor';

interface CropGridPanelProps {
  interactionMode: InteractionMode;
  aspectRatio: string;
  grid: GridConfig;
  onEnterCropMode: (ratio?: string) => void;
  onSelectAspectRatio: (ratio: string) => void;
  onApplyCrop: () => void;
  onCancelCrop: () => void;
  onSwitchToMoveMode: () => void;
  onResetPosition: () => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onFlipH: () => void;
  onFlipV: () => void;
  onUpdateGrid: (patch: Partial<GridConfig>) => void;
}

const RATIOS = [
  { id: 'free', title: 'Free Crop', sub: 'Any size' },
  { id: '1:1', title: '1:1', sub: 'Square' },
  { id: '4:5', title: '4:5', sub: 'Portrait' },
  { id: '3:2', title: '3:2', sub: 'Landscape' },
  { id: '16:9', title: '16:9', sub: 'Widescreen' },
  { id: '9:16', title: '9:16', sub: 'Story / Reel' },
  { id: '4:3', title: '4:3', sub: 'Standard' },
];

const GRID_SIZES: GridLayoutSize[] = [1, 2, 3, 4, 5, 6];
const GRID_COLORS = ['#C8A96A', '#E04F26', '#EAE6DF', '#7A7872'];

export const CropGridPanel: React.FC<CropGridPanelProps> = ({
  interactionMode,
  aspectRatio,
  grid,
  onEnterCropMode,
  onSelectAspectRatio,
  onApplyCrop,
  onCancelCrop,
  onSwitchToMoveMode,
  onResetPosition,
  onRotateLeft,
  onRotateRight,
  onFlipH,
  onFlipV,
  onUpdateGrid,
}) => {
  const [customW, setCustomW] = useState('5');
  const [customH, setCustomH] = useState('4');
  const isCrop = interactionMode === 'crop';

  const applyCustomRatio = () => {
    const w = Math.max(1, Math.min(99, Number(customW) || 1));
    const h = Math.max(1, Math.min(99, Number(customH) || 1));
    onSelectAspectRatio(`${w}:${h}`);
    if (!isCrop) onEnterCropMode(`${w}:${h}`);
  };

  return (
    <div className="space-y-5">
      {/* Mode Clarity Banner (Crop Mode vs Move Mode) */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Workspace Mode
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onEnterCropMode()}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border text-xs font-medium transition-colors ${
              isCrop
                ? 'border-[#E04F26] bg-[#E04F26]/15 text-[#EAE6DF]'
                : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#42413C] hover:text-[#EAE6DF]'
            }`}
          >
            <CropIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Crop Mode</span>
          </button>
          <button
            type="button"
            onClick={onSwitchToMoveMode}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border text-xs font-medium transition-colors ${
              interactionMode === 'move'
                ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#42413C] hover:text-[#EAE6DF]'
            }`}
          >
            <MoveIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Move Mode</span>
          </button>
        </div>

        {isCrop ? (
          <div className="space-y-2.5 rounded-[2px] border border-[#C8A96A]/50 bg-[#141413] p-3">
            <p className="text-xs leading-relaxed text-[#D8D3CA]">
              Drag the 8 handles or interior box to adjust crop boundaries. After applying, Move Mode activates automatically so you can freely reposition the cropped image.
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onApplyCrop}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] bg-[#E04F26] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E]"
              >
                <CheckIcon className="h-4 w-4" />
                <span>Apply Crop</span>
              </button>
              <button
                type="button"
                onClick={onCancelCrop}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-3 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#42413C] hover:text-[#EAE6DF]"
              >
                <CloseIcon className="h-4 w-4" />
                <span>Cancel</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 py-2.5 text-xs text-[#9E9B94]">
            <span>Drag image freely to pan</span>
            <button
              type="button"
              onClick={onResetPosition}
              className="font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#C8A96A] transition-colors hover:text-[#EAE6DF]"
            >
              Reset Position
            </button>
          </div>
        )}
      </div>

      {/* Aspect Ratios */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Aspect Ratios
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {RATIOS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                onSelectAspectRatio(r.id);
                if (!isCrop) onEnterCropMode(r.id);
              }}
              className={`flex min-h-[48px] flex-col items-start justify-center rounded-[2px] border px-3 py-2 text-left transition-colors ${
                aspectRatio === r.id
                  ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#D8D3CA] hover:border-[#42413C]'
              }`}
            >
              <span className="font-mono-tabular text-xs font-medium">{r.title}</span>
              <span className="text-[11px] text-[#7A7872]">{r.sub}</span>
            </button>
          ))}
        </div>

        {/* Custom Aspect Ratio */}
        <div className="space-y-1.5 pt-1">
          <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#7A7872]">
            Custom Aspect Ratio
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={99}
              value={customW}
              onChange={(e) => setCustomW(e.target.value)}
              aria-label="Custom ratio width"
              className="min-h-[40px] w-16 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2 text-center font-mono-tabular text-xs text-[#EAE6DF]"
            />
            <span className="font-mono-tabular text-xs text-[#7A7872]">:</span>
            <input
              type="number"
              min={1}
              max={99}
              value={customH}
              onChange={(e) => setCustomH(e.target.value)}
              aria-label="Custom ratio height"
              className="min-h-[40px] w-16 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2 text-center font-mono-tabular text-xs text-[#EAE6DF]"
            />
            <button
              type="button"
              onClick={applyCustomRatio}
              className="min-h-[40px] flex-1 rounded-[2px] border border-[#C8A96A]/60 bg-[#242421] px-3 font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
            >
              Set Ratio
            </button>
          </div>
        </div>
      </div>

      {/* Rotate & Flip */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Rotate &amp; Flip
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onRotateLeft}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
          >
            <RotateLeftIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Rotate Left</span>
          </button>
          <button
            type="button"
            onClick={onRotateRight}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
          >
            <RotateRightIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Rotate Right</span>
          </button>
          <button
            type="button"
            onClick={onFlipH}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
          >
            <FlipHIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Flip H</span>
          </button>
          <button
            type="button"
            onClick={onFlipV}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
          >
            <FlipVIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Flip V</span>
          </button>
        </div>
      </div>

      {/* 6 Grid Layout Options (1x1 through 6x6) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 whitespace-nowrap font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#9E9B94]">
            <GridIcon className="h-3.5 w-3.5 shrink-0 text-[#C8A96A]" />
            <span>Grid Layout (1×1–6×6)</span>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#D8D3CA]">
            <input
              type="checkbox"
              checked={grid.enabled}
              onChange={(e) => onUpdateGrid({ enabled: e.target.checked })}
              className="h-4 w-4 accent-[#E04F26]"
            />
            <span>Show</span>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {GRID_SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => onUpdateGrid({ size: sz, enabled: true })}
              className={`min-h-[42px] rounded-[2px] border font-mono-tabular text-xs font-medium transition-colors ${
                grid.enabled && grid.size === sz
                  ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#42413C] hover:text-[#EAE6DF]'
              }`}
            >
              {sz}×{sz}
            </button>
          ))}
        </div>

        <div className="space-y-2.5 pt-1">
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#D8D3CA]">
              <label htmlFor="grid-spacing">Grid Margin Spacing</label>
              <span className="font-mono-tabular text-[#C8A96A]">{grid.spacing}%</span>
            </div>
            <input
              id="grid-spacing"
              type="range"
              min={0}
              max={15}
              value={grid.spacing}
              onChange={(e) => onUpdateGrid({ spacing: Number(e.target.value) })}
              className="studio-slider"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#D8D3CA]">
              <label htmlFor="grid-opacity">Grid Opacity</label>
              <span className="font-mono-tabular text-[#C8A96A]">{grid.opacity}%</span>
            </div>
            <input
              id="grid-opacity"
              type="range"
              min={10}
              max={100}
              value={grid.opacity}
              onChange={(e) => onUpdateGrid({ opacity: Number(e.target.value) })}
              className="studio-slider"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <label htmlFor="grid-color" className="text-xs text-[#D8D3CA]">
              Grid Line Color
            </label>
            <div className="flex items-center gap-1.5">
              {GRID_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Set grid color ${c}`}
                  onClick={() => onUpdateGrid({ color: c })}
                  className={`h-6 w-6 rounded-[2px] border transition-colors ${
                    grid.color.toUpperCase() === c
                      ? 'border-[#EAE6DF] ring-1 ring-[#EAE6DF]'
                      : 'border-[#2C2C29]'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                id="grid-color"
                type="color"
                value={grid.color}
                onChange={(e) => onUpdateGrid({ color: e.target.value })}
                className="h-7 w-7 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-[#9E9B94]">
            <input
              type="checkbox"
              checked={grid.bakeIntoExport}
              onChange={(e) => onUpdateGrid({ bakeIntoExport: e.target.checked })}
              className="h-4 w-4 accent-[#E04F26]"
            />
            <span>Include grid lines in exported image (off by default)</span>
          </label>
        </div>
      </div>
    </div>
  );
};
