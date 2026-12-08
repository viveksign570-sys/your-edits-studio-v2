import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRightIcon,
  CloseIcon,
  ImageFrameIcon,
  VideoIcon,
} from '../icons/StudioIcons';

interface EditorChoiceModalProps {
  open: boolean;
  onClose: () => void;
  onSelectPhoto: () => void;
  onSelectVideo: () => void;
}

export const EditorChoiceModal: React.FC<EditorChoiceModalProps> = ({
  open,
  onClose,
  onSelectPhoto,
  onSelectVideo,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0A]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editorChoiceTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-[2px] border border-[#2C2C29] bg-[#141413] text-[#EAE6DF]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#2C2C29] px-6 py-5">
          <div>
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#C8A96A]">
              YOUR EDITS · SELECT WORKSPACE
            </p>
            <h2
              id="editorChoiceTitle"
              className="font-display mt-1.5 text-2xl font-bold tracking-[-0.02em] text-[#EAE6DF]"
            >
              Choose Your Studio Mode
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close studio mode selector"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] text-[#A6A29A] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Two Clear Options */}
        <div className="grid grid-cols-1 divide-y divide-[#2C2C29] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          {/* Option 01: Photo Edit */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectPhoto();
            }}
            className="group flex min-h-[210px] flex-col justify-between bg-[#141413] p-6 text-left transition-colors hover:bg-[#1C1C1A] focus-visible:outline-2 focus-visible:outline-[#E04F26]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] text-[#E04F26] transition-colors group-hover:border-[#E04F26] group-hover:bg-[#E04F26] group-hover:text-[#141413]">
                  <ImageFrameIcon className="h-5 w-5" />
                </span>
                <span className="font-mono-tabular text-xs text-[#76736C]">01</span>
              </div>
              <h3 className="font-display mt-5 text-xl font-bold tracking-[-0.01em] text-[#EAE6DF]">
                Photo Edit
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#A6A29A]">
                Non-destructive color grading, RGB curves, filters, layers, background removal, collage, and full-res export.
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#2C2C29] pt-4">
              <span className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.08em] text-[#E04F26]">
                Open Photo Studio
              </span>
              <ArrowRightIcon className="h-4 w-4 text-[#E04F26]" />
            </div>
          </button>

          {/* Option 02: Video Edit */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectVideo();
            }}
            className="group flex min-h-[210px] flex-col justify-between bg-[#141413] p-6 text-left transition-colors hover:bg-[#1C1C1A] focus-visible:outline-2 focus-visible:outline-[#E04F26]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] text-[#C8A96A] transition-colors group-hover:border-[#E04F26] group-hover:bg-[#E04F26] group-hover:text-[#141413]">
                  <VideoIcon className="h-5 w-5" />
                </span>
                <span className="font-mono-tabular text-xs text-[#76736C]">02</span>
              </div>
              <h3 className="font-display mt-5 text-xl font-bold tracking-[-0.01em] text-[#EAE6DF]">
                Video Edit
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#A6A29A]">
                Timeline trim, playback speed, live color grading, film looks, title overlays, aspect framing, and WebM export.
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#2C2C29] pt-4">
              <span className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.08em] text-[#C8A96A] transition-colors group-hover:text-[#E04F26]">
                Open Video Studio
              </span>
              <ArrowRightIcon className="h-4 w-4 text-[#C8A96A] transition-colors group-hover:text-[#E04F26]" />
            </div>
          </button>
        </div>

        {/* Footer Strip */}
        <div className="flex items-center justify-between border-t border-[#2C2C29] bg-[#1C1C1A] px-6 py-3">
          <span className="font-mono-tabular text-[11px] text-[#76736C]">
            100% local in-browser processing
          </span>
          <button
            type="button"
            onClick={onClose}
            className="font-mono-tabular min-h-[36px] rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs text-[#A6A29A] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
