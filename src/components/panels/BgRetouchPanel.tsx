import React from 'react';
import {
  CheckIcon,
  CloseIcon,
  EraserIcon,
  MaskIcon,
  PipetteIcon,
  ResetIcon,
  RetouchIcon,
} from '../icons/StudioIcons';
import type {
  BgRemovalConfig,
  ColorGradingState,
  InteractionMode,
  RetouchToolKind,
} from '../../types/editor';

interface BgRetouchPanelProps {
  bgConfig: BgRemovalConfig;
  bgProcessing: boolean;
  bgRemovedPercent: number | null;
  bgError: string | null;
  interactionMode: InteractionMode;
  retouchTool: RetouchToolKind;
  retouchBrushSize: number;
  retouchStrength: number;
  colorGrading: ColorGradingState;
  onUpdateBgConfig: (patch: Partial<BgRemovalConfig>) => void;
  onRunAutoBgPreview: () => void;
  onStartColorPickBg: () => void;
  onToggleBgRefineBrush: (action: 'erase' | 'restore') => void;
  onApplyBgRemoval: () => void;
  onCancelBgPreview: () => void;
  onRestoreOriginalBg: () => void;
  onSelectRetouchTool: (tool: RetouchToolKind) => void;
  onChangeRetouchSize: (val: number) => void;
  onChangeRetouchStrength: (val: number) => void;
  onClearRetouch: () => void;
  onChangeColorGrading: <K extends keyof ColorGradingState>(key: K, val: ColorGradingState[K], commit?: boolean) => void;
  onResetColorGrading: () => void;
}

export const BgRetouchPanel: React.FC<BgRetouchPanelProps> = ({
  bgConfig,
  bgProcessing,
  bgRemovedPercent,
  bgError,
  interactionMode,
  retouchTool,
  retouchBrushSize,
  retouchStrength,
  colorGrading,
  onUpdateBgConfig,
  onRunAutoBgPreview,
  onStartColorPickBg,
  onToggleBgRefineBrush,
  onApplyBgRemoval,
  onCancelBgPreview,
  onRestoreOriginalBg,
  onSelectRetouchTool,
  onChangeRetouchSize,
  onChangeRetouchStrength,
  onClearRetouch,
  onChangeColorGrading,
  onResetColorGrading,
}) => {
  const [r, g, b] = bgConfig.targetColor;
  const swatchCss = `rgb(${r}, ${g}, ${b})`;

  return (
    <div className="space-y-5">
      {/* Local Background Remover */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            <EraserIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Background Remover (Local)</span>
          </div>
          {bgConfig.applied && (
            <button
              type="button"
              onClick={onRestoreOriginalBg}
              className="font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#C8A96A] transition-colors hover:text-[#EAE6DF]"
            >
              Restore BG
            </button>
          )}
        </div>

        <p className="text-[11px] leading-relaxed text-[#7A7872]">
          Runs 100% locally in your browser using perimeter flood-fill or picked-color keying, with no photo upload required. Preview before applying, then export as transparent PNG/WebP.
        </p>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={bgProcessing}
            onClick={onRunAutoBgPreview}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] bg-[#E04F26] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E] disabled:opacity-50"
          >
            <MaskIcon className="h-3.5 w-3.5" />
            <span>{bgProcessing ? 'Processing...' : 'Auto Detect BG'}</span>
          </button>

          <button
            type="button"
            onClick={onStartColorPickBg}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border px-3 text-xs font-medium transition-colors ${
              interactionMode === 'bg-pick'
                ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                : 'border-[#2C2C29] bg-[#141413] text-[#D8D3CA] hover:border-[#C8A96A]'
            }`}
          >
            <PipetteIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span>Pick Color</span>
          </button>
        </div>

        {interactionMode === 'bg-pick' && (
          <div className="rounded-[2px] border border-[#C8A96A]/55 bg-[#141413] px-3 py-2 text-[11px] text-[#EAE6DF]">
            Click anywhere on the background area of your photo to key out that color.
          </div>
        )}

        {bgError && (
          <div className="rounded-[2px] border border-[#E04F26]/60 bg-[#E04F26]/10 px-3 py-2 text-[11px] text-[#EAE6DF]">
            {bgError}
          </div>
        )}

        {/* Tolerance & Feathering */}
        <div className="space-y-2.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-3">
          <div className="flex items-center justify-between text-[11px] text-[#D8D3CA]">
            <span>Target Color Sample</span>
            <span className="inline-flex items-center gap-1.5 font-mono-tabular">
              <span className="h-3.5 w-3.5 rounded-[2px] border border-[#42413C]" style={{ background: swatchCss }} />
              {bgConfig.mode === 'auto-edge' ? 'Edge Auto' : `${r},${g},${b}`}
            </span>
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-xs text-[#D8D3CA]">
              <label htmlFor="bg-tol">Sensitivity / Tolerance</label>
              <span className="font-mono-tabular text-[#C8A96A]">{bgConfig.tolerance}</span>
            </div>
            <input
              id="bg-tol"
              type="range"
              min={5}
              max={115}
              value={bgConfig.tolerance}
              onChange={(e) => onUpdateBgConfig({ tolerance: Number(e.target.value) })}
              className="studio-slider"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-xs text-[#D8D3CA]">
              <label htmlFor="bg-feather">Edge Feathering</label>
              <span className="font-mono-tabular text-[#C8A96A]">{bgConfig.feather}px</span>
            </div>
            <input
              id="bg-feather"
              type="range"
              min={0}
              max={20}
              value={bgConfig.feather}
              onChange={(e) => onUpdateBgConfig({ feather: Number(e.target.value) })}
              className="studio-slider"
            />
          </div>

          {/* Preview Backdrop Switcher */}
          {bgConfig.active && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[11px] text-[#9E9B94]">
                <span>Preview Backdrop</span>
                {bgRemovedPercent !== null && (
                  <span className="font-mono-tabular text-[#C8A96A]">{bgRemovedPercent}% removed</span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'checker', label: 'Alpha' },
                    { id: 'red-mask', label: 'Mask' },
                    { id: 'dark', label: 'Dark' },
                    { id: 'white', label: 'Paper' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdateBgConfig({ previewBg: p.id })}
                    className={`min-h-[34px] rounded-[2px] border text-[11px] font-medium transition-colors ${
                      bgConfig.previewBg === p.id
                        ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                        : 'border-[#2C2C29] bg-[#1C1C1A] text-[#9E9B94]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Manual Refine Brush */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onToggleBgRefineBrush('erase')}
                  className={`min-h-[36px] rounded-[2px] border text-[11px] font-medium transition-colors ${
                    interactionMode === 'bg-refine' && bgConfig.refineAction === 'erase'
                      ? 'border-[#E04F26] bg-[#E04F26]/20 text-[#EAE6DF]'
                      : 'border-[#2C2C29] bg-[#1C1C1A] text-[#D8D3CA]'
                  }`}
                >
                  Erase BG Brush
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBgRefineBrush('restore')}
                  className={`min-h-[36px] rounded-[2px] border text-[11px] font-medium transition-colors ${
                    interactionMode === 'bg-refine' && bgConfig.refineAction === 'restore'
                      ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                      : 'border-[#2C2C29] bg-[#1C1C1A] text-[#D8D3CA]'
                  }`}
                >
                  Restore Subject
                </button>
              </div>

              {/* Apply / Cancel */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={onApplyBgRemoval}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-[2px] bg-[#E04F26] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E]"
                >
                  <CheckIcon className="h-4 w-4" />
                  <span>Apply Cutout</span>
                </button>
                <button
                  type="button"
                  onClick={onCancelBgPreview}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-3 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#42413C]"
                >
                  <CloseIcon className="h-4 w-4" />
                  <span>Cancel</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Retouch Brushes */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            <RetouchIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Retouch Brushes</span>
          </div>
          <button
            type="button"
            onClick={onClearRetouch}
            className="font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#9E9B94] transition-colors hover:text-[#E04F26]"
          >
            Clear Retouch
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'heal', label: 'Spot Heal' },
              { id: 'soften', label: 'Soften Skin' },
              { id: 'sharpen', label: 'Local Sharpen' },
              { id: 'dodge', label: 'Brighten (Dodge)' },
              { id: 'burn', label: 'Darken (Burn)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectRetouchTool(item.id)}
              className={`min-h-[40px] rounded-[2px] border px-2.5 text-xs font-medium transition-colors ${
                interactionMode === 'retouch' && retouchTool === item.id
                  ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#42413C] hover:text-[#EAE6DF]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <div className="space-y-0.5">
            <div className="flex justify-between text-xs text-[#D8D3CA]">
              <label htmlFor="retouch-size">Brush Size</label>
              <span className="font-mono-tabular text-[#C8A96A]">{retouchBrushSize}px</span>
            </div>
            <input
              id="retouch-size"
              type="range"
              min={10}
              max={120}
              value={retouchBrushSize}
              onChange={(e) => onChangeRetouchSize(Number(e.target.value))}
              className="studio-slider"
            />
          </div>
          <div className="space-y-0.5">
            <div className="flex justify-between text-xs text-[#D8D3CA]">
              <label htmlFor="retouch-str">Intensity</label>
              <span className="font-mono-tabular text-[#C8A96A]">{retouchStrength}%</span>
            </div>
            <input
              id="retouch-str"
              type="range"
              min={10}
              max={100}
              value={retouchStrength}
              onChange={(e) => onChangeRetouchStrength(Number(e.target.value))}
              className="studio-slider"
            />
          </div>
        </div>
      </div>

      {/* Split-Tone Color Grading */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Color Grading (Split Tone)
          </span>
          <button
            type="button"
            onClick={onResetColorGrading}
            className="inline-flex items-center gap-1 font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#C8A96A] transition-colors hover:text-[#EAE6DF]"
          >
            <ResetIcon className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>

        <div className="space-y-2">
          <div className="space-y-0.5">
            <div className="flex justify-between text-[11px] text-[#D8D3CA]">
              <label htmlFor="cg-sh-hue">Shadows Hue</label>
              <span className="font-mono-tabular text-[#C8A96A]">{colorGrading.shadowsHue}°</span>
            </div>
            <input
              id="cg-sh-hue"
              type="range"
              min={0}
              max={360}
              value={colorGrading.shadowsHue}
              onChange={(e) => onChangeColorGrading('shadowsHue', Number(e.target.value), false)}
              onPointerUp={(e) => onChangeColorGrading('shadowsHue', Number((e.target as HTMLInputElement).value), true)}
              className="studio-slider"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-[11px] text-[#D8D3CA]">
              <label htmlFor="cg-sh-sat">Shadows Tint Amount</label>
              <span className="font-mono-tabular text-[#C8A96A]">{colorGrading.shadowsSat}%</span>
            </div>
            <input
              id="cg-sh-sat"
              type="range"
              min={0}
              max={60}
              value={colorGrading.shadowsSat}
              onChange={(e) => onChangeColorGrading('shadowsSat', Number(e.target.value), false)}
              onPointerUp={(e) => onChangeColorGrading('shadowsSat', Number((e.target as HTMLInputElement).value), true)}
              className="studio-slider"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-[11px] text-[#D8D3CA]">
              <label htmlFor="cg-hi-hue">Highlights Hue</label>
              <span className="font-mono-tabular text-[#C8A96A]">{colorGrading.highlightsHue}°</span>
            </div>
            <input
              id="cg-hi-hue"
              type="range"
              min={0}
              max={360}
              value={colorGrading.highlightsHue}
              onChange={(e) => onChangeColorGrading('highlightsHue', Number(e.target.value), false)}
              onPointerUp={(e) => onChangeColorGrading('highlightsHue', Number((e.target as HTMLInputElement).value), true)}
              className="studio-slider"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-[11px] text-[#D8D3CA]">
              <label htmlFor="cg-hi-sat">Highlights Tint Amount</label>
              <span className="font-mono-tabular text-[#C8A96A]">{colorGrading.highlightsSat}%</span>
            </div>
            <input
              id="cg-hi-sat"
              type="range"
              min={0}
              max={60}
              value={colorGrading.highlightsSat}
              onChange={(e) => onChangeColorGrading('highlightsSat', Number(e.target.value), false)}
              onPointerUp={(e) => onChangeColorGrading('highlightsSat', Number((e.target as HTMLInputElement).value), true)}
              className="studio-slider"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-[11px] text-[#D8D3CA]">
              <label htmlFor="cg-bal">Tone Balance</label>
              <span className="font-mono-tabular text-[#C8A96A]">{colorGrading.balance}</span>
            </div>
            <input
              id="cg-bal"
              type="range"
              min={-50}
              max={50}
              value={colorGrading.balance}
              onChange={(e) => onChangeColorGrading('balance', Number(e.target.value), false)}
              onPointerUp={(e) => onChangeColorGrading('balance', Number((e.target as HTMLInputElement).value), true)}
              className="studio-slider"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
