import React, { useState } from 'react';
import {
  ArrowRightIcon,
  CircleIcon,
  DiamondIcon,
  HeartGeoIcon,
  HexagonIcon,
  LineIcon,
  RectIcon,
  StarGeoIcon,
  TriangleIcon,
  UploadIcon,
} from '../icons/StudioIcons';
import type { StudioLayer, VectorShapeKind } from '../../types/editor';

interface StickersShapesPanelProps {
  selectedLayer: StudioLayer | null;
  onAddSticker: (emoji: string) => void;
  onAddShape: (config: {
    kind: VectorShapeKind;
    fillColor: string;
    strokeColor: string;
    strokeWidth: number;
    filled: boolean;
  }) => void;
  onAddCustomImageSticker: (file: File) => void;
  onUpdateSelectedLayer: (patch: Partial<StudioLayer>, commit?: boolean) => void;
}

const STICKER_GROUPS: Array<{ title: string; items: Array<{ emoji: string; label: string }> }> = [
  {
    title: 'Expressions & Vibes',
    items: [
      { emoji: '🔥', label: 'Fire' },
      { emoji: '✨', label: 'Sparkles' },
      { emoji: '❤️', label: 'Red Heart' },
      { emoji: '😍', label: 'Heart Eyes' },
      { emoji: '😎', label: 'Cool Sunglasses' },
      { emoji: '🎉', label: 'Party Popper' },
      { emoji: '💯', label: 'Hundred Points' },
      { emoji: '👑', label: 'Crown' },
    ],
  },
  {
    title: 'Shapes & Badges',
    items: [
      { emoji: '⭐', label: 'Star' },
      { emoji: '⚡', label: 'Lightning Bolt' },
      { emoji: '💫', label: 'Dizzy Star' },
      { emoji: '🎯', label: 'Bullseye Target' },
      { emoji: '🚀', label: 'Rocket' },
      { emoji: '🎨', label: 'Artist Palette' },
      { emoji: '📸', label: 'Camera Flash' },
      { emoji: '🏆', label: 'Trophy' },
    ],
  },
  {
    title: 'Nature & Lifestyle',
    items: [
      { emoji: '🌈', label: 'Rainbow' },
      { emoji: '🦋', label: 'Butterfly' },
      { emoji: '🌸', label: 'Cherry Blossom' },
      { emoji: '☀️', label: 'Sun' },
      { emoji: '🌙', label: 'Crescent Moon' },
      { emoji: '💎', label: 'Gem Stone' },
      { emoji: '🎵', label: 'Musical Note' },
      { emoji: '🍕', label: 'Pizza' },
    ],
  },
];

const VECTOR_SHAPES: Array<{ kind: VectorShapeKind; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { kind: 'rect', label: 'Rectangle', Icon: RectIcon },
  { kind: 'rounded-rect', label: 'Rounded', Icon: RectIcon },
  { kind: 'circle', label: 'Circle', Icon: CircleIcon },
  { kind: 'triangle', label: 'Triangle', Icon: TriangleIcon },
  { kind: 'star', label: 'Star', Icon: StarGeoIcon },
  { kind: 'heart', label: 'Heart', Icon: HeartGeoIcon },
  { kind: 'arrow', label: 'Arrow', Icon: ArrowRightIcon },
  { kind: 'diamond', label: 'Diamond', Icon: DiamondIcon },
  { kind: 'hexagon', label: 'Hexagon', Icon: HexagonIcon },
  { kind: 'line', label: 'Line', Icon: LineIcon },
];

export const StickersShapesPanel: React.FC<StickersShapesPanelProps> = ({
  selectedLayer,
  onAddSticker,
  onAddShape,
  onAddCustomImageSticker,
  onUpdateSelectedLayer,
}) => {
  const [fillColor, setFillColor] = useState('#E04F26');
  const [strokeColor, setStrokeColor] = useState('#C8A96A');
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [filled, setFilled] = useState(true);

  const isShapeSelected = selectedLayer?.type === 'shape';

  return (
    <div className="space-y-5">
      {/* Vector Shapes */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Geometric &amp; Vector Shapes
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {VECTOR_SHAPES.map(({ kind, label, Icon }) => (
            <button
              key={kind}
              type="button"
              onClick={() => onAddShape({ kind, fillColor, strokeColor, strokeWidth, filled })}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
            >
              <Icon className="h-4 w-4 text-[#C8A96A]" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Shape Fill & Stroke Controls */}
        <div className="space-y-2.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-3">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-[#D8D3CA]">
              <input
                type="checkbox"
                checked={isShapeSelected ? selectedLayer.filled !== false : filled}
                onChange={(e) => {
                  setFilled(e.target.checked);
                  if (isShapeSelected) onUpdateSelectedLayer({ filled: e.target.checked }, true);
                }}
                className="h-4 w-4 accent-[#E04F26]"
              />
              <span>Fill</span>
              <input
                type="color"
                aria-label="Shape fill color"
                value={isShapeSelected ? selectedLayer.fillColor || fillColor : fillColor}
                onChange={(e) => {
                  setFillColor(e.target.value);
                  if (isShapeSelected) onUpdateSelectedLayer({ fillColor: e.target.value }, false);
                }}
                className="h-7 w-7 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
              />
            </label>

            <label className="flex items-center gap-2 text-xs text-[#D8D3CA]">
              <span>Stroke</span>
              <input
                type="color"
                aria-label="Shape stroke color"
                value={isShapeSelected ? selectedLayer.strokeColor || strokeColor : strokeColor}
                onChange={(e) => {
                  setStrokeColor(e.target.value);
                  if (isShapeSelected) onUpdateSelectedLayer({ strokeColor: e.target.value }, false);
                }}
                className="h-7 w-7 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
              />
            </label>
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-[11px] text-[#D8D3CA]">
              <label htmlFor="shape-stroke-w">Stroke Width</label>
              <span className="font-mono-tabular text-[#C8A96A]">
                {isShapeSelected ? selectedLayer.strokeWidth ?? strokeWidth : strokeWidth}px
              </span>
            </div>
            <input
              id="shape-stroke-w"
              type="range"
              min={0}
              max={24}
              value={isShapeSelected ? selectedLayer.strokeWidth ?? strokeWidth : strokeWidth}
              onChange={(e) => {
                const v = Number(e.target.value);
                setStrokeWidth(v);
                if (isShapeSelected) onUpdateSelectedLayer({ strokeWidth: v }, false);
              }}
              onPointerUp={() => {
                if (isShapeSelected) onUpdateSelectedLayer({}, true);
              }}
              className="studio-slider"
            />
          </div>
        </div>
      </div>

      {/* Custom Image Sticker Upload */}
      <div className="space-y-2 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Custom Image Sticker
        </div>
        <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-dashed border-[#C8A96A]/60 bg-[#141413] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A] hover:bg-[#242421]">
          <UploadIcon className="h-4 w-4 text-[#C8A96A]" />
          <span>Upload PNG / Logo Sticker</span>
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onAddCustomImageSticker(f);
              e.target.value = '';
            }}
          />
        </label>
        <p className="text-[11px] leading-relaxed text-[#7A7872]">
          Placed as an editable layer: move, resize, rotate, change opacity, or reorder anytime.
        </p>
      </div>

      {/* Emojis & Stickers */}
      <div className="space-y-3">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Emojis &amp; Stickers
        </div>
        {STICKER_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1.5">
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#7A7872]">
              {group.title}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {group.items.map(({ emoji, label }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onAddSticker(emoji)}
                  title={`Add ${label} sticker`}
                  aria-label={`Add ${label} ${emoji} sticker`}
                  className="grid min-h-[48px] place-items-center rounded-[2px] border border-[#2C2C29] bg-[#141413] text-2xl leading-none transition-colors hover:border-[#C8A96A] hover:bg-[#242421]"
                >
                  <span role="img" aria-hidden="true">
                    {emoji}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}

        {(selectedLayer?.type === 'sticker' || selectedLayer?.type === 'emoji') && (
          <div className="space-y-2.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-3">
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#C8A96A]">
              Selected Sticker Transform
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="sticker-size-slider">Size</label>
                <span className="font-mono-tabular text-[#C8A96A]">{Math.round(selectedLayer.size)}px</span>
              </div>
              <input
                id="sticker-size-slider"
                type="range"
                min={24}
                max={360}
                value={Math.round(selectedLayer.size)}
                onChange={(e) => onUpdateSelectedLayer({ size: Number(e.target.value) }, false)}
                onPointerUp={() => onUpdateSelectedLayer({}, true)}
                className="studio-slider"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="sticker-rotate-slider">Rotation</label>
                <span className="font-mono-tabular text-[#C8A96A]">{Math.round(selectedLayer.rotation)}°</span>
              </div>
              <input
                id="sticker-rotate-slider"
                type="range"
                min={-180}
                max={180}
                value={Math.round(selectedLayer.rotation)}
                onChange={(e) => onUpdateSelectedLayer({ rotation: Number(e.target.value) }, false)}
                onPointerUp={() => onUpdateSelectedLayer({}, true)}
                className="studio-slider"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
