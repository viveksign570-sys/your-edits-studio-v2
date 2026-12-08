import React, { useState } from 'react';
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ClipboardIcon,
  GlyphStampIcon,
  ItalicIcon,
  PlusIcon,
  TrashIcon,
  UnderlineIcon,
} from '../icons/StudioIcons';
import type { StudioLayer } from '../../types/editor';
import { extractEmojis } from '../../engine/geometry';

interface TextMemePanelProps {
  selectedLayer: StudioLayer | null;
  onAddTextLayer: (config: {
    text: string;
    fontFamily: string;
    fontName: string;
    color: string;
    sizePct: number;
    bold: boolean;
    italic: boolean;
    underline: boolean;
    align: 'left' | 'center' | 'right';
    opacity: number;
    letterSpacing: number;
    lineHeight: number;
    shadowBlur: number;
    outlineColor: string;
    outlineWidth: number;
    bgPill: boolean;
    bgColor: string;
    rotation: number;
  }) => void;
  onUpdateSelectedLayer: (patch: Partial<StudioLayer>, commit?: boolean) => void;
  onDeleteSelectedLayer: () => void;
  onAddEmojiLayers: (emojis: string[]) => void;
  onAddWatermark: (text: string, pos: StudioLayer['watermarkPosition'], opacity: number) => void;
  onApplyMeme: (top: string, bottom: string, template: StudioLayer['memeTemplate']) => void;
  onClearMeme: () => void;
  onToast: (msg: string) => void;
}

const HANDWRITING_FONTS = [
  { name: 'Cursive', family: "'Dancing Script', cursive" },
  { name: 'Handwritten', family: "'Caveat', cursive" },
  { name: 'Brush Script', family: "'Pacifico', cursive" },
  { name: 'Calligraphy', family: "'Great Vibes', cursive" },
  { name: 'Signature', family: "'Sacramento', cursive" },
  { name: 'Casual Writing', family: "'Indie Flower', cursive" },
  { name: 'Elegant Script', family: "'Alex Brush', cursive" },
  { name: 'Chalk Writing', family: "'Fredericka the Great', cursive" },
];

const PROFESSIONAL_FONTS = [
  { name: 'Modern Sans', family: 'Sora, sans-serif' },
  { name: 'Bold Impact', family: "'Anton', Impact, sans-serif" },
  { name: 'Minimal', family: "'Montserrat', sans-serif" },
  { name: 'Elegant Serif', family: "'Playfair Display', serif" },
  { name: 'Luxury', family: "'Cinzel', serif" },
  { name: 'Editorial', family: "'Lora', serif" },
  { name: 'Vintage', family: "'Abril Fatface', serif" },
  { name: 'Geometric', family: "'Poppins', sans-serif" },
  { name: 'Futuristic', family: "'Orbitron', sans-serif" },
];

const QUICK_GLYPHS = ['★', '◆', '●', '▲', '✦', '✚', '→', '↗', '©', '®', '№', '§'];

export const TextMemePanel: React.FC<TextMemePanelProps> = ({
  selectedLayer,
  onAddTextLayer,
  onUpdateSelectedLayer,
  onDeleteSelectedLayer,
  onAddEmojiLayers,
  onAddWatermark,
  onApplyMeme,
  onClearMeme,
  onToast,
}) => {
  const isTextSelected = selectedLayer?.type === 'text';

  const [textDraft, setTextDraft] = useState('');
  const [fontTab, setFontTab] = useState<'professional' | 'handwriting'>('professional');
  const [fontFamily, setFontFamily] = useState('Sora, sans-serif');
  const [fontName, setFontName] = useState('Modern Sans');
  const [color, setColor] = useState('#EAE6DF');
  const [sizePct, setSizePct] = useState(58);
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(false);
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('center');
  const [opacity, setOpacity] = useState(100);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [lineHeight, setLineHeight] = useState(120);
  const [shadowBlur, setShadowBlur] = useState(6);
  const [outlineColor, setOutlineColor] = useState('#141413');
  const [outlineWidth, setOutlineWidth] = useState(3);
  const [bgPill, setBgPill] = useState(false);
  const [bgColor, setBgColor] = useState('#141413');
  const [rotation, setRotation] = useState(0);

  // Emoji Clipboard + manual fallback state
  const [manualEmojiInput, setManualEmojiInput] = useState('');
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);

  // Watermark & Meme state
  const [wmText, setWmText] = useState('© YOUR EDITS');
  const [wmPos, setWmPos] = useState<StudioLayer['watermarkPosition']>('bottom-right');
  const [wmOpacity, setWmOpacity] = useState(60);

  const [memeTop, setMemeTop] = useState('');
  const [memeBottom, setMemeBottom] = useState('');
  const [memeTemplate, setMemeTemplate] = useState<StudioLayer['memeTemplate']>('classic');

  const activeText = isTextSelected ? selectedLayer.text || '' : textDraft;
  const activeFont = isTextSelected ? selectedLayer.fontFamily || fontFamily : fontFamily;
  const activeColor = isTextSelected ? selectedLayer.color || color : color;
  const activeBold = isTextSelected ? selectedLayer.bold !== false : bold;
  const activeItalic = isTextSelected ? Boolean(selectedLayer.italic) : italic;
  const activeUnderline = isTextSelected ? Boolean(selectedLayer.underline) : underline;
  const activeAlign = isTextSelected ? selectedLayer.align || 'center' : align;
  const activeOpacity = isTextSelected ? Math.round((selectedLayer.opacity ?? 1) * 100) : opacity;
  const activeLetterSpacing = isTextSelected ? selectedLayer.letterSpacing ?? 0 : letterSpacing;
  const activeLineHeight = isTextSelected ? Math.round((selectedLayer.lineHeight ?? 1.2) * 100) : lineHeight;
  const activeShadow = isTextSelected ? selectedLayer.shadowBlur ?? 6 : shadowBlur;
  const activeOutlineColor = isTextSelected ? selectedLayer.outlineColor || '#141413' : outlineColor;
  const activeOutlineWidth = isTextSelected ? selectedLayer.outlineWidth ?? 3 : outlineWidth;
  const activeBgPill = isTextSelected ? Boolean(selectedLayer.bgPill) : bgPill;
  const activeBgColor = isTextSelected ? selectedLayer.bgColor || '#141413' : bgColor;
  const activeRotation = isTextSelected ? Math.round(selectedLayer.rotation || 0) : rotation;

  const handleAddText = () => {
    const clean = textDraft.trim();
    if (!clean) {
      onToast('Enter text first to add a text layer.');
      return;
    }
    onAddTextLayer({
      text: clean,
      fontFamily,
      fontName,
      color,
      sizePct,
      bold,
      italic,
      underline,
      align,
      opacity: opacity / 100,
      letterSpacing,
      lineHeight: lineHeight / 100,
      shadowBlur,
      outlineColor,
      outlineWidth,
      bgPill,
      bgColor,
      rotation,
    });
    setTextDraft('');
  };

  const handlePasteEmojiFromClipboard = async () => {
    setClipboardNotice(null);
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
      setClipboardNotice('Clipboard read is unavailable in this browser. Paste emojis into the input box below instead.');
      return;
    }
    try {
      const clipText = await navigator.clipboard.readText();
      const emojis = extractEmojis(clipText);
      if (emojis.length === 0) {
        setClipboardNotice('No emojis found in your clipboard. Copy an emoji or paste into the manual box below.');
        return;
      }
      onAddEmojiLayers(emojis);
      onToast(`Pasted ${emojis.length} emoji layer${emojis.length > 1 ? 's' : ''} onto canvas.`);
    } catch {
      setClipboardNotice('Clipboard permission was denied. Paste or type emojis into the manual box below instead.');
    }
  };

  const handleAddManualEmoji = () => {
    const raw = manualEmojiInput.trim();
    if (!raw) {
      onToast('Type or paste at least one emoji first.');
      return;
    }
    const emojis = extractEmojis(raw);
    if (emojis.length > 0) {
      onAddEmojiLayers(emojis);
      setManualEmojiInput('');
      setClipboardNotice(null);
    } else {
      onAddEmojiLayers([raw.slice(0, 4)]);
      setManualEmojiInput('');
      setClipboardNotice(null);
    }
  };

  const fontList = fontTab === 'handwriting' ? HANDWRITING_FONTS : PROFESSIONAL_FONTS;

  return (
    <div className="space-y-5">
      {/* Add / Edit Text */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="flex items-center justify-between">
          <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            {isTextSelected ? 'Edit Selected Text' : 'Add Text Layer'}
          </span>
          {selectedLayer && (
            <button
              type="button"
              onClick={onDeleteSelectedLayer}
              className="inline-flex items-center gap-1 font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#E04F26] transition-colors hover:text-[#EAE6DF]"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>
          )}
        </div>

        <textarea
          rows={2}
          value={isTextSelected ? activeText : textDraft}
          onChange={(e) => {
            if (isTextSelected) {
              onUpdateSelectedLayer({ text: e.target.value, name: e.target.value.trim() || 'Text Layer' }, false);
            } else {
              setTextDraft(e.target.value);
            }
          }}
          placeholder="Type caption, headline, or multiline text..."
          aria-label="Text layer content"
          className="w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 py-2 text-sm text-[#EAE6DF] placeholder:text-[#6E6C66]"
        />

        {/* Live Style Preview */}
        <div className="flex min-h-[54px] items-center justify-center overflow-hidden rounded-[2px] border border-[#2C2C29] bg-[#10100F] px-3 py-2">
          <span
            className="max-w-full truncate text-lg"
            style={{
              fontFamily: activeFont,
              color: activeColor,
              fontWeight: activeBold ? 700 : 400,
              fontStyle: activeItalic ? 'italic' : 'normal',
              textDecoration: activeUnderline ? 'underline' : 'none',
              letterSpacing: `${activeLetterSpacing}px`,
              backgroundColor: activeBgPill ? activeBgColor : 'transparent',
              padding: activeBgPill ? '4px 12px' : undefined,
              borderRadius: activeBgPill ? '2px' : undefined,
            }}
          >
            {(isTextSelected ? activeText : textDraft) || `${fontName} Preview`}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAddText}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[2px] bg-[#E04F26] px-4 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E]"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Add New Text Layer</span>
        </button>
      </div>

      {/* Emoji Clipboard Studio */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          <GlyphStampIcon className="h-4 w-4 text-[#C8A96A]" />
          <span>Emoji Clipboard Studio</span>
        </div>

        <button
          type="button"
          onClick={handlePasteEmojiFromClipboard}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#C8A96A]/60 bg-[#242421] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
        >
          <ClipboardIcon className="h-4 w-4 text-[#C8A96A]" />
          <span>Paste Emoji from Clipboard</span>
        </button>

        {clipboardNotice && (
          <p className="rounded-[2px] border border-[#C8A96A]/45 bg-[#141413] px-2.5 py-2 text-[11px] text-[#C8A96A]">
            {clipboardNotice}
          </p>
        )}

        {/* Manual Emoji Input Fallback */}
        <div className="flex gap-1.5">
          <input
            type="text"
            value={manualEmojiInput}
            onChange={(e) => setManualEmojiInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddManualEmoji();
              }
            }}
            placeholder="Paste or type characters here..."
            aria-label="Manual emoji input fallback"
            className="min-h-[42px] flex-1 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs text-[#EAE6DF] placeholder:text-[#6E6C66]"
          />
          <button
            type="button"
            onClick={handleAddManualEmoji}
            className="min-h-[42px] whitespace-nowrap rounded-[2px] border border-[#2C2C29] bg-[#242421] px-3.5 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
          >
            Add
          </button>
        </div>

        {/* Typographic Glyph Stamps */}
        <div className="grid grid-cols-6 gap-1.5">
          {QUICK_GLYPHS.map((glyph) => (
            <button
              key={glyph}
              type="button"
              onClick={() => onAddEmojiLayers([glyph])}
              aria-label={`Add glyph ${glyph}`}
              className="grid h-10 place-items-center rounded-[2px] border border-[#2C2C29] bg-[#141413] font-mono-tabular text-base text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
            >
              {glyph}
            </button>
          ))}
        </div>
      </div>

      {/* Font Styles */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Writing Styles
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-1">
          <button
            type="button"
            onClick={() => setFontTab('professional')}
            className={`min-h-[36px] rounded-[2px] text-xs font-medium transition-colors ${
              fontTab === 'professional' ? 'bg-[#E04F26] text-[#EAE6DF]' : 'text-[#9E9B94] hover:text-[#EAE6DF]'
            }`}
          >
            Professional
          </button>
          <button
            type="button"
            onClick={() => setFontTab('handwriting')}
            className={`min-h-[36px] rounded-[2px] text-xs font-medium transition-colors ${
              fontTab === 'handwriting' ? 'bg-[#E04F26] text-[#EAE6DF]' : 'text-[#9E9B94] hover:text-[#EAE6DF]'
            }`}
          >
            Handwriting
          </button>
        </div>

        <div className="studio-scroll flex gap-1.5 overflow-x-auto pb-1.5">
          {fontList.map((f) => {
            const active = activeFont === f.family;
            return (
              <button
                key={f.name}
                type="button"
                onClick={() => {
                  setFontFamily(f.family);
                  setFontName(f.name);
                  if (isTextSelected) {
                    onUpdateSelectedLayer({ fontFamily: f.family, fontName: f.name }, true);
                  }
                }}
                className={`flex min-w-[110px] shrink-0 flex-col items-center gap-1 rounded-[2px] border px-3 py-2 transition-colors ${
                  active
                    ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#42413C] hover:text-[#EAE6DF]'
                }`}
              >
                <span className="text-base" style={{ fontFamily: f.family }}>
                  Sample
                </span>
                <span className="font-mono-tabular text-[10px] text-[#7A7872]">{f.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Typography Formatting */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Typography Controls
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div className="flex gap-1 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-1">
            <button
              type="button"
              aria-label="Toggle bold"
              aria-pressed={activeBold}
              onClick={() => {
                const next = !activeBold;
                setBold(next);
                if (isTextSelected) onUpdateSelectedLayer({ bold: next }, true);
              }}
              className={`grid min-h-[36px] flex-1 place-items-center rounded-[2px] transition-colors ${
                activeBold ? 'bg-[#E04F26] text-[#EAE6DF]' : 'text-[#9E9B94] hover:text-[#EAE6DF]'
              }`}
            >
              <BoldIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Toggle italic"
              aria-pressed={activeItalic}
              onClick={() => {
                const next = !activeItalic;
                setItalic(next);
                if (isTextSelected) onUpdateSelectedLayer({ italic: next }, true);
              }}
              className={`grid min-h-[36px] flex-1 place-items-center rounded-[2px] transition-colors ${
                activeItalic ? 'bg-[#E04F26] text-[#EAE6DF]' : 'text-[#9E9B94] hover:text-[#EAE6DF]'
              }`}
            >
              <ItalicIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Toggle underline"
              aria-pressed={activeUnderline}
              onClick={() => {
                const next = !activeUnderline;
                setUnderline(next);
                if (isTextSelected) onUpdateSelectedLayer({ underline: next }, true);
              }}
              className={`grid min-h-[36px] flex-1 place-items-center rounded-[2px] transition-colors ${
                activeUnderline ? 'bg-[#E04F26] text-[#EAE6DF]' : 'text-[#9E9B94] hover:text-[#EAE6DF]'
              }`}
            >
              <UnderlineIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="flex gap-1 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-1">
            {(
              [
                { id: 'left', Icon: AlignLeftIcon },
                { id: 'center', Icon: AlignCenterIcon },
                { id: 'right', Icon: AlignRightIcon },
              ] as const
            ).map(({ id, Icon }) => (
              <button
                key={id}
                type="button"
                aria-label={`Align ${id}`}
                aria-pressed={activeAlign === id}
                onClick={() => {
                  setAlign(id);
                  if (isTextSelected) onUpdateSelectedLayer({ align: id }, true);
                }}
                className={`grid min-h-[36px] flex-1 place-items-center rounded-[2px] transition-colors ${
                  activeAlign === id ? 'bg-[#E04F26] text-[#EAE6DF]' : 'text-[#9E9B94] hover:text-[#EAE6DF]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>

        {/* Colors */}
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs text-[#D8D3CA]">
            <span>Fill</span>
            <input
              type="color"
              value={activeColor}
              onChange={(e) => {
                setColor(e.target.value);
                if (isTextSelected) onUpdateSelectedLayer({ color: e.target.value }, false);
              }}
              className="h-8 w-8 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-[#D8D3CA]">
            <span>Outline</span>
            <input
              type="color"
              value={activeOutlineColor}
              onChange={(e) => {
                setOutlineColor(e.target.value);
                if (isTextSelected) onUpdateSelectedLayer({ outlineColor: e.target.value }, false);
              }}
              className="h-8 w-8 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-[#D8D3CA]">
            <input
              type="checkbox"
              checked={activeBgPill}
              onChange={(e) => {
                setBgPill(e.target.checked);
                if (isTextSelected) onUpdateSelectedLayer({ bgPill: e.target.checked }, true);
              }}
              className="h-4 w-4 accent-[#E04F26]"
            />
            <span>BG</span>
            <input
              type="color"
              aria-label="Text background color"
              value={activeBgColor}
              onChange={(e) => {
                setBgColor(e.target.value);
                if (isTextSelected) onUpdateSelectedLayer({ bgColor: e.target.value }, false);
              }}
              className="h-7 w-7 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
            />
          </label>
        </div>

        {/* Sliders: Size, Rotation, Opacity, Outline, Shadow, Spacing */}
        <div className="space-y-2">
          <div className="space-y-0.5">
            <div className="flex justify-between text-xs text-[#D8D3CA]">
              <label htmlFor="txt-size">Size</label>
              <span className="font-mono-tabular text-[#C8A96A]">{sizePct}</span>
            </div>
            <input
              id="txt-size"
              type="range"
              min={18}
              max={180}
              value={sizePct}
              onChange={(e) => {
                const v = Number(e.target.value);
                setSizePct(v);
                if (selectedLayer && (selectedLayer.type === 'text' || selectedLayer.type === 'emoji' || selectedLayer.type === 'sticker')) {
                  onUpdateSelectedLayer({ size: v * 1.4 }, false);
                }
              }}
              onPointerUp={() => {
                if (selectedLayer) onUpdateSelectedLayer({}, true);
              }}
              className="studio-slider"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-xs text-[#D8D3CA]">
              <label htmlFor="txt-rot">Rotation</label>
              <span className="font-mono-tabular text-[#C8A96A]">{activeRotation}°</span>
            </div>
            <input
              id="txt-rot"
              type="range"
              min={-180}
              max={180}
              value={activeRotation}
              onChange={(e) => {
                const v = Number(e.target.value);
                setRotation(v);
                if (selectedLayer) onUpdateSelectedLayer({ rotation: v }, false);
              }}
              onPointerUp={() => {
                if (selectedLayer) onUpdateSelectedLayer({}, true);
              }}
              className="studio-slider"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-xs text-[#D8D3CA]">
              <label htmlFor="txt-op">Opacity</label>
              <span className="font-mono-tabular text-[#C8A96A]">{activeOpacity}%</span>
            </div>
            <input
              id="txt-op"
              type="range"
              min={10}
              max={100}
              value={activeOpacity}
              onChange={(e) => {
                const v = Number(e.target.value);
                setOpacity(v);
                if (selectedLayer) onUpdateSelectedLayer({ opacity: v / 100 }, false);
              }}
              onPointerUp={() => {
                if (selectedLayer) onUpdateSelectedLayer({}, true);
              }}
              className="studio-slider"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="txt-out">Outline</label>
                <span className="font-mono-tabular text-[#C8A96A]">{activeOutlineWidth}px</span>
              </div>
              <input
                id="txt-out"
                type="range"
                min={0}
                max={14}
                value={activeOutlineWidth}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setOutlineWidth(v);
                  if (isTextSelected) onUpdateSelectedLayer({ outlineWidth: v }, false);
                }}
                className="studio-slider"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="txt-sh">Shadow</label>
                <span className="font-mono-tabular text-[#C8A96A]">{activeShadow}px</span>
              </div>
              <input
                id="txt-sh"
                type="range"
                min={0}
                max={36}
                value={activeShadow}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setShadowBlur(v);
                  if (isTextSelected) onUpdateSelectedLayer({ shadowBlur: v }, false);
                }}
                className="studio-slider"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="txt-ls">Letter Gap</label>
                <span className="font-mono-tabular text-[#C8A96A]">{activeLetterSpacing}px</span>
              </div>
              <input
                id="txt-ls"
                type="range"
                min={-4}
                max={24}
                value={activeLetterSpacing}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setLetterSpacing(v);
                  if (isTextSelected) onUpdateSelectedLayer({ letterSpacing: v }, false);
                }}
                className="studio-slider"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="txt-lh">Line Height</label>
                <span className="font-mono-tabular text-[#C8A96A]">{(activeLineHeight / 100).toFixed(2)}</span>
              </div>
              <input
                id="txt-lh"
                type="range"
                min={80}
                max={200}
                value={activeLineHeight}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setLineHeight(v);
                  if (isTextSelected) onUpdateSelectedLayer({ lineHeight: v / 100 }, false);
                }}
                className="studio-slider"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Meme Studio */}
      <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Meme Templates
        </div>
        <select
          aria-label="Meme template"
          value={memeTemplate}
          onChange={(e) => setMemeTemplate(e.target.value as StudioLayer['memeTemplate'])}
          className="min-h-[40px] w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs text-[#EAE6DF]"
        >
          <option value="classic">Classic Top &amp; Bottom Impact</option>
          <option value="modern-bar">Modern Caption Bar</option>
          <option value="demotivational">Framed Poster Caption</option>
        </select>
        <input
          type="text"
          value={memeTop}
          onChange={(e) => setMemeTop(e.target.value)}
          placeholder="Top caption..."
          className="min-h-[40px] w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs text-[#EAE6DF] placeholder:text-[#6E6C66]"
        />
        <input
          type="text"
          value={memeBottom}
          onChange={(e) => setMemeBottom(e.target.value)}
          placeholder="Bottom caption..."
          className="min-h-[40px] w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs text-[#EAE6DF] placeholder:text-[#6E6C66]"
        />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onApplyMeme(memeTop, memeBottom, memeTemplate)}
            className="min-h-[40px] rounded-[2px] bg-[#E04F26] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E]"
          >
            Apply Meme
          </button>
          <button
            type="button"
            onClick={() => {
              setMemeTop('');
              setMemeBottom('');
              onClearMeme();
            }}
            className="min-h-[40px] rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#42413C]"
          >
            Clear Meme
          </button>
        </div>
      </div>

      {/* Watermark */}
      <div className="space-y-2.5">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Watermark
        </div>
        <input
          type="text"
          value={wmText}
          onChange={(e) => setWmText(e.target.value)}
          placeholder="© YOUR EDITS"
          className="min-h-[40px] w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs text-[#EAE6DF]"
        />
        <div className="space-y-0.5">
          <div className="flex justify-between text-[11px] text-[#D8D3CA]">
            <label htmlFor="wm-op">Opacity</label>
            <span className="font-mono-tabular text-[#C8A96A]">{wmOpacity}%</span>
          </div>
          <input
            id="wm-op"
            type="range"
            min={10}
            max={100}
            value={wmOpacity}
            onChange={(e) => setWmOpacity(Number(e.target.value))}
            className="studio-slider"
          />
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'top-left', label: 'Top L' },
              { id: 'top-right', label: 'Top R' },
              { id: 'center', label: 'Center' },
              { id: 'bottom-left', label: 'Btm L' },
              { id: 'bottom-right', label: 'Btm R' },
              { id: 'tile', label: 'Tile' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setWmPos(p.id)}
              className={`min-h-[36px] rounded-[2px] border text-[11px] font-medium transition-colors ${
                wmPos === p.id
                  ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:text-[#EAE6DF]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onAddWatermark(wmText, wmPos, wmOpacity / 100)}
          className="min-h-[42px] w-full rounded-[2px] border border-[#C8A96A]/60 bg-[#242421] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
        >
          Add Watermark Layer
        </button>
      </div>
    </div>
  );
};
