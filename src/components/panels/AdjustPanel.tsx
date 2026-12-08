import React, { useEffect, useRef, useState } from 'react';
import { AutoToneIcon, ResetIcon } from '../icons/StudioIcons';
import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_CURVES,
  type AdjustmentsState,
  type CurveChannel,
  type CurvesState,
} from '../../types/editor';
import { buildCurveLUT } from '../../engine/geometry';

interface AdjustPanelProps {
  adjustments: AdjustmentsState;
  curves: CurvesState;
  histogramCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  onChangeAdjustment: <K extends keyof AdjustmentsState>(key: K, value: AdjustmentsState[K], commit?: boolean) => void;
  onResetAdjustment: (key: keyof AdjustmentsState) => void;
  onResetAllAdjustments: () => void;
  onChangeCurve: (channel: CurveChannel, point: 's' | 'm' | 'h', value: number, commit?: boolean) => void;
  onResetCurves: () => void;
  onAutoEnhance: () => void;
}

const TONE_SLIDERS: Array<{
  key: keyof AdjustmentsState;
  label: string;
  min: number;
  max: number;
  suffix: string;
}> = [
  { key: 'exposure', label: 'Exposure', min: -50, max: 50, suffix: '' },
  { key: 'brightness', label: 'Brightness', min: 0, max: 200, suffix: '%' },
  { key: 'contrast', label: 'Contrast', min: 0, max: 200, suffix: '%' },
  { key: 'highlights', label: 'Highlights', min: -50, max: 50, suffix: '' },
  { key: 'shadows', label: 'Shadows', min: -50, max: 50, suffix: '' },
  { key: 'saturation', label: 'Saturation', min: 0, max: 200, suffix: '%' },
  { key: 'temperature', label: 'Temperature', min: -50, max: 50, suffix: '' },
  { key: 'tint', label: 'Tint', min: -50, max: 50, suffix: '' },
];

const DETAIL_SLIDERS: Array<{
  key: keyof AdjustmentsState;
  label: string;
  min: number;
  max: number;
  suffix: string;
}> = [
  { key: 'sharpness', label: 'Sharpness', min: 0, max: 100, suffix: '%' },
  { key: 'grain', label: 'Grain', min: 0, max: 100, suffix: '%' },
  { key: 'vignette', label: 'Vignette', min: 0, max: 100, suffix: '%' },
  { key: 'blur', label: 'Blur', min: 0, max: 12, suffix: 'px' },
];

const CHANNEL_META: Record<CurveChannel, { label: string; color: string }> = {
  rgb: { label: 'RGB', color: '#EAE6DF' },
  r: { label: 'Red', color: '#E04F26' },
  g: { label: 'Green', color: '#7E9A68' },
  b: { label: 'Blue', color: '#C8A96A' },
};

export const AdjustPanel: React.FC<AdjustPanelProps> = ({
  adjustments,
  curves,
  histogramCanvasRef,
  onChangeAdjustment,
  onResetAdjustment,
  onResetAllAdjustments,
  onChangeCurve,
  onResetCurves,
  onAutoEnhance,
}) => {
  const [activeChannel, setActiveChannel] = useState<CurveChannel>('rgb');
  const curveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingHandleRef = useRef<'s' | 'm' | 'h' | null>(null);

  useEffect(() => {
    const c = curveCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = '#2C2C29';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo((w / 4) * i, 0);
      ctx.lineTo((w / 4) * i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, (h / 4) * i);
      ctx.lineTo(w, (h / 4) * i);
      ctx.stroke();
    }

    ctx.strokeStyle = '#42413C';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    const lut = buildCurveLUT(curves[activeChannel]);
    const strokeColor = CHANNEL_META[activeChannel].color;

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < 256; x++) {
      const px = (x / 255) * w;
      const py = h - (lut[x] / 255) * h;
      if (x === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const handles = [
      { x: 0.25 * w, y: h - (lut[64] / 255) * h },
      { x: 0.5 * w, y: h - (lut[128] / 255) * h },
      { x: 0.75 * w, y: h - (lut[192] / 255) * h },
    ];
    for (const pt of handles) {
      ctx.fillStyle = '#141413';
      ctx.fillRect(pt.x - 4, pt.y - 4, 8, 8);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(pt.x - 4, pt.y - 4, 8, 8);
    }
  }, [curves, activeChannel]);

  const handleCurvePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    draggingHandleRef.current = nx < 0.38 ? 's' : nx < 0.63 ? 'm' : 'h';
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCurvePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const handle = draggingHandleRef.current;
    if (!handle) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const baseVal = handle === 's' ? 64 : handle === 'm' ? 128 : 192;
    const offset = Math.max(-60, Math.min(60, Math.round((1 - ny) * 255 - baseVal)));
    onChangeCurve(activeChannel, handle, offset, false);
  };

  const handleCurvePointerUp = () => {
    if (draggingHandleRef.current) {
      const h = draggingHandleRef.current;
      draggingHandleRef.current = null;
      onChangeCurve(activeChannel, h, curves[activeChannel][h], true);
    }
  };

  const renderSlider = (item: (typeof TONE_SLIDERS)[number]) => {
    const val = adjustments[item.key];
    const isModified = val !== DEFAULT_ADJUSTMENTS[item.key];
    return (
      <div key={item.key} className="space-y-0.5">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor={`adj-${item.key}`} className="font-mono-tabular text-[11px] text-[#A6A29A]">
            {item.label}
          </label>
          <div className="flex items-center gap-1.5">
            <output
              htmlFor={`adj-${item.key}`}
              className={`font-mono-tabular text-[11px] font-medium ${
                isModified ? 'text-[#C8A96A]' : 'text-[#EAE6DF]'
              }`}
            >
              {val > 0 && item.min < 0 ? `+${val}` : val}
              {item.suffix}
            </output>
            {isModified && (
              <button
                type="button"
                onClick={() => onResetAdjustment(item.key)}
                title={`Reset ${item.label}`}
                aria-label={`Reset ${item.label}`}
                className="grid h-6 w-6 place-items-center rounded-[2px] text-[#A6A29A] transition-colors hover:bg-[#242421] hover:text-[#EAE6DF]"
              >
                <ResetIcon className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
        <input
          id={`adj-${item.key}`}
          type="range"
          min={item.min}
          max={item.max}
          value={val}
          onChange={(e) => onChangeAdjustment(item.key, Number(e.target.value), false)}
          onPointerUp={(e) => onChangeAdjustment(item.key, Number((e.target as HTMLInputElement).value), true)}
          onKeyUp={(e) => onChangeAdjustment(item.key, Number((e.target as HTMLInputElement).value), true)}
          className="studio-slider"
        />
      </div>
    );
  };

  const activeCurve = curves[activeChannel];
  const isCurvesModified = JSON.stringify(curves) !== JSON.stringify(DEFAULT_CURVES);

  return (
    <div className="space-y-5">
      {/* Auto-Enhance Console Block */}
      <div className="rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] p-3.5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="font-display text-sm font-bold text-[#EAE6DF]">Auto Enhance</div>
            <p className="mt-0.5 text-[11px] text-[#A6A29A]">Balances tone, exposure, and contrast locally</p>
          </div>
          <AutoToneIcon className="h-4 w-4 text-[#C8A96A]" />
        </div>
        <button
          type="button"
          onClick={onAutoEnhance}
          className="min-h-[44px] w-full rounded-[2px] bg-[#E04F26] px-3 py-2 text-xs font-semibold text-[#141413] transition-colors hover:bg-[#C8431E]"
        >
          Apply Auto Enhance
        </button>
      </div>

      {/* Live RGB Histogram */}
      <div className="space-y-2 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] font-medium text-[#C8A96A]">RGB Histogram</div>
        <div className="overflow-hidden rounded-[2px] border border-[#2C2C29] bg-[#10100F] p-1.5">
          <canvas
            ref={histogramCanvasRef}
            width={280}
            height={76}
            aria-label="Live RGB tonal histogram"
            className="block h-[74px] w-full"
          />
        </div>
      </div>

      {/* Light & Color */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] font-medium text-[#C8A96A]">Light &amp; Color</div>
        {TONE_SLIDERS.map(renderSlider)}
      </div>

      {/* Detail & Texture */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] font-medium text-[#C8A96A]">Detail &amp; Atmosphere</div>
        {DETAIL_SLIDERS.map(renderSlider)}
      </div>

      {/* RGB Tone Curves */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="flex items-center justify-between">
          <span className="font-mono-tabular text-[11px] font-medium text-[#C8A96A]">RGB Tone Curves</span>
          {isCurvesModified && (
            <button
              type="button"
              onClick={onResetCurves}
              className="font-mono-tabular text-[11px] font-medium text-[#E04F26] hover:text-[#EAE6DF]"
            >
              Reset Curves
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-1" role="group" aria-label="Tone curve channels">
          {(['rgb', 'r', 'g', 'b'] as CurveChannel[]).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setActiveChannel(ch)}
              className={`font-mono-tabular min-h-[38px] rounded-[2px] border text-[11px] font-medium transition-colors ${
                activeChannel === ch
                  ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#1C1C1A] text-[#A6A29A] hover:text-[#EAE6DF]'
              }`}
            >
              {CHANNEL_META[ch].label}
            </button>
          ))}
        </div>

        <div className="rounded-[2px] border border-[#2C2C29] bg-[#10100F] p-2.5">
          <canvas
            ref={curveCanvasRef}
            width={260}
            height={144}
            onPointerDown={handleCurvePointerDown}
            onPointerMove={handleCurvePointerMove}
            onPointerUp={handleCurvePointerUp}
            onPointerCancel={handleCurvePointerUp}
            aria-label="Interactive RGB tone curve graph"
            className="block h-[140px] w-full cursor-ns-resize touch-none"
          />

          <div className="mt-3 space-y-2">
            {(
              [
                { k: 's', label: 'Shadows' },
                { k: 'm', label: 'Midtones' },
                { k: 'h', label: 'Highlights' },
              ] as const
            ).map(({ k, label }) => (
              <div key={k} className="space-y-0.5">
                <div className="flex justify-between text-[11px] text-[#A6A29A]">
                  <label htmlFor={`curve-${k}`} className="font-mono-tabular">{label}</label>
                  <span className="font-mono-tabular text-[#C8A96A]">{activeCurve[k]}</span>
                </div>
                <input
                  id={`curve-${k}`}
                  type="range"
                  min={-60}
                  max={60}
                  value={activeCurve[k]}
                  onChange={(e) => onChangeCurve(activeChannel, k, Number(e.target.value), false)}
                  onPointerUp={(e) =>
                    onChangeCurve(activeChannel, k, Number((e.target as HTMLInputElement).value), true)
                  }
                  className="studio-slider"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reset All */}
      <button
        type="button"
        onClick={onResetAllAdjustments}
        className="min-h-[44px] w-full rounded-[2px] border border-[#42413C] bg-[#1C1C1A] px-4 text-xs font-semibold text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
      >
        Reset All Adjustments
      </button>
    </div>
  );
};
