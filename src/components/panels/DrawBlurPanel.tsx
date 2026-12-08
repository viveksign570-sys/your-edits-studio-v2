import React from 'react';
import {
  ArrowVectorIcon,
  CircleIcon,
  DrawIcon,
  EraserIcon,
  GlowStrokeIcon,
  HighlighterIcon,
  LineIcon,
  RectIcon,
  TrashIcon,
} from '../icons/StudioIcons';
import type { DrawToolKind } from '../../types/editor';

interface DrawBlurPanelProps {
  drawTool: DrawToolKind;
  brushSize: number;
  brushOpacity: number;
  brushColor: string;
  pixelBlockSize: number;
  onSelectDrawTool: (tool: DrawToolKind) => void;
  onChangeBrushSize: (val: number) => void;
  onChangeBrushOpacity: (val: number) => void;
  onChangeBrushColor: (color: string) => void;
  onChangePixelBlockSize: (val: number) => void;
  onClearDrawings: () => void;
  onClearPrivacy: () => void;
}

const SWATCHES = [
  '#EAE6DF',
  '#141413',
  '#E04F26',
  '#C8A96A',
  '#A84B31',
  '#6E8F72',
  '#4D6E82',
  '#8B8982',
];

export const DrawBlurPanel: React.FC<DrawBlurPanelProps> = ({
  drawTool,
  brushSize,
  brushOpacity,
  brushColor,
  pixelBlockSize,
  onSelectDrawTool,
  onChangeBrushSize,
  onChangeBrushOpacity,
  onChangeBrushColor,
  onChangePixelBlockSize,
  onClearDrawings,
  onClearPrivacy,
}) => {
  const isPrivacyOrBlur = drawTool === 'blur' || drawTool === 'pixelate' || drawTool === 'privacy-blur';

  return (
    <div className="space-y-5">
      {/* Freehand Brushes & Eraser */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Freehand Brushes
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'brush', label: 'Brush', Icon: DrawIcon },
              { id: 'neon', label: 'Neon Glow', Icon: GlowStrokeIcon },
              { id: 'highlighter', label: 'Marker', Icon: HighlighterIcon },
              { id: 'eraser', label: 'Eraser', Icon: EraserIcon },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectDrawTool(id)}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[2px] border px-3 text-xs font-medium transition-colors ${
                drawTool === id
                  ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#42413C] hover:text-[#EAE6DF]'
              }`}
            >
              <Icon className="h-4 w-4 text-[#C8A96A]" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Draw Shapes (Line, Rectangle, Circle, Arrow) */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Draw Shapes on Canvas
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'line', label: 'Line', Icon: LineIcon },
              { id: 'rect', label: 'Rectangle', Icon: RectIcon },
              { id: 'circle', label: 'Circle', Icon: CircleIcon },
              { id: 'arrow', label: 'Arrow', Icon: ArrowVectorIcon },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectDrawTool(id)}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border px-3 text-xs font-medium transition-colors ${
                drawTool === id
                  ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#42413C] hover:text-[#EAE6DF]'
              }`}
            >
              <Icon className="h-4 w-4 text-[#C8A96A]" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Blur, Pixelate & Privacy Blur */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Blur &amp; Privacy Brushes
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'blur', label: 'Blur' },
              { id: 'pixelate', label: 'Pixelate' },
              { id: 'privacy-blur', label: 'Privacy Blur' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectDrawTool(item.id)}
              className={`min-h-[42px] rounded-[2px] border px-2 text-xs font-medium transition-colors ${
                drawTool === item.id
                  ? 'border-[#E04F26] bg-[#E04F26]/15 text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#42413C] hover:text-[#EAE6DF]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {drawTool === 'pixelate' && (
          <div className="space-y-1 pt-1">
            <div className="flex justify-between text-xs text-[#D8D3CA]">
              <label htmlFor="pixel-block">Mosaic Block Size</label>
              <span className="font-mono-tabular text-[#C8A96A]">{pixelBlockSize}px</span>
            </div>
            <input
              id="pixel-block"
              type="range"
              min={6}
              max={36}
              value={pixelBlockSize}
              onChange={(e) => onChangePixelBlockSize(Number(e.target.value))}
              className="studio-slider"
            />
          </div>
        )}
      </div>

      {/* Brush Settings */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-[#D8D3CA]">
            <label htmlFor="brush-size">Brush / Stroke Size</label>
            <span className="font-mono-tabular text-[#C8A96A]">{brushSize}px</span>
          </div>
          <input
            id="brush-size"
            type="range"
            min={2}
            max={110}
            value={brushSize}
            onChange={(e) => onChangeBrushSize(Number(e.target.value))}
            className="studio-slider"
          />
        </div>

        {!isPrivacyOrBlur && (
          <>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-[#D8D3CA]">
                <label htmlFor="brush-opacity">Opacity</label>
                <span className="font-mono-tabular text-[#C8A96A]">{brushOpacity}%</span>
              </div>
              <input
                id="brush-opacity"
                type="range"
                min={10}
                max={100}
                value={brushOpacity}
                onChange={(e) => onChangeBrushOpacity(Number(e.target.value))}
                className="studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#7A7872]">
                Brush Color
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Select color ${c}`}
                    onClick={() => onChangeBrushColor(c)}
                    className={`h-7 w-7 rounded-[2px] border transition-colors ${
                      brushColor.toUpperCase() === c
                        ? 'border-[#EAE6DF] ring-1 ring-[#EAE6DF]'
                        : 'border-[#2C2C29]'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Custom brush color"
                  value={brushColor}
                  onChange={(e) => onChangeBrushColor(e.target.value)}
                  className="h-7 w-7 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Clear Actions */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onClearDrawings}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#E04F26] hover:text-[#EAE6DF]"
        >
          <TrashIcon className="h-3.5 w-3.5" />
          <span>Clear Draw</span>
        </button>
        <button
          type="button"
          onClick={onClearPrivacy}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#E04F26] hover:text-[#EAE6DF]"
        >
          <TrashIcon className="h-3.5 w-3.5" />
          <span>Clear Blur</span>
        </button>
      </div>
    </div>
  );
};
