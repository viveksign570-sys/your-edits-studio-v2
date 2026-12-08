import React, { useEffect, useState } from 'react';
import { ChevronLeftIcon, CloseIcon, SearchIcon } from '../icons/StudioIcons';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

const TUTORIALS = [
  {
    id: 'workflow',
    title: '01. Basic Editing Workflow',
    summary: 'Open an image, refine light & color, crop cleanly, add overlays, and export full-res.',
    steps: [
      'Click "Open" in the top bar (or drag and drop any JPG, PNG, or WebP onto the workspace) or load a Studio Sample.',
      'Start in Adjust to balance Exposure, Brightness, Contrast, Temperature, Highlights, Shadows, and RGB Curves.',
      'Use Undo (Ctrl+Z) and Redo (Ctrl+Y) freely, and tap Compare Original (or hold Spacebar) to inspect changes.',
    ],
  },
  {
    id: 'crop-move',
    title: '02. Crop Mode vs Move Mode',
    summary: 'Crop cleanly with 8 resize handles and freely reposition your image afterward.',
    steps: [
      'Open Crop & Grid and click "Crop Mode" (or pick an aspect ratio such as 1:1, 4:5, 16:9, or Custom W:H).',
      'Drag the 8 crop handles or move the selection box, then press "Apply Crop" (or Cancel to discard).',
      'After applying a crop, the workspace automatically switches back to Move Mode so you can drag/pan the cropped photo with mouse or touch, pinch-to-zoom, or tap "Reset Position".',
    ],
  },
  {
    id: 'grids',
    title: '03. Grid Layout System (1x1 to 6x6)',
    summary: 'Overlay alignment grids without modifying your image unless explicitly baked.',
    steps: [
      'In Crop & Grid, toggle Show Grid and choose any layout from 1x1 through 6x6.',
      'Adjust Grid Margin Spacing, Grid Line Color, and Opacity to match your composition.',
      'Grid lines are preview-only by default. Enable "Include grid lines in exported image" only if you want them exported.',
    ],
  },
  {
    id: 'text-emoji',
    title: '04. Text, Emoji Clipboard & Meme Studio',
    summary: 'Add typography layers, paste emojis from your clipboard, and build memes.',
    steps: [
      'Open Text & Meme to choose from 17 Handwriting and Professional fonts, outline, shadow, letter spacing, and alignment.',
      'Use "Paste Emoji from Clipboard" to add copied emojis as editable layers, or use the manual emoji input box if browser clipboard permission is unavailable.',
      'Drag any text, emoji, sticker, or shape directly on the canvas. Use the brass corner handle to resize and the vermilion top handle to rotate.',
    ],
  },
  {
    id: 'bg-retouch',
    title: '05. Local Background Remover & Retouch',
    summary: 'Remove backgrounds privately in your browser and retouch blemishes locally.',
    steps: [
      'Open BG & Retouch and click "Auto Detect BG" (edge flood-fill) or "Pick Color" to tap the background directly on the canvas.',
      'Fine-tune Sensitivity and Edge Feathering, switch preview backdrops (Alpha/Mask/Dark/Light), and refine edges with Erase BG or Restore Subject brushes before clicking Apply Cutout.',
      'Use Spot Heal, Soften, Local Sharpen, Dodge, Burn, and Split-Tone Color Grading for targeted retouching.',
    ],
  },
  {
    id: 'export-save',
    title: '06. Project Saving & Full-Res Export',
    summary: 'Keep sessions safe in IndexedDB and download full-resolution JPG, PNG, or WebP.',
    steps: [
      'Your edits auto-save locally to IndexedDB (with localStorage fallback). Click "Save" anytime to save immediately.',
      'Click "Export" (or Ctrl+S), select JPG, PNG (with Transparent Background support), or WebP, check live dimensions and file size estimate, then download.',
      'All exports composite at your chosen full resolution, including filters, crops, drawings, cutouts, and layers.',
    ],
  },
];

const FAQS = [
  {
    q: 'Are my photos uploaded to external servers?',
    a: 'No. Every editing tool in YOUR EDITS, including adjustments, filters, background removal, retouching, and the pixel heuristic analyzer, processes images 100% locally in your browser.',
  },
  {
    q: 'Why can I move the image freely after cropping?',
    a: 'Crop Mode and Move Mode are strictly separated. Once a crop is applied, Crop Mode closes and Move Mode activates so dragging pans the cropped photo smoothly without starting another crop.',
  },
  {
    q: 'What if Paste Emoji from Clipboard is blocked by my browser?',
    a: 'Browsers sometimes restrict clipboard read access. If permission is denied or unsupported, simply paste or type any emojis into the manual emoji input field right below the button and click Add.',
  },
  {
    q: 'How do I preserve transparency after Background Removal?',
    a: 'Apply your cutout in BG & Retouch, open Export, choose PNG or WebP, and make sure "Preserve transparent background" is checked before downloading.',
  },
];

export const HelpModal: React.FC<HelpModalProps> = ({ open, onClose }) => {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = search.trim().toLowerCase();
  const filteredTutorials = TUTORIALS.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      t.steps.some((s) => s.toLowerCase().includes(q))
  );
  const filteredFaqs = FAQS.filter(
    (f) => !q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
  );
  const activeTutorial = TUTORIALS.find((t) => t.id === selectedId) || null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="helpModalHeading"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#0B0B0A]/85 p-3"
    >
      <div className="my-auto flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2px] border border-[#42413C] bg-[#141413] portal-enter">
        <div className="flex items-center justify-between border-b border-[#2C2C29] bg-[#1C1C1A] px-5 py-4">
          <div className="flex items-center gap-3">
            {activeTutorial && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-[2px] border border-[#42413C] bg-[#141413] px-3 text-xs font-semibold text-[#C8A96A] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
              >
                <ChevronLeftIcon className="h-3.5 w-3.5" />
                <span>All Guides</span>
              </button>
            )}
            <div>
              <h2 id="helpModalHeading" className="font-display text-base font-bold text-[#EAE6DF]">
                {activeTutorial ? activeTutorial.title : 'YOUR EDITS Help & Studio Guide'}
              </h2>
              <p className="font-mono-tabular mt-0.5 text-[11px] text-[#A6A29A]">
                Tool guides, keyboard shortcuts, export &amp; saving instructions, and FAQs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help modal"
            className="grid h-10 w-10 place-items-center rounded-[2px] border border-transparent text-[#A6A29A] transition-colors hover:border-[#42413C] hover:bg-[#242421] hover:text-[#EAE6DF]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="studio-scroll flex-1 space-y-6 overflow-y-auto p-5">
          {!activeTutorial ? (
            <>
              {/* Search */}
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 text-[#C8A96A]">
                  <SearchIcon className="h-4 w-4" />
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search guides (crop, move, emoji, grid, background, export)..."
                  aria-label="Search help guides"
                  className="min-h-[44px] w-full rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] pl-10 pr-3 text-sm text-[#EAE6DF] placeholder:text-[#76736C]"
                />
              </div>

              {/* Tutorials Grid */}
              <div className="space-y-3">
                <h3 className="font-mono-tabular text-xs font-medium text-[#C8A96A]">
                  Tutorials &amp; Workflows
                </h3>
                <div className="grid border-l border-t border-[#2C2C29] sm:grid-cols-2">
                  {filteredTutorials.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedId(t.id)}
                      className="flex flex-col items-start border-b border-r border-[#2C2C29] bg-[#1C1C1A] p-4 text-left transition-colors hover:bg-[#242421]"
                    >
                      <span className="font-display text-sm font-bold text-[#EAE6DF]">{t.title}</span>
                      <span className="mt-1.5 text-xs leading-relaxed text-[#A6A29A]">{t.summary}</span>
                    </button>
                  ))}
                  {filteredTutorials.length === 0 && (
                    <p className="col-span-full border-b border-r border-[#2C2C29] py-5 text-center text-xs text-[#A6A29A]">
                      No guides match &ldquo;{search}&rdquo;.
                    </p>
                  )}
                </div>
              </div>

              {/* Keyboard Shortcuts */}
              <div className="rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] p-4">
                <h3 className="font-mono-tabular mb-3 text-xs font-medium text-[#C8A96A]">
                  Keyboard Shortcuts
                </h3>
                <div className="grid grid-cols-2 gap-2.5 text-xs text-[#A6A29A] sm:grid-cols-3">
                  <div>
                    <kbd className="font-mono-tabular mr-1.5 rounded-[2px] border border-[#42413C] bg-[#141413] px-1.5 py-0.5 text-[#EAE6DF]">
                      Ctrl+Z
                    </kbd>
                    Undo
                  </div>
                  <div>
                    <kbd className="font-mono-tabular mr-1.5 rounded-[2px] border border-[#42413C] bg-[#141413] px-1.5 py-0.5 text-[#EAE6DF]">
                      Ctrl+Y
                    </kbd>
                    Redo
                  </div>
                  <div>
                    <kbd className="font-mono-tabular mr-1.5 rounded-[2px] border border-[#42413C] bg-[#141413] px-1.5 py-0.5 text-[#EAE6DF]">
                      Ctrl+S
                    </kbd>
                    Save
                  </div>
                  <div>
                    <kbd className="font-mono-tabular mr-1.5 rounded-[2px] border border-[#42413C] bg-[#141413] px-1.5 py-0.5 text-[#EAE6DF]">
                      Space
                    </kbd>
                    Hold Compare
                  </div>
                  <div>
                    <kbd className="font-mono-tabular mr-1.5 rounded-[2px] border border-[#42413C] bg-[#141413] px-1.5 py-0.5 text-[#EAE6DF]">
                      Del
                    </kbd>
                    Delete Layer
                  </div>
                  <div>
                    <kbd className="font-mono-tabular mr-1.5 rounded-[2px] border border-[#42413C] bg-[#141413] px-1.5 py-0.5 text-[#EAE6DF]">
                      Esc
                    </kbd>
                    Cancel Crop / Close
                  </div>
                </div>
              </div>

              {/* FAQs */}
              <div className="space-y-2">
                <h3 className="font-mono-tabular text-xs font-medium text-[#C8A96A]">
                  Frequently Asked Questions
                </h3>
                <div className="divide-y divide-[#2C2C29] border border-[#2C2C29] bg-[#1C1C1A]">
                  {filteredFaqs.map((faq) => (
                    <details key={faq.q} className="px-4 py-3 text-xs">
                      <summary className="cursor-pointer font-semibold text-[#EAE6DF]">{faq.q}</summary>
                      <p className="mt-2 leading-relaxed text-[#A6A29A]">{faq.a}</p>
                    </details>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] p-5">
              <p className="text-sm text-[#A6A29A]">{activeTutorial.summary}</p>
              <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-[#EAE6DF]">
                {activeTutorial.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-[#2C2C29] bg-[#1C1C1A] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-[2px] bg-[#E04F26] px-5 text-xs font-semibold text-[#141413] transition-colors hover:bg-[#C8431E]"
          >
            Back to Editor
          </button>
        </div>
      </div>
    </div>
  );
};
