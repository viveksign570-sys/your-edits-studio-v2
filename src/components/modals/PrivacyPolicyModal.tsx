import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon, LockIcon } from '../icons/StudioIcons';

interface PrivacyPolicyModalProps {
  open: boolean;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ open, onClose }) => {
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
      aria-labelledby="privacyPolicyTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-[2px] border border-[#2C2C29] bg-[#141413] text-[#EAE6DF]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#2C2C29] px-6 py-5">
          <div>
            <p className="font-mono-tabular flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#C8A96A]">
              <LockIcon className="h-3.5 w-3.5 text-[#E04F26]" />
              <span>YOUR EDITS · PRIVACY POLICY</span>
            </p>
            <h2
              id="privacyPolicyTitle"
              className="font-display mt-1.5 text-2xl font-bold tracking-[-0.02em] text-[#EAE6DF]"
            >
              Local-First Privacy Guarantee
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy policy"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] text-[#A6A29A] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 py-5">
          <div className="rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] p-4">
            <h3 className="font-display text-sm font-bold text-[#EAE6DF]">
              100% Local &amp; Private
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#A6A29A]">
              All photos, videos, audio tracks, and edits are processed strictly inside your browser on your device. Nothing is ever uploaded to any external server.
            </p>
          </div>

          <div className="rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] p-4">
            <h3 className="font-display text-sm font-bold text-[#EAE6DF]">
              Zero Tracking
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#A6A29A]">
              No personal files or media are stored or shared. Saved projects remain exclusively in your browser&apos;s local storage (IndexedDB) under your control and can be cleared at any time.
            </p>
          </div>

          <p className="font-mono-tabular text-[11px] text-[#76736C]">
            Questions? Contact viveksign570@gmail.com
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#2C2C29] bg-[#1C1C1A] px-6 py-3">
          <span className="font-mono-tabular text-[11px] text-[#C8A96A]">
            Zero Server Uploads · On-Device Processing
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] rounded-[2px] bg-[#E04F26] px-4 text-xs font-semibold text-[#141413] transition-colors hover:bg-[#C8431E]"
          >
            Got It
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
