import React, { useState } from 'react';
import { ExportIcon, GridIcon, LayersIcon, UploadIcon } from '../icons/StudioIcons';
import type { CollageLayoutId, CollageSlot, CollageState } from '../../types/editor';

interface CollagePanelProps {
  collage: CollageState;
  onChangeCollage: (patch: Partial<CollageState>) => void;
  onSetSlotImage: (slotIndex: number, file: File) => void;
  onUpdateSlotTransform: (slotIndex: number, patch: Partial<CollageSlot>) => void;
  onLoadCurrentPhotoIntoSlot: (slotIndex: number) => void;
  onApplyCollageToCanvas: () => void;
  onExportCollageDirect: () => void;
}

const LAYOUTS: Array<{ id: CollageLayoutId; label: string; count: number }> = [
  { id: '2v', label: '2 Vertical', count: 2 },
  { id: '2h', label: '2 Horizontal', count: 2 },
  { id: '3featured', label: '3 Featured', count: 3 },
  { id: '3cols', label: '3 Columns', count: 3 },
  { id: '4grid', label: '4 Grid (2×2)', count: 4 },
  { id: '6grid', label: '6 Grid (3×2)', count: 6 },
];

export const CollagePanel: React.FC<CollagePanelProps> = ({
  collage,
  onChangeCollage,
  onSetSlotImage,
  onUpdateSlotTransform,
  onLoadCurrentPhotoIntoSlot,
  onApplyCollageToCanvas,
  onExportCollageDirect,
}) => {
  const [selectedSlot, setSelectedSlot] = useState(0);
  const activeLayout = LAYOUTS.find((l) => l.id === collage.layout) || LAYOUTS[0];
  const slotCount = activeLayout.count;
  const activeSlotObj = collage.slots[selectedSlot] || collage.slots[0];

  return (
    <div className="space-y-5">
      {/* Layout Templates */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          <GridIcon className="h-4 w-4 text-[#C8A96A]" />
          <span>Collage Layouts (6 Templates)</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {LAYOUTS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => {
                onChangeCollage({ layout: l.id });
                if (selectedSlot >= l.count) setSelectedSlot(0);
              }}
              className={`min-h-[44px] rounded-[2px] border px-3 text-xs font-medium transition-colors ${
                collage.layout === l.id
                  ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#42413C] hover:text-[#EAE6DF]'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Image Slots with Drag & Drop */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Photo Slots (Click or Drop Image)
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {Array.from({ length: slotCount }).map((_, idx) => {
            const slot = collage.slots[idx];
            const isSelected = selectedSlot === idx;
            return (
              <div
                key={idx}
                onClick={() => setSelectedSlot(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) onSetSlotImage(idx, file);
                }}
                className={`flex cursor-pointer flex-col gap-1.5 rounded-[2px] border p-2 transition-colors ${
                  isSelected
                    ? 'border-[#C8A96A] bg-[#242421]'
                    : 'border-[#2C2C29] bg-[#141413]'
                }`}
              >
                <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#D8D3CA]">
                  <span>Slot 0{idx + 1}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onLoadCurrentPhotoIntoSlot(idx);
                    }}
                    className="text-[10px] text-[#C8A96A] hover:underline"
                    title="Use current canvas image"
                  >
                    Use Current
                  </button>
                </div>

                <label className="relative flex h-16 cursor-pointer items-center justify-center overflow-hidden rounded-[2px] border border-dashed border-[#42413C] bg-[#10100F]">
                  {slot?.src ? (
                    <img
                      src={slot.src}
                      alt={`Collage slot ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#9E9B94]">
                      <UploadIcon className="h-3.5 w-3.5" />
                      <span>Upload</span>
                    </span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSetSlotImage(idx, f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            );
          })}
        </div>

        {/* Individual Image Positioning for Selected Slot */}
        {activeSlotObj && (
          <div className="space-y-2 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-3">
            <div className="font-mono-tabular text-[11px] uppercase tracking-[0.12em] text-[#C8A96A]">
              Positioning: Slot 0{selectedSlot + 1}
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="slot-ox">Pan Horizontal</label>
                <span className="font-mono-tabular text-[#C8A96A]">{Math.round(activeSlotObj.offsetX * 100)}%</span>
              </div>
              <input
                id="slot-ox"
                type="range"
                min={-100}
                max={100}
                value={Math.round(activeSlotObj.offsetX * 100)}
                onChange={(e) => onUpdateSlotTransform(selectedSlot, { offsetX: Number(e.target.value) / 100 })}
                className="studio-slider"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="slot-oy">Pan Vertical</label>
                <span className="font-mono-tabular text-[#C8A96A]">{Math.round(activeSlotObj.offsetY * 100)}%</span>
              </div>
              <input
                id="slot-oy"
                type="range"
                min={-100}
                max={100}
                value={Math.round(activeSlotObj.offsetY * 100)}
                onChange={(e) => onUpdateSlotTransform(selectedSlot, { offsetY: Number(e.target.value) / 100 })}
                className="studio-slider"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="slot-sc">Zoom</label>
                <span className="font-mono-tabular text-[#C8A96A]">{Math.round(activeSlotObj.scale * 100)}%</span>
              </div>
              <input
                id="slot-sc"
                type="range"
                min={100}
                max={240}
                value={Math.round(activeSlotObj.scale * 100)}
                onChange={(e) => onUpdateSlotTransform(selectedSlot, { scale: Number(e.target.value) / 100 })}
                className="studio-slider"
              />
            </div>
          </div>
        )}
      </div>

      {/* Spacing, Radius & Background Color */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="space-y-0.5">
          <div className="flex justify-between text-xs text-[#D8D3CA]">
            <label htmlFor="col-gap">Spacing</label>
            <span className="font-mono-tabular text-[#C8A96A]">{collage.spacing}px</span>
          </div>
          <input
            id="col-gap"
            type="range"
            min={0}
            max={40}
            value={collage.spacing}
            onChange={(e) => onChangeCollage({ spacing: Number(e.target.value) })}
            className="studio-slider"
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex justify-between text-xs text-[#D8D3CA]">
            <label htmlFor="col-rad">Corner Radius</label>
            <span className="font-mono-tabular text-[#C8A96A]">{collage.cornerRadius}px</span>
          </div>
          <input
            id="col-rad"
            type="range"
            min={0}
            max={48}
            value={collage.cornerRadius}
            onChange={(e) => onChangeCollage({ cornerRadius: Number(e.target.value) })}
            className="studio-slider"
          />
        </div>

        <div className="flex items-center justify-between">
          <label htmlFor="col-bg" className="text-xs text-[#D8D3CA]">
            Background Color
          </label>
          <input
            id="col-bg"
            type="color"
            value={collage.backgroundColor}
            onChange={(e) => onChangeCollage({ backgroundColor: e.target.value })}
            className="h-8 w-10 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
          />
        </div>
      </div>

      {/* Build & Export Actions */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={onApplyCollageToCanvas}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] bg-[#E04F26] px-4 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E]"
        >
          <LayersIcon className="h-4 w-4" />
          <span>Open Collage in Editor</span>
        </button>

        <button
          type="button"
          onClick={onExportCollageDirect}
          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-4 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
        >
          <ExportIcon className="h-4 w-4 text-[#C8A96A]" />
          <span>Download Collage PNG</span>
        </button>
      </div>
    </div>
  );
};
