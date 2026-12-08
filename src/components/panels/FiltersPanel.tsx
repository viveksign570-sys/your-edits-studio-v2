import React from 'react';
import { FlipHIcon, FlipVIcon } from '../icons/StudioIcons';
import {
  FILTER_PRESETS,
  type FrameStyle,
  type GradientPresetId,
  type SymmetryMode,
} from '../../types/editor';

interface FiltersPanelProps {
  filter: string;
  filterIntensity: number;
  gradient: GradientPresetId;
  gradientOpacity: number;
  gradientBlend: GlobalCompositeOperation;
  symmetry: SymmetryMode;
  frame: FrameStyle;
  frameWidth: number;
  onSelectFilter: (id: string) => void;
  onChangeFilterIntensity: (val: number, commit?: boolean) => void;
  onSelectGradient: (id: GradientPresetId) => void;
  onChangeGradientOpacity: (val: number, commit?: boolean) => void;
  onChangeGradientBlend: (blend: GlobalCompositeOperation) => void;
  onSelectSymmetry: (sym: SymmetryMode) => void;
  onFlipH: () => void;
  onFlipV: () => void;
  onChangeFrame: (frame: FrameStyle) => void;
  onChangeFrameWidth: (val: number, commit?: boolean) => void;
}

const GRADIENTS: Array<{ id: GradientPresetId; name: string; swatch: string }> = [
  { id: 'none', name: 'None', swatch: 'none' },
  { id: 'sunset', name: 'Sunset', swatch: '#C85A32' },
  { id: 'cyberpunk', name: 'Duotone', swatch: '#4B6B7A' },
  { id: 'neon-pulse', name: 'Prism', swatch: '#8E6B4F' },
  { id: 'golden', name: 'Golden', swatch: '#C8A96A' },
  { id: 'emerald', name: 'Emerald', swatch: '#4D6B53' },
  { id: 'vintage', name: 'Vintage', swatch: '#8A6740' },
];

export const FiltersPanel: React.FC<FiltersPanelProps> = ({
  filter,
  filterIntensity,
  gradient,
  gradientOpacity,
  gradientBlend,
  symmetry,
  frame,
  frameWidth,
  onSelectFilter,
  onChangeFilterIntensity,
  onSelectGradient,
  onChangeGradientOpacity,
  onChangeGradientBlend,
  onSelectSymmetry,
  onFlipH,
  onFlipV,
  onChangeFrame,
  onChangeFrameWidth,
}) => {
  return (
    <div className="space-y-5">
      {/* 14 Filter Presets */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="flex items-center justify-between">
          <span className="font-mono-tabular text-[11px] font-medium text-[#C8A96A]">Filter Presets (14)</span>
          <span className="font-mono-tabular text-[11px] text-[#EAE6DF]">{filterIntensity}%</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {FILTER_PRESETS.map((preset) => {
            const active = filter === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectFilter(preset.id)}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-1.5 rounded-[2px] border p-2 transition-colors ${
                  active
                    ? 'border-[#E04F26] bg-[#242421] text-[#EAE6DF]'
                    : 'border-[#2C2C29] bg-[#1C1C1A] text-[#A6A29A] hover:border-[#42413C] hover:text-[#EAE6DF]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-3.5 w-8 border border-[#42413C]"
                  style={{ background: preset.previewGradient }}
                />
                <span className="max-w-full truncate font-mono-tabular text-[10px] font-medium">
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filter Intensity */}
        <div className="space-y-0.5 pt-1">
          <div className="flex justify-between text-[11px]">
            <label htmlFor="filter-intensity" className="font-mono-tabular text-[#A6A29A]">
              Filter Intensity
            </label>
            <span className="font-mono-tabular text-[#C8A96A]">{filterIntensity}%</span>
          </div>
          <input
            id="filter-intensity"
            type="range"
            min={0}
            max={100}
            value={filterIntensity}
            disabled={filter === 'none'}
            onChange={(e) => onChangeFilterIntensity(Number(e.target.value), false)}
            onPointerUp={(e) => onChangeFilterIntensity(Number((e.target as HTMLInputElement).value), true)}
            className="studio-slider disabled:opacity-40"
          />
        </div>
      </div>

      {/* Gradient Overlays & Blend Modes */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] font-medium text-[#C8A96A]">Gradient Overlays</div>
        <div className="grid grid-cols-3 gap-1.5">
          {GRADIENTS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelectGradient(g.id)}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-[2px] border p-1.5 font-mono-tabular text-[10px] font-medium transition-colors ${
                gradient === g.id
                  ? 'border-[#E04F26] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#1C1C1A] text-[#A6A29A] hover:border-[#42413C] hover:text-[#EAE6DF]'
              }`}
            >
              <span
                aria-hidden="true"
                className="grid h-3.5 w-7 place-items-center border border-[#42413C] text-[9px]"
                style={g.swatch === 'none' ? undefined : { backgroundColor: g.swatch }}
              >
                {g.swatch === 'none' ? '0' : ''}
              </span>
              <span className="truncate">{g.name}</span>
            </button>
          ))}
        </div>

        <div className="space-y-0.5">
          <div className="flex justify-between text-[11px]">
            <label htmlFor="grad-opacity" className="font-mono-tabular text-[#A6A29A]">
              Overlay Opacity
            </label>
            <span className="font-mono-tabular text-[#C8A96A]">{gradientOpacity}%</span>
          </div>
          <input
            id="grad-opacity"
            type="range"
            min={5}
            max={100}
            value={gradientOpacity}
            onChange={(e) => onChangeGradientOpacity(Number(e.target.value), false)}
            onPointerUp={(e) => onChangeGradientOpacity(Number((e.target as HTMLInputElement).value), true)}
            className="studio-slider"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="grad-blend" className="font-mono-tabular block text-[11px] text-[#A6A29A]">
            Blend Mode
          </label>
          <select
            id="grad-blend"
            value={gradientBlend}
            onChange={(e) => onChangeGradientBlend(e.target.value as GlobalCompositeOperation)}
            className="min-h-[42px] w-full rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-3 text-xs font-medium text-[#EAE6DF]"
          >
            <option value="overlay">Overlay</option>
            <option value="screen">Screen</option>
            <option value="multiply">Multiply</option>
            <option value="soft-light">Soft Light</option>
            <option value="color">Color Duotone</option>
          </select>
        </div>
      </div>

      {/* Mirror, Symmetry & Flip */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] font-medium text-[#C8A96A]">Mirror, Symmetry &amp; Flip</div>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'none', label: 'Normal' },
              { id: 'horizontal', label: 'H-Mirror' },
              { id: 'vertical', label: 'V-Mirror' },
              { id: 'quad', label: '4-Way Quad' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSymmetry(s.id)}
              className={`min-h-[42px] rounded-[2px] border px-3 text-xs font-semibold transition-colors ${
                symmetry === s.id
                  ? 'border-[#E04F26] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#1C1C1A] text-[#A6A29A] hover:border-[#42413C] hover:text-[#EAE6DF]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onFlipH}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-3 text-xs font-semibold text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
          >
            <FlipHIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Flip H</span>
          </button>
          <button
            type="button"
            onClick={onFlipV}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-3 text-xs font-semibold text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
          >
            <FlipVIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Flip V</span>
          </button>
        </div>
      </div>

      {/* Borders / Frames */}
      <div className="space-y-3">
        <div className="font-mono-tabular text-[11px] font-medium text-[#C8A96A]">Borders &amp; Frames</div>
        <select
          aria-label="Border frame style"
          value={frame}
          onChange={(e) => onChangeFrame(e.target.value as FrameStyle)}
          className="min-h-[42px] w-full rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-3 text-xs font-medium text-[#EAE6DF]"
        >
          <option value="none">None</option>
          <option value="white">Gallery Alabaster</option>
          <option value="dark">Darkroom Graphite</option>
          <option value="purple">Vermilion Accent</option>
          <option value="cyan">Raw Brass Frame</option>
          <option value="polaroid">Classic Print Border</option>
        </select>

        {frame !== 'none' && (
          <div className="space-y-0.5">
            <div className="flex justify-between text-[11px]">
              <label htmlFor="frame-width" className="font-mono-tabular text-[#A6A29A]">
                Border Thickness
              </label>
              <span className="font-mono-tabular text-[#C8A96A]">{frameWidth}%</span>
            </div>
            <input
              id="frame-width"
              type="range"
              min={1}
              max={10}
              value={frameWidth}
              onChange={(e) => onChangeFrameWidth(Number(e.target.value), false)}
              onPointerUp={(e) => onChangeFrameWidth(Number((e.target as HTMLInputElement).value), true)}
              className="studio-slider"
            />
          </div>
        )}
      </div>
    </div>
  );
};
