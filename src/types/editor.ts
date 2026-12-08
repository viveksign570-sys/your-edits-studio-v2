export type EditorTab =
  | 'adjust'
  | 'filters'
  | 'crop'
  | 'draw'
  | 'text'
  | 'stickers'
  | 'bg'
  | 'collage'
  | 'layers'
  | 'project';

export type InteractionMode = 'move' | 'crop' | 'draw' | 'mask' | 'retouch' | 'bg-pick' | 'bg-refine';

export type CanvasBgMode = 'checker' | 'dark' | 'obsidian' | 'light';

export type CurveChannel = 'rgb' | 'r' | 'g' | 'b';

export interface CurvePoints {
  s: number; // Shadows (-60..60)
  m: number; // Midtones (-60..60)
  h: number; // Highlights (-60..60)
}

export type CurvesState = Record<CurveChannel, CurvePoints>;

export interface AdjustmentsState {
  brightness: number; // 0..200 (default 100)
  contrast: number; // 0..200 (default 100)
  saturation: number; // 0..200 (default 100)
  temperature: number; // -50..50 (default 0)
  tint: number; // -50..50 (default 0)
  exposure: number; // -50..50 (default 0)
  highlights: number; // -50..50 (default 0)
  shadows: number; // -50..50 (default 0)
  sharpness: number; // 0..100 (default 0)
  grain: number; // 0..100 (default 0)
  vignette: number; // 0..100 (default 0)
  blur: number; // 0..12 (default 0)
}

export interface ColorGradingState {
  shadowsHue: number; // 0..360
  shadowsSat: number; // 0..60
  highlightsHue: number; // 0..360
  highlightsSat: number; // 0..60
  balance: number; // -50..50
}

export interface FilterPreset {
  id: string;
  name: string;
  cssFilter: string;
  previewGradient: string;
}

export type GradientPresetId =
  | 'none'
  | 'sunset'
  | 'cyberpunk'
  | 'golden'
  | 'emerald'
  | 'vintage'
  | 'neon-pulse';

export type SymmetryMode = 'none' | 'horizontal' | 'vertical' | 'quad';

export type FrameStyle = 'none' | 'white' | 'dark' | 'purple' | 'cyan' | 'polaroid';

export type GridLayoutSize = 1 | 2 | 3 | 4 | 5 | 6;

export interface GridConfig {
  enabled: boolean;
  size: GridLayoutSize; // 1=1x1, 2=2x2 ... 6=6x6
  spacing: number; // 0..15 (% margin/inset)
  color: string;
  opacity: number; // 10..100
  bakeIntoExport: boolean;
}

export interface SmartGuidesConfig {
  enabled: boolean;
  snapToGrid: boolean;
  showInExport: boolean;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type CropHandle = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export type DrawToolKind =
  | 'brush'
  | 'neon'
  | 'highlighter'
  | 'eraser'
  | 'line'
  | 'rect'
  | 'circle'
  | 'arrow'
  | 'blur'
  | 'pixelate'
  | 'privacy-blur';

export type RetouchToolKind = 'heal' | 'soften' | 'sharpen' | 'dodge' | 'burn';

export type VectorShapeKind =
  | 'rect'
  | 'rounded-rect'
  | 'circle'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'arrow'
  | 'diamond'
  | 'hexagon'
  | 'line';

export type BlendModeValue =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'soft-light'
  | 'darken'
  | 'lighten';

export type LayerKind = 'text' | 'emoji' | 'sticker' | 'shape' | 'image' | 'watermark' | 'meme';

export interface StudioLayer {
  id: string;
  type: LayerKind;
  name: string;
  groupName?: string;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0..1
  blendMode: BlendModeValue;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  rotation: number; // degrees
  size: number; // base pixel size in canvas coordinates

  // Text / Emoji / Sticker / Watermark fields
  text?: string;
  color?: string;
  fontFamily?: string;
  fontName?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  lineHeight?: number;
  shadowBlur?: number;
  outlineColor?: string;
  outlineWidth?: number;
  bgPill?: boolean;
  bgColor?: string;

  // Watermark fields
  watermarkPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center' | 'tile';

  // Meme fields
  memeTop?: string;
  memeBottom?: string;
  memeTemplate?: 'classic' | 'modern-bar' | 'demotivational';

  // Vector shape fields
  shapeKind?: VectorShapeKind;
  widthPx?: number;
  heightPx?: number;
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  filled?: boolean;

  // Custom image sticker fields
  imageSrc?: string;
  aspect?: number;
}

export interface BgRemovalConfig {
  active: boolean;
  applied: boolean;
  mode: 'auto-edge' | 'color-pick';
  targetColor: [number, number, number];
  tolerance: number; // 5..120
  feather: number; // 0..24
  previewBg: 'checker' | 'red-mask' | 'dark' | 'white';
  refineAction: 'erase' | 'restore';
  refineBrushSize: number;
}

export type CollageLayoutId = '2v' | '2h' | '3featured' | '3cols' | '4grid' | '6grid';

export interface CollageSlot {
  src: string | null;
  offsetX: number; // -1..1
  offsetY: number; // -1..1
  scale: number; // 1..2.5
}

export interface CollageState {
  layout: CollageLayoutId;
  slots: CollageSlot[];
  spacing: number;
  cornerRadius: number;
  backgroundColor: string;
}

export interface ActiveGuideLine {
  orientation: 'v' | 'h';
  position: number; // normalized 0..1
  label?: string;
}

export interface EditorDocumentState {
  fileName: string;
  adjustments: AdjustmentsState;
  colorGrading: ColorGradingState;
  curves: CurvesState;
  filter: string;
  filterIntensity: number; // 0..100
  gradient: GradientPresetId;
  gradientOpacity: number;
  gradientBlend: GlobalCompositeOperation;
  symmetry: SymmetryMode;
  frame: FrameStyle;
  frameWidth: number; // 1..10
  rotation: number; // 0, 90, 180, 270
  flipH: boolean;
  flipV: boolean;
  grid: GridConfig;
  smartGuides: SmartGuidesConfig;
  layers: StudioLayer[];
  hasMaskData: boolean;
  bgRemovalApplied: boolean;
}

export interface HistoryEntry {
  doc: EditorDocumentState;
  currentImageSrc: string;
  drawData: string | null;
  privacyData: string | null;
  retouchData: string | null;
  maskData: string | null;
  bgAlphaData: string | null;
}

export interface SavedProjectPayload {
  version: number;
  fileName: string;
  savedAt: number;
  originalImage: string;
  currentImage: string;
  doc: EditorDocumentState;
  drawData: string | null;
  privacyData: string | null;
  retouchData: string | null;
  maskData: string | null;
  bgAlphaData: string | null;
  // Backwards compatibility with legacy saved project structure
  state?: Record<string, unknown>;
}

export const DEFAULT_ADJUSTMENTS: AdjustmentsState = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  temperature: 0,
  tint: 0,
  exposure: 0,
  highlights: 0,
  shadows: 0,
  sharpness: 0,
  grain: 0,
  vignette: 0,
  blur: 0,
};

export const DEFAULT_COLOR_GRADING: ColorGradingState = {
  shadowsHue: 225,
  shadowsSat: 0,
  highlightsHue: 38,
  highlightsSat: 0,
  balance: 0,
};

export const DEFAULT_CURVES: CurvesState = {
  rgb: { s: 0, m: 0, h: 0 },
  r: { s: 0, m: 0, h: 0 },
  g: { s: 0, m: 0, h: 0 },
  b: { s: 0, m: 0, h: 0 },
};

export const DEFAULT_GRID: GridConfig = {
  enabled: false,
  size: 3,
  spacing: 0,
  color: '#C8A96A',
  opacity: 55,
  bakeIntoExport: false,
};

export const DEFAULT_SMART_GUIDES: SmartGuidesConfig = {
  enabled: true,
  snapToGrid: false,
  showInExport: false,
};

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'none', name: 'Original', cssFilter: 'none', previewGradient: 'linear-gradient(135deg,#EAE6DF,#9E9B94,#1C1C1A)' },
  { id: 'vintage', name: 'Vintage', cssFilter: 'sepia(0.42) contrast(0.95) brightness(1.04) saturate(0.85)', previewGradient: 'linear-gradient(135deg,#C8A96A,#8C6432,#3B2814)' },
  { id: 'bw', name: 'Black & White', cssFilter: 'grayscale(1) contrast(1.1)', previewGradient: 'linear-gradient(135deg,#EAE6DF,#6E6C66,#141413)' },
  { id: 'cinematic', name: 'Cinematic', cssFilter: 'contrast(1.26) saturate(1.18) sepia(0.18) hue-rotate(-6deg)', previewGradient: 'linear-gradient(135deg,#4D6E82,#2B2A27,#B84B28)' },
  { id: 'warm', name: 'Warm', cssFilter: 'sepia(0.24) saturate(1.28) brightness(1.04)', previewGradient: 'linear-gradient(135deg,#E07B39,#C88A3B,#6B3E16)' },
  { id: 'cool', name: 'Cool', cssFilter: 'hue-rotate(185deg) saturate(0.95) brightness(1.02) contrast(1.06)', previewGradient: 'linear-gradient(135deg,#7C9CB0,#3E5A6E,#1A2630)' },
  { id: 'sepia', name: 'Sepia', cssFilter: 'sepia(0.85) contrast(1.04)', previewGradient: 'linear-gradient(135deg,#D4B47C,#8F6229,#4A3012)' },
  { id: 'dramatic', name: 'Dramatic', cssFilter: 'contrast(1.38) brightness(0.88) saturate(1.15)', previewGradient: 'linear-gradient(135deg,#8F4228,#262421,#0E0E0D)' },
  { id: 'retro', name: 'Retro', cssFilter: 'sepia(0.32) hue-rotate(-18deg) saturate(1.32) contrast(1.08)', previewGradient: 'linear-gradient(135deg,#C4583B,#C8A96A,#4E6E64)' },
  { id: 'soft', name: 'Soft', cssFilter: 'brightness(1.08) contrast(0.88) saturate(0.92)', previewGradient: 'linear-gradient(135deg,#D8D3CA,#A8A196,#5C5852)' },
  { id: 'bright', name: 'Bright', cssFilter: 'brightness(1.18) contrast(1.08) saturate(1.15)', previewGradient: 'linear-gradient(135deg,#EAE6DF,#D9BE82,#8C7853)' },
  { id: 'moody', name: 'Moody', cssFilter: 'brightness(0.86) contrast(1.24) saturate(0.74) hue-rotate(8deg)', previewGradient: 'linear-gradient(135deg,#4A4B48,#26282A,#10100F)' },
  { id: 'vivid', name: 'Vivid', cssFilter: 'saturate(1.58) contrast(1.12)', previewGradient: 'linear-gradient(135deg,#E04F26,#C8A96A,#4E7A65)' },
  { id: 'noir', name: 'Noir', cssFilter: 'grayscale(1) contrast(1.48) brightness(0.92)', previewGradient: 'linear-gradient(135deg,#A6A39B,#2C2C29,#0A0A09)' },
];

export function createDefaultDocumentState(fileName = 'Untitled Photo'): EditorDocumentState {
  return {
    fileName,
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    colorGrading: { ...DEFAULT_COLOR_GRADING },
    curves: {
      rgb: { ...DEFAULT_CURVES.rgb },
      r: { ...DEFAULT_CURVES.r },
      g: { ...DEFAULT_CURVES.g },
      b: { ...DEFAULT_CURVES.b },
    },
    filter: 'none',
    filterIntensity: 100,
    gradient: 'none',
    gradientOpacity: 40,
    gradientBlend: 'overlay',
    symmetry: 'none',
    frame: 'none',
    frameWidth: 4,
    rotation: 0,
    flipH: false,
    flipV: false,
    grid: { ...DEFAULT_GRID },
    smartGuides: { ...DEFAULT_SMART_GUIDES },
    layers: [],
    hasMaskData: false,
    bgRemovalApplied: false,
  };
}
