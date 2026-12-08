import React, { useEffect } from 'react';
import { AutoToneIcon, CloseIcon, HistogramIcon } from '../icons/StudioIcons';
import type { PhotoHeuristicResult } from '../../engine/geometry';

interface PhotoRatingDrawerProps {
  open: boolean;
  result: PhotoHeuristicResult | null;
  hasImage: boolean;
  onClose: () => void;
  onAnalyzeNow: () => void;
  onApplyAutoEnhance: () => void;
}

export const PhotoRatingDrawer: React.FC<PhotoRatingDrawerProps> = ({
  open,
  result,
  hasImage,
  onClose,
  onAnalyzeNow,
  onApplyAutoEnhance,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="heuristicDrawerTitle"
      className="fixed bottom-4 right-4 z-40 flex w-[360px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-[2px] border border-[#42413C] bg-[#141413] portal-enter"
    >
      <div className="flex items-center justify-between border-b border-[#2C2C29] bg-[#1C1C1A] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <HistogramIcon className="h-4 w-4 text-[#C8A96A]" />
          <div>
            <h2 id="heuristicDrawerTitle" className="font-display text-sm font-bold text-[#EAE6DF]">
              Photo Exposure &amp; Tone Check
            </h2>
            <p className="font-mono-tabular text-[10px] text-[#A6A29A]">
              Local pixel heuristic analyzer (luminance, contrast &amp; saturation)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close tone analyzer"
          className="grid h-9 w-9 place-items-center rounded-[2px] text-[#A6A29A] transition-colors hover:bg-[#242421] hover:text-[#EAE6DF]"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-3.5 p-4 text-xs">
        <p className="rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-3 py-2 text-[11px] leading-relaxed text-[#A6A29A]">
          This lightweight assistant computes mathematical luminance, contrast standard deviation, and HSV saturation directly from your canvas pixels in-browser. It is a transparent heuristic estimate, not a cloud AI critique.
        </p>

        {!hasImage ? (
          <div className="py-4 text-center text-[#A6A29A]">
            Open a photo first to run a local exposure and color balance check.
          </div>
        ) : result ? (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between rounded-[2px] border border-[#42413C] bg-[#1C1C1A] px-3.5 py-2.5">
              <span className="font-mono-tabular text-[11px] font-medium text-[#A6A29A]">
                Heuristic Balance Score
              </span>
              <span className="font-mono-tabular text-lg font-semibold text-[#C8A96A]">
                {result.score} / 10
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#2C2C29] border border-[#2C2C29] bg-[#1C1C1A] text-center">
              <div className="p-2">
                <div className="font-mono-tabular text-[10px] text-[#76736C]">Luminance</div>
                <div className="font-mono-tabular mt-0.5 text-xs font-semibold text-[#EAE6DF]">
                  {result.avgLum}/255
                </div>
              </div>
              <div className="p-2">
                <div className="font-mono-tabular text-[10px] text-[#76736C]">Contrast σ</div>
                <div className="font-mono-tabular mt-0.5 text-xs font-semibold text-[#EAE6DF]">
                  {result.stdContrast}
                </div>
              </div>
              <div className="p-2">
                <div className="font-mono-tabular text-[10px] text-[#76736C]">Saturation</div>
                <div className="font-mono-tabular mt-0.5 text-xs font-semibold text-[#EAE6DF]">
                  {result.avgSat}%
                </div>
              </div>
            </div>

            <ul className="space-y-1 text-[#EAE6DF]">
              {result.notes.map((n, i) => (
                <li key={i} className="leading-relaxed text-[#A6A29A]">
                  · {n}
                </li>
              ))}
            </ul>

            {result.tips.length > 0 && (
              <div className="rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] p-2.5 text-[#EAE6DF]">
                <div className="font-mono-tabular mb-1 text-[11px] font-medium text-[#C8A96A]">
                  Suggested Adjustments
                </div>
                {result.tips.map((tip, i) => (
                  <p key={i} className="text-[11px] leading-relaxed text-[#A6A29A]">
                    {tip}
                  </p>
                ))}
              </div>
            )}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            disabled={!hasImage}
            onClick={onAnalyzeNow}
            className="min-h-[42px] rounded-[2px] border border-[#42413C] bg-[#1C1C1A] px-3 font-semibold text-[#EAE6DF] transition-colors hover:border-[#C8A96A] disabled:opacity-40"
          >
            Analyze Canvas
          </button>
          <button
            type="button"
            disabled={!hasImage}
            onClick={onApplyAutoEnhance}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] bg-[#E04F26] px-3 font-semibold text-[#141413] transition-colors hover:bg-[#C8431E] disabled:opacity-40"
          >
            <AutoToneIcon className="h-3.5 w-3.5" />
            <span>Auto Balance</span>
          </button>
        </div>
      </div>
    </div>
  );
};
