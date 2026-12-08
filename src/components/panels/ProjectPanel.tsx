import React, { useState } from 'react';
import { ProjectIcon, ResetIcon, StorageIcon, TrashIcon, UploadIcon } from '../icons/StudioIcons';
import type { CanvasBgMode } from '../../types/editor';

interface ProjectPanelProps {
  fileName: string;
  saveStatus: string;
  lastSavedAt: number | null;
  hasSavedSession: boolean;
  canvasBg: CanvasBgMode;
  onChangeFileName: (name: string) => void;
  onSaveProject: () => void;
  onRestoreSession: () => void;
  onResetAllEdits: () => void;
  onClearProjectConfirmed: () => void;
  onChangeCanvasBg: (bg: CanvasBgMode) => void;
}

export const ProjectPanel: React.FC<ProjectPanelProps> = ({
  fileName,
  saveStatus,
  lastSavedAt,
  hasSavedSession,
  canvasBg,
  onChangeFileName,
  onSaveProject,
  onRestoreSession,
  onResetAllEdits,
  onClearProjectConfirmed,
  onChangeCanvasBg,
}) => {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  return (
    <div className="space-y-5">
      {/* Project Info & Storage */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          <StorageIcon className="h-4 w-4 text-[#C8A96A]" />
          <span>Local Project Storage</span>
        </div>

        <div className="space-y-1">
          <label htmlFor="proj-name" className="block font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#7A7872]">
            Project Name
          </label>
          <input
            id="proj-name"
            type="text"
            value={fileName}
            onChange={(e) => onChangeFileName(e.target.value)}
            className="min-h-[42px] w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#EAE6DF]"
          />
        </div>

        <div className="rounded-[2px] border border-[#2C2C29] bg-[#141413] p-3 text-xs text-[#D8D3CA]">
          <div className="flex justify-between">
            <span className="text-[#9E9B94]">Autosave Status</span>
            <span className="font-mono-tabular text-[#C8A96A]">{saveStatus}</span>
          </div>
          {lastSavedAt && (
            <div className="mt-1 flex justify-between">
              <span className="text-[#9E9B94]">Last Saved</span>
              <span className="font-mono-tabular text-[#EAE6DF]">
                {new Date(lastSavedAt).toLocaleTimeString()}
              </span>
            </div>
          )}
          <p className="mt-2 text-[11px] leading-relaxed text-[#7A7872]">
            Stored locally in IndexedDB with localStorage fallback. Your photos never leave this browser.
          </p>
        </div>

        <button
          type="button"
          onClick={onSaveProject}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] bg-[#E04F26] px-4 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E]"
        >
          <ProjectIcon className="h-4 w-4" />
          <span>Save Project Now</span>
        </button>

        {hasSavedSession && (
          <button
            type="button"
            onClick={onRestoreSession}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#C8A96A]/60 bg-[#242421] px-4 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
          >
            <UploadIcon className="h-4 w-4 text-[#C8A96A]" />
            <span>Restore Last Saved Session</span>
          </button>
        )}
      </div>

      {/* Canvas Stage Background */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Canvas Stage Backdrop
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'checker', label: 'Transparency Grid' },
              { id: 'dark', label: 'Darkroom Graphite' },
              { id: 'obsidian', label: 'Obsidian Black' },
              { id: 'light', label: 'Warm Alabaster' },
            ] as const
          ).map((bg) => (
            <button
              key={bg.id}
              type="button"
              onClick={() => onChangeCanvasBg(bg.id)}
              className={`min-h-[40px] rounded-[2px] border px-2.5 text-xs font-medium transition-colors ${
                canvasBg === bg.id
                  ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#42413C] hover:text-[#EAE6DF]'
              }`}
            >
              {bg.label}
            </button>
          ))}
        </div>
      </div>

      {/* Destructive Actions with Safe Confirmation */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onResetAllEdits}
          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-4 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
        >
          <ResetIcon className="h-4 w-4 text-[#C8A96A]" />
          <span>Reset All Edits to Original</span>
        </button>

        {!confirmClearOpen ? (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#E04F26]/50 bg-[#E04F26]/10 px-4 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#E04F26]/20"
          >
            <TrashIcon className="h-4 w-4 text-[#E04F26]" />
            <span>Clear Saved Project</span>
          </button>
        ) : (
          <div className="space-y-2 rounded-[2px] border border-[#E04F26]/65 bg-[#141413] p-3">
            <p className="text-xs leading-relaxed text-[#EAE6DF]">
              Permanently clear the current canvas and remove the locally saved session?
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmClearOpen(false);
                  onClearProjectConfirmed();
                }}
                className="min-h-[38px] rounded-[2px] bg-[#E04F26] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E]"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="min-h-[38px] rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-3 text-xs font-medium text-[#D8D3CA]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
