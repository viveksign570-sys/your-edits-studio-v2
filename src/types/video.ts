export type VideoTabId =
  | 'trim'
  | 'fx'
  | 'color'
  | 'audio'
  | 'text'
  | 'stickers'
  | 'frame'
  | 'draw';

export type VideoAspectId = 'original' | '16:9' | '9:16' | '1:1' | '4:5';

export type VideoMaskType =
  | 'none'
  | 'circle'
  | 'rectangle'
  | 'split-h'
  | 'split-v'
  | 'cinema-bars';

export type VideoBgMode = 'black' | 'blur' | 'color' | 'border';

export type VideoExportQuality = 'standard' | 'high' | 'ultra';

export type VideoFxCategory = 'All' | 'Film' | 'Color' | 'Stylize' | 'Cinema' | 'Optics';

export type CanvasFxEffect =
  | 'none'
  | 'glitch'
  | 'vhs'
  | 'vignette'
  | 'scanlines'
  | 'grain'
  | 'duotone-gold'
  | 'duotone-crimson'
  | 'rgb-split'
  | 'halftone'
  | 'letterbox'
  | 'pixelate'
  | 'warm-glow'
  | 'frost'
  | 'strobe'
  | 'prism'
  | 'frame-border';

export interface VideoFxPreset {
  id: string;
  name: string;
  category: Exclude<VideoFxCategory, 'All'>;
  swatch: string;
  cssFilter: string;
  canvasFx?: CanvasFxEffect;
}

export interface VideoGradeState {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  fade: number;
  filterId: string;
}

export interface VideoSegment {
  id: string;
  start: number;
  end: number;
  label: string;
  freezeAt?: number;
  freezeDuration?: number;
}

export interface SubtitleCue {
  id: string;
  text: string;
  start: number;
  end: number;
  position: 'top' | 'center' | 'bottom';
  color: string;
  bgBox: boolean;
}

export interface VideoOverlayItem {
  id: string;
  kind: 'emoji' | 'image' | 'avatar';
  content: string;
  label: string;
  subtitle?: string;
  accent?: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  scale: number; // 0.4..2.5
  rotation: number; // degrees
  start: number;
  end: number;
}

export interface MosaicBox {
  enabled: boolean;
  x: number; // normalized center 0..1
  y: number; // normalized center 0..1
  w: number; // normalized width 0.08..0.8
  h: number; // normalized height 0.08..0.8
  blockSize: number; // pixel size 8..40
}

export interface VideoDrawStroke {
  id: string;
  color: string;
  size: number;
  points: Array<{ x: number; y: number }>; // normalized 0..1
}

export interface VideoMusicTrack {
  name: string;
  url: string;
  volume: number;
  muted: boolean;
  duration: number;
  peaks: number[];
}

export interface VideoCutoutConfig {
  enabled: boolean;
  keyColor: string;
  tolerance: number; // 15..120
  bgMode: 'checker' | 'dark' | 'color';
  replacementColor: string;
}

export interface VideoBgBorderConfig {
  mode: VideoBgMode;
  color: string;
  padding: number; // 0..18 percent
  borderWidth: number; // 0..16 px
  borderColor: string;
}
