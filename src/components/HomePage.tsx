import React, { useEffect, useRef, useState } from 'react';
import {
  AdjustIcon,
  ArrowRightIcon,
  AutoToneIcon,
  CheckIcon,
  CloseIcon,
  CollageIcon,
  CompareArrowsIcon,
  CopyIcon,
  CropIcon,
  DrawIcon,
  EraserIcon,
  ExportIcon,
  FiltersIcon,
  LayersIcon,
  MailIcon,
  MaskIcon,
  MenuIcon,
  ResetIcon,
  ScissorsIcon,
  TextIcon,
  VideoIcon,
  VolumeIcon,
} from './icons/StudioIcons';
import { EditorChoiceModal } from './modals/EditorChoiceModal';
import { PrivacyPolicyModal } from './modals/PrivacyPolicyModal';
import heroPlateImg from '../assets/images/hero_architectural_studio_1796747320216.jpg';
import comparePlateImg from '../assets/images/compare_alpine_monograph_1796747323617.jpg';

const HERO_PLATE_SRC = heroPlateImg;
const COMPARE_PLATE_SRC = comparePlateImg;

interface HomePageProps {
  onOpenEditor: (initialTab?: string) => void;
  onOpenVideoEditor: () => void;
}

const FEATURES = [
  {
    index: '01',
    icon: AdjustIcon,
    title: 'Advanced Photo Editing',
    desc: 'Fine-tune exposure, brightness, contrast, saturation, temperature, tint, highlights, shadows, sharpness, grain, vignette, blur, RGB histogram, and interactive tone curves.',
    tab: 'adjust',
  },
  {
    index: '02',
    icon: FiltersIcon,
    title: 'Professional Filters',
    desc: 'Apply 14 calibrated look presets with real-time intensity control, duotone gradient overlays, blend modes, kaleidoscope symmetry, and gallery frames.',
    tab: 'filters',
  },
  {
    index: '03',
    icon: EraserIcon,
    title: 'Background Removal',
    desc: 'Isolate subjects locally inside your browser using edge flood-fill or picked-color keying, soft feathering, refine brush, and live transparent preview.',
    tab: 'bg',
  },
  {
    index: '04',
    icon: TextIcon,
    title: 'Text and Stickers',
    desc: 'Choose from 17 handwriting and editorial fonts, paste emojis from your clipboard, stamp watermarks, create memes, and place resizable vector shapes or custom stickers.',
    tab: 'text',
  },
  {
    index: '05',
    icon: CollageIcon,
    title: 'Collage Maker',
    desc: 'Arrange 2 to 6 photos across flexible split and grid templates with per-slot pan and zoom, adjustable spacing, rounded corners, and custom background color.',
    tab: 'collage',
  },
  {
    index: '06',
    icon: ExportIcon,
    title: 'Advanced Export',
    desc: 'Export full-resolution JPG, PNG (with transparency), or WebP files with custom dimensions, aspect-ratio lock, quality slider, and live file size estimation.',
    tab: 'adjust',
  },
  {
    index: '07',
    icon: VideoIcon,
    title: 'Multi-Track Timeline',
    desc: 'Music, Subtitles, Stickers & Cover Track with dedicated Main Video timeline and visual audio waveform.',
    tab: 'video',
  },
  {
    index: '08',
    icon: FiltersIcon,
    title: 'Filter & 35+ Visual FX',
    desc: 'Real-time color filters, calibrated film looks, and 35+ visual FX with instant playback preview.',
    tab: 'video',
  },
  {
    index: '09',
    icon: ScissorsIcon,
    title: 'Trim & Split',
    desc: 'Frame-accurate timeline Trim and instant clip Split for clean cuts and pacing.',
    tab: 'video',
  },
  {
    index: '10',
    icon: AutoToneIcon,
    title: 'AI Edit & Cutout',
    desc: 'One-tap AI Edit color and lighting enhancement paired with smart subject Cutout.',
    tab: 'video',
  },
  {
    index: '11',
    icon: CropIcon,
    title: 'Quality, Crop/Size & BG/Border',
    desc: 'Export Quality control, aspect-ratio Crop/Size (Original, 9:16, 16:9, 1:1, 4:5), and custom BG/Border styling.',
    tab: 'video',
  },
  {
    index: '12',
    icon: VolumeIcon,
    title: 'Audio/FX & Captions/TTS',
    desc: 'Audio/FX mixer, playback speed control, Auto Captions, and Text-to-Speech (TTS) voiceover.',
    tab: 'video',
  },
  {
    index: '13',
    icon: MaskIcon,
    title: 'AI Avatars, Mosaic/Zoom & Mask',
    desc: 'AI Avatars overlay, Mosaic/Zoom focus effects, and geometric Masking tools.',
    tab: 'video',
  },
  {
    index: '14',
    icon: ResetIcon,
    title: 'Story, Reverse & Freeze',
    desc: 'Story format presets, Reverse video playback, and instant Freeze frame holds.',
    tab: 'video',
  },
  {
    index: '15',
    icon: LayersIcon,
    title: 'Save Frame, Overlay, Text, Draw & Export',
    desc: 'High-res Save Frame snapshots, custom Overlays, styled Text, freehand Draw, and direct WebM/MP4 Export.',
    tab: 'video',
  },
];

const TOOL_CATEGORIES = [
  {
    code: '01',
    icon: AdjustIcon,
    name: 'Adjustments & Curves',
    desc: '12 non-destructive sliders, live RGB histogram, and 4-channel tone curves.',
    tab: 'adjust',
  },
  {
    code: '02',
    icon: FiltersIcon,
    name: 'Filters & Creative FX',
    desc: '14 filter presets, intensity slider, gradient overlays, symmetry, and frames.',
    tab: 'filters',
  },
  {
    code: '03',
    icon: CropIcon,
    name: 'Crop & 1x1 to 6x6 Grids',
    desc: 'Dedicated Crop Mode and Move Mode, custom aspect ratios, rotate, flip, and alignment grids.',
    tab: 'crop',
  },
  {
    code: '04',
    icon: DrawIcon,
    name: 'Draw & Privacy Blur',
    desc: 'Standard, neon, marker, eraser, shapes, blur brush, and mosaic pixelate.',
    tab: 'draw',
  },
  {
    code: '05',
    icon: TextIcon,
    name: 'Text, Emoji & Meme Studio',
    desc: 'Full typography controls, clipboard emoji pasting, meme templates, and watermarks.',
    tab: 'text',
  },
  {
    code: '06',
    icon: MaskIcon,
    name: 'Background & Retouch',
    desc: 'Local background remover, spot healing, soften, sharpen, dodge/burn, and split toning.',
    tab: 'bg',
  },
  {
    code: '07',
    icon: LayersIcon,
    name: 'Layers & Smart Guides',
    desc: 'Reorder, group, lock, rename, blend modes, layer masking, and magnetic snap guides.',
    tab: 'layers',
  },
  {
    code: '08',
    icon: CollageIcon,
    name: 'Collage & Full-Res Export',
    desc: 'Multi-photo collage builder, IndexedDB project autosave, and full-res JPG/PNG/WebP export.',
    tab: 'collage',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onOpenEditor, onOpenVideoEditor }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [choiceModalOpen, setChoiceModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [comparePercent, setComparePercent] = useState(50);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [isDraggingCompare, setIsDraggingCompare] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [compareImgFailed, setCompareImgFailed] = useState(false);

  const compareContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const updateCompareFromClientX = (clientX: number) => {
    const el = compareContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setComparePercent(Math.round(pct));
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText('viveksign570@gmail.com');
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#141413] text-[#EAE6DF] portal-enter">
      {/* Top Bar: Strict 3-Zone Architectural Contract, Solid Matte Darkroom Surface */}
      <header className="sticky top-0 z-50 border-b border-[#2C2C29] bg-[#141413]">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-8 px-4 sm:px-8"
        >
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#home"
            className="font-display inline-flex min-h-[48px] shrink-0 items-center whitespace-nowrap text-lg font-extrabold tracking-[-0.02em] text-[#EAE6DF]"
          >
            YOUR EDITS
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <div className="hidden items-center gap-7 md:flex">
            {[
              { href: '#home', label: 'Home' },
              { href: '#features', label: 'Features' },
              { href: '#tools', label: 'Tools' },
              { href: '#about', label: 'About' },
              { href: '#contact', label: 'Contact' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap border-b border-transparent py-1 text-sm font-medium text-[#A6A29A] transition-colors hover:border-[#E04F26] hover:text-[#EAE6DF]"
              >
                {item.label}
              </a>
            ))}
          </div>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenEditor()}
              className="hidden min-h-[44px] items-center gap-2 whitespace-nowrap rounded-[2px] bg-[#E04F26] px-5 py-2.5 text-sm font-semibold text-[#141413] transition-colors hover:bg-[#C8431E] sm:inline-flex"
            >
              <span>Open Editor</span>
              <ArrowRightIcon className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobileNavDrawer"
              className="inline-flex h-12 w-12 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] text-[#EAE6DF] transition-colors hover:border-[#C8A96A] md:hidden"
            >
              {mobileMenuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {/* Mobile Navigation Drawer (>=48px touch targets) */}
        {mobileMenuOpen && (
          <div
            id="mobileNavDrawer"
            className="border-t border-[#2C2C29] bg-[#141413] px-4 pb-6 pt-3 md:hidden"
          >
            <div className="flex flex-col divide-y divide-[#2C2C29]">
              {[
                { href: '#home', label: 'Home' },
                { href: '#features', label: 'Features' },
                { href: '#tools', label: 'Tools' },
                { href: '#about', label: 'About' },
                { href: '#contact', label: 'Contact' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[48px] items-center justify-between px-1 text-base font-medium text-[#EAE6DF] transition-colors hover:text-[#E04F26]"
                >
                  <span>{link.label}</span>
                </a>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenEditor();
              }}
              className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[2px] bg-[#E04F26] px-5 text-base font-semibold text-[#141413] transition-colors hover:bg-[#C8431E]"
            >
              <span>Open Editor</span>
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </header>

      <main>
        {/* ================= HERO: SWISS ASYMMETRIC DARKROOM PLATE ================= */}
        <section id="home" className="darkroom-grain border-b border-[#2C2C29] bg-[#141413]">
          <div className="relative mx-auto max-w-[1320px] px-4 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-stretch">
              {/* Left Asymmetric Editorial Column */}
              <div className="flex flex-col justify-between py-12 sm:py-16 lg:col-span-5 lg:py-20 lg:pr-10">
                <div>
                  <p className="font-mono-tabular mb-6 text-[11px] tracking-[0.02em] text-[#C8A96A]">
                    Browser-native photo &amp; video studio · Local processing · Full-resolution export
                  </p>
                  <h1
                    className="font-display mb-6 text-5xl font-extrabold leading-[0.98] tracking-[-0.03em] text-[#EAE6DF] sm:text-6xl lg:text-[66px]"
                    style={{ textWrap: 'balance' }}
                  >
                    Create. Edit. Inspire.
                  </h1>
                  <p className="mb-10 max-w-md text-base leading-relaxed text-[#A6A29A] sm:text-lg">
                    Transform your photos and videos with powerful creative tools. Your imagination, your editing studio.
                  </p>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={() => setChoiceModalOpen(true)}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2.5 whitespace-nowrap rounded-[2px] bg-[#E04F26] px-7 py-3 text-sm font-semibold text-[#141413] transition-colors hover:bg-[#C8431E]"
                    >
                      <span>Start Editing</span>
                      <ArrowRightIcon className="h-4 w-4" />
                    </button>
                    <a
                      href="#features"
                      className="inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-[2px] border border-[#42413C] bg-[#1C1C1A] px-6 py-3 text-sm font-semibold text-[#EAE6DF] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
                    >
                      Explore Features
                    </a>
                  </div>
                </div>

                {/* Swiss Reference Coordinate Note */}
                <div className="mt-12 border-t border-[#2C2C29] pt-5">
                  <div className="font-mono-tabular flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#76736C]">
                    <span>Darkroom Workspace</span>
                    <span aria-hidden="true">/</span>
                    <span>Non-Destructive Canvas</span>
                    <span aria-hidden="true">/</span>
                    <span>Direct Launch</span>
                  </div>
                </div>
              </div>

              {/* Right Asymmetric Architectural Photography Plate */}
              <div className="flex flex-col justify-between border-t border-[#2C2C29] py-10 lg:col-span-7 lg:border-l lg:border-t-0 lg:py-16 lg:pl-10">
                <div className="flex flex-1 flex-col justify-between border border-[#2C2C29] bg-[#1C1C1A]">
                  {/* Plate Header Strip */}
                  <div className="flex items-center justify-between gap-4 border-b border-[#2C2C29] px-4 py-2.5">
                    <div className="font-mono-tabular flex min-w-0 items-center gap-2 text-xs text-[#A6A29A]">
                      <span className="truncate text-[#EAE6DF]">YOUR EDITS Studio</span>
                      <span aria-hidden="true" className="hidden sm:inline">/</span>
                      <span className="hidden truncate sm:inline">Swiss-Pavilion-Plate.jpg</span>
                    </div>
                    <span className="font-mono-tabular shrink-0 text-xs text-[#C8A96A]">1600 × 1000 px</span>
                  </div>

                  {/* Full-Bleed Architectural Photograph */}
                  <div className="relative flex-1 overflow-hidden bg-[#10100F]">
                    {!heroImgFailed ? (
                      <img
                        src={HERO_PLATE_SRC}
                        alt="High-contrast architectural concrete pavilion photograph prepared for darkroom editing"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="block aspect-[16/10] h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-[16/10] w-full items-center justify-center bg-[#1C1C1A] p-8 text-center">
                        <span className="font-mono-tabular text-xs text-[#A6A29A]">
                          YOUR EDITS Studio Canvas
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Plate Direct Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2C2C29] bg-[#141413] px-4 py-3">
                    <div className="font-mono-tabular flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A6A29A]">
                      <span>Exposure +12</span>
                      <span aria-hidden="true">·</span>
                      <span>Contrast 118%</span>
                      <span aria-hidden="true">·</span>
                      <span>Temp +16</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenEditor('adjust')}
                      className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-[2px] border border-[#42413C] bg-[#1C1C1A] px-4 text-xs font-semibold text-[#EAE6DF] transition-colors hover:border-[#E04F26] hover:bg-[#E04F26] hover:text-[#141413]"
                    >
                      <span>Launch Studio</span>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Exposed 1px Architectural Proof Strip */}
            <div className="grid grid-cols-1 divide-y divide-[#2C2C29] border-t border-[#2C2C29] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="py-5 sm:pr-6">
                <div className="font-mono-tabular text-xs text-[#A6A29A]">100% Local Browser Processing</div>
              </div>
              <div className="py-5 sm:px-6">
                <div className="font-mono-tabular text-xs text-[#A6A29A]">IndexedDB Autosave</div>
              </div>
              <div className="py-5 sm:pl-6">
                <div className="font-mono-tabular text-xs text-[#A6A29A]">JPG, PNG &amp; WebP Export</div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 01: REAL-TIME COMPARISON (WARM ALABASTER BAND) ================= */}
        <section
          aria-labelledby="compareHeading"
          className="border-b border-[#C9C3B8] bg-[#EAE6DF] py-16 text-[#141413] sm:py-24"
        >
          <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
            <div className="mb-10 grid grid-cols-1 gap-6 border-b border-[#C9C3B8] pb-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-3">
                <span className="font-mono-tabular block text-3xl font-semibold text-[#E04F26]">01</span>
                <span className="font-mono-tabular mt-1 block text-xs text-[#4E4C47]">
                  Optical Split Inspection
                </span>
              </div>
              <div className="lg:col-span-6">
                <h2
                  id="compareHeading"
                  className="font-display text-3xl font-bold tracking-[-0.02em] text-[#141413] sm:text-4xl"
                >
                  See the difference in real time
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4E4C47] sm:text-base">
                  Drag the comparison handle left or right to inspect a raw landscape against color grading, warmth, and contrast adjustments.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 lg:col-span-3 lg:flex-col lg:items-end">
                <div className="font-mono-tabular text-xs font-medium text-[#141413]">
                  Split position: {comparePercent}%
                </div>
                <div className="inline-flex border border-[#C9C3B8] bg-[#DFD9CE]" role="group" aria-label="Comparison split presets">
                  {[
                    { label: 'Raw', val: 100 },
                    { label: '50/50', val: 50 },
                    { label: 'Graded', val: 0 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setComparePercent(preset.val)}
                      className={`font-mono-tabular min-h-[36px] px-3 text-xs font-medium transition-colors ${
                        comparePercent === preset.val
                          ? 'bg-[#141413] text-[#EAE6DF]'
                          : 'text-[#4E4C47] hover:bg-[#EAE6DF] hover:text-[#141413]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Before / After Optical Stage */}
            <div
              ref={compareContainerRef}
              onPointerDown={(e) => {
                setIsDraggingCompare(true);
                (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                updateCompareFromClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (!isDraggingCompare) return;
                updateCompareFromClientX(e.clientX);
              }}
              onPointerUp={() => setIsDraggingCompare(false)}
              onPointerCancel={() => setIsDraggingCompare(false)}
              className="relative aspect-[16/9] max-h-[560px] w-full select-none overflow-hidden border border-[#141413] bg-[#141413] touch-pan-y"
            >
              {!compareImgFailed ? (
                <>
                  {/* Graded "After" Photograph */}
                  <img
                    src={COMPARE_PLATE_SRC}
                    alt="Edited alpine landscape photograph with twilight color grading"
                    referrerPolicy="no-referrer"
                    onError={() => setCompareImgFailed(true)}
                    style={{ filter: 'contrast(1.18) saturate(1.26) brightness(1.03)' }}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  />
                  {/* Raw "Before" Photograph */}
                  <img
                    src={COMPARE_PLATE_SRC}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    style={{
                      clipPath: `inset(0 ${100 - comparePercent}% 0 0)`,
                      filter: 'saturate(0.24) contrast(0.84) brightness(0.95) sepia(0.06)',
                    }}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  />
                </>
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#1C1C1A] text-xs text-[#A6A29A]">
                  Interactive Comparison Canvas
                </div>
              )}

              {/* Solid Matte Editorial Labels */}
              <span className="font-mono-tabular pointer-events-none absolute left-4 top-4 border border-[#2C2C29] bg-[#141413] px-3 py-1.5 text-xs font-medium text-[#EAE6DF]">
                Before
              </span>
              <span className="font-mono-tabular pointer-events-none absolute right-4 top-4 border border-[#2C2C29] bg-[#141413] px-3 py-1.5 text-xs font-medium text-[#C8A96A]">
                After
              </span>

              {/* Architectural Hairline Split Rule & Rectangular Tactile Handle */}
              <div
                aria-hidden="true"
                style={{ left: `${comparePercent}%` }}
                className="pointer-events-none absolute bottom-0 top-0 w-[2px] -translate-x-1/2 bg-[#EAE6DF]"
              >
                <div className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[2px] border border-[#EAE6DF] bg-[#141413] text-[#EAE6DF]">
                  <CompareArrowsIcon className="h-5 w-5" />
                </div>
              </div>

              {/* Accessible Range Input Overlay */}
              <input
                type="range"
                min={0}
                max={100}
                value={comparePercent}
                onChange={(e) => setComparePercent(Number(e.target.value))}
                aria-label="Before and after comparison slider"
                className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <span className="font-mono-tabular text-xs text-[#4E4C47]">
                Fig. 01 · Alpine Viaduct Dusk · Non-destructive exposure, warmth, and contrast pass
              </span>
              <button
                type="button"
                onClick={() => onOpenEditor('adjust')}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-[2px] bg-[#141413] px-5 text-xs font-semibold text-[#EAE6DF] transition-colors hover:bg-[#E04F26] hover:text-[#141413]"
              >
                <span>Open in Editor</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* ================= 02: CAPABILITIES LEDGER (DARKROOM CHARCOAL) ================= */}
        <section id="features" aria-labelledby="featuresHeading" className="border-b border-[#2C2C29] bg-[#141413] py-16 sm:py-24">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
            <div className="mb-12 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-3">
                <span className="font-mono-tabular block text-3xl font-semibold text-[#C8A96A]">02</span>
                <span className="font-mono-tabular mt-1 block text-xs text-[#76736C]">
                  Core Architecture
                </span>
              </div>
              <div className="lg:col-span-9">
                <h2
                  id="featuresHeading"
                  className="font-display text-3xl font-bold tracking-[-0.02em] text-[#EAE6DF] sm:text-4xl"
                >
                  Built for complete creative control
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A6A29A] sm:text-base">
                  Every core workflow runs directly inside the workspace with non-destructive precision and instant visual feedback.
                </p>
              </div>
            </div>

            {/* Swiss Architectural Hairline Ledger (Zero Repeating Bento Cards) */}
            <div className="border-t border-[#2C2C29]">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <article
                    key={feat.title}
                    className="grid grid-cols-1 gap-4 border-b border-[#2C2C29] py-7 lg:grid-cols-12 lg:items-center lg:gap-8"
                  >
                    <div className="flex items-center gap-4 lg:col-span-4">
                      <span className="font-mono-tabular text-xs font-medium text-[#C8A96A]">
                        {feat.index}
                      </span>
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] text-[#EAE6DF]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <h3 className="font-display text-xl font-bold tracking-[-0.01em] text-[#EAE6DF]">
                        {feat.title}
                      </h3>
                    </div>

                    <p className="text-sm leading-relaxed text-[#A6A29A] lg:col-span-6">
                      {feat.desc}
                    </p>

                    <div className="lg:col-span-2 lg:flex lg:justify-end">
                      <button
                        type="button"
                        onClick={() => (feat.tab === 'video' ? onOpenVideoEditor() : onOpenEditor(feat.tab))}
                        className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-4 text-xs font-semibold text-[#EAE6DF] transition-colors hover:border-[#E04F26] hover:bg-[#E04F26] hover:text-[#141413]"
                      >
                        <span>Try in Editor</span>
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================= 03: STUDIO TOOL DIRECTORY (WARM ALABASTER BAND) ================= */}
        <section
          id="tools"
          aria-labelledby="toolsHeading"
          className="border-b border-[#C9C3B8] bg-[#EAE6DF] py-16 text-[#141413] sm:py-24"
        >
          <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              {/* Left Asymmetric Index Column */}
              <div className="flex flex-col justify-between lg:col-span-4 lg:pr-6">
                <div>
                  <span className="font-mono-tabular block text-3xl font-semibold text-[#E04F26]">03</span>
                  <h2
                    id="toolsHeading"
                    className="font-display mt-3 text-3xl font-bold tracking-[-0.02em] text-[#141413] sm:text-4xl"
                  >
                    Studio tool categories
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#4E4C47] sm:text-base">
                    Jump directly into any editing category from desktop or mobile.
                  </p>
                </div>

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => onOpenEditor()}
                    className="inline-flex min-h-[48px] items-center gap-2.5 whitespace-nowrap rounded-[2px] bg-[#141413] px-6 py-3 text-sm font-semibold text-[#EAE6DF] transition-colors hover:bg-[#E04F26] hover:text-[#141413]"
                  >
                    <span>Open Full Studio</span>
                    <ArrowRightIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Right Exposed 1px Grid Directory */}
              <div className="lg:col-span-8">
                <div className="grid grid-cols-1 border-l border-t border-[#C9C3B8] sm:grid-cols-2">
                  {TOOL_CATEGORIES.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <button
                        key={tool.name}
                        type="button"
                        onClick={() => onOpenEditor(tool.tab)}
                        className="flex min-h-[144px] flex-col justify-between border-b border-r border-[#C9C3B8] bg-[#EAE6DF] p-6 text-left transition-colors hover:bg-[#DFD9CE]"
                      >
                        <div className="flex w-full items-center justify-between">
                          <Icon className="h-5 w-5 text-[#141413]" />
                          <span className="font-mono-tabular text-xs text-[#4E4C47]">{tool.code}</span>
                        </div>
                        <div className="mt-5">
                          <h3 className="font-display text-lg font-bold text-[#141413]">{tool.name}</h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#4E4C47]">{tool.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 04: ABOUT MONOGRAPH (DARKROOM CHARCOAL) ================= */}
        <section id="about" aria-labelledby="aboutHeading" className="border-b border-[#2C2C29] bg-[#141413] py-16 sm:py-24">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
            <div className="grid grid-cols-1 border border-[#2C2C29] bg-[#1C1C1A] lg:grid-cols-12">
              <div className="p-6 sm:p-10 lg:col-span-7 lg:p-12">
                <span className="font-mono-tabular block text-3xl font-semibold text-[#C8A96A]">04</span>
                <h2
                  id="aboutHeading"
                  className="font-display mt-3 text-3xl font-bold tracking-[-0.02em] text-[#EAE6DF] sm:text-4xl"
                >
                  About YOUR EDITS
                </h2>
                <p className="mt-6 max-w-prose text-sm leading-relaxed text-[#A6A29A] sm:text-base">
                  YOUR EDITS is a modern browser-based photo editing studio built for fast, private, and reliable image creation. Every adjustment, filter, crop, layer mask, collage layout, and background removal runs locally on your device, and your photos are never uploaded to external servers.
                </p>
                <p className="mt-4 max-w-prose text-sm leading-relaxed text-[#A6A29A] sm:text-base">
                  Projects automatically save to your browser via IndexedDB so you can pick up right where you left off, and exports render directly at full resolution in JPG, PNG, or WebP.
                </p>
              </div>

              <div className="flex flex-col divide-y divide-[#2C2C29] border-t border-[#2C2C29] lg:col-span-5 lg:border-l lg:border-t-0">
                <div className="flex-1 p-6 sm:p-8">
                  <span className="font-mono-tabular text-xs text-[#C8A96A]">A / Privacy</span>
                  <div className="font-display mt-2 text-base font-bold text-[#EAE6DF]">Local-First Privacy</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#A6A29A]">
                    Zero external uploads for standard photo editing.
                  </p>
                </div>
                <div className="flex-1 p-6 sm:p-8">
                  <span className="font-mono-tabular text-xs text-[#C8A96A]">B / Architecture</span>
                  <div className="font-display mt-2 text-base font-bold text-[#EAE6DF]">Non-Destructive Engine</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#A6A29A]">
                    Full Undo/Redo stack, layers, and original preservation.
                  </p>
                </div>
                <div className="flex-1 p-6 sm:p-8">
                  <span className="font-mono-tabular text-xs text-[#C8A96A]">C / Precision</span>
                  <div className="font-display mt-2 text-base font-bold text-[#EAE6DF]">Desktop &amp; Mobile Ready</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#A6A29A]">
                    Pinch-to-zoom, touch targets, and keyboard shortcuts.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 05: CONTACT (WARM ALABASTER BAND) ================= */}
        <section id="contact" aria-labelledby="contactHeading" className="border-b border-[#C9C3B8] bg-[#EAE6DF] py-16 text-[#141413] sm:py-20">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <span className="font-mono-tabular block text-3xl font-semibold text-[#E04F26]">05</span>
                <h2
                  id="contactHeading"
                  className="font-display mt-3 text-3xl font-bold tracking-[-0.02em] text-[#141413]"
                >
                  Contact YOUR EDITS
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#4E4C47] sm:text-base">
                  Have feedback, feature ideas, or spotted an issue? Reach out directly by email.
                </p>
                <p className="font-mono-tabular mt-4 text-base font-medium text-[#141413]">
                  viveksign570@gmail.com
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
                <a
                  href="mailto:viveksign570@gmail.com?subject=YOUR%20EDITS%20Feedback"
                  className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-[2px] bg-[#E04F26] px-6 py-3 text-sm font-semibold text-[#141413] transition-colors hover:bg-[#C8431E]"
                >
                  <MailIcon className="h-4 w-4" />
                  <span>Email YOUR EDITS</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-[2px] border border-[#141413] bg-transparent px-5 py-3 text-sm font-semibold text-[#141413] transition-colors hover:bg-[#141413] hover:text-[#EAE6DF]"
                >
                  {copiedEmail ? (
                    <>
                      <CheckIcon className="h-4 w-4" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <CopyIcon className="h-4 w-4" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ================= COLOPHON FOOTER ================= */}
      <footer className="bg-[#10100F] py-12 text-[#EAE6DF]">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 sm:px-8 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="font-display text-lg font-extrabold tracking-[-0.02em] text-[#EAE6DF]">
              YOUR EDITS
            </div>
            <p className="font-mono-tabular mt-2 text-xs text-[#76736C]">
              © 2026 YOUR EDITS. All rights reserved. · Contact: viveksign570@gmail.com
            </p>
            <p className="font-mono-tabular mt-1 text-xs font-medium text-[#C8A96A]">Made by Vivek Kumar Singh</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#A6A29A]">
            <a href="#home" className="transition-colors hover:text-[#EAE6DF]">Home</a>
            <a href="#features" className="transition-colors hover:text-[#EAE6DF]">Features</a>
            <a href="#tools" className="transition-colors hover:text-[#EAE6DF]">Tools</a>
            <a href="#about" className="transition-colors hover:text-[#EAE6DF]">About</a>
            <a href="#contact" className="transition-colors hover:text-[#EAE6DF]">Contact</a>
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(true)}
              className="transition-colors hover:text-[#EAE6DF]"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenEditor()}
              className="font-semibold text-[#E04F26] transition-colors hover:text-[#EAE6DF]"
            >
              Open Editor
            </button>
          </div>
        </div>
      </footer>

      <EditorChoiceModal
        open={choiceModalOpen}
        onClose={() => setChoiceModalOpen(false)}
        onSelectPhoto={() => onOpenEditor()}
        onSelectVideo={onOpenVideoEditor}
      />

      <PrivacyPolicyModal
        open={privacyModalOpen}
        onClose={() => setPrivacyModalOpen(false)}
      />
    </div>
  );
};
