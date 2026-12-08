import type {
  MosaicBox,
  VideoFxPreset,
  VideoGradeState,
  VideoOverlayItem,
  VideoSegment,
} from '../types/video';

export const DEFAULT_VIDEO_GRADE: VideoGradeState = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
  fade: 0,
  filterId: 'none',
};

export const VIDEO_FX_PRESETS: VideoFxPreset[] = [
  // Film
  { id: 'none', name: 'Natural', category: 'Film', swatch: '#2C2C29', cssFilter: '' },
  { id: 'cinema', name: 'Cinema 35mm', category: 'Film', swatch: '#C8A96A', cssFilter: 'contrast(1.16) saturate(1.12) sepia(0.12)', canvasFx: 'vignette' },
  { id: 'noir', name: 'Noir B&W', category: 'Film', swatch: '#52524E', cssFilter: 'grayscale(1) contrast(1.32)', canvasFx: 'grain' },
  { id: 'kodak', name: 'Kodak Gold', category: 'Film', swatch: '#C85A32', cssFilter: 'contrast(1.08) saturate(1.24) sepia(0.24)' },
  { id: 'fuji', name: 'Fuji Velvia', category: 'Film', swatch: '#2E7D6F', cssFilter: 'contrast(1.18) saturate(1.35) hue-rotate(-6deg)' },
  { id: 'matte', name: 'Darkroom Matte', category: 'Film', swatch: '#7A6F5D', cssFilter: 'contrast(0.9) brightness(1.06) sepia(0.16)' },
  { id: 'retro70', name: 'Retro 70s', category: 'Film', swatch: '#B37A4C', cssFilter: 'sepia(0.38) contrast(1.06) saturate(1.18)', canvasFx: 'grain' },
  { id: 'archival', name: 'Sepia Archival', category: 'Film', swatch: '#8B6F47', cssFilter: 'sepia(0.78) contrast(1.12) brightness(0.95)', canvasFx: 'vignette' },

  // Color
  { id: 'slate', name: 'Cold Slate', category: 'Color', swatch: '#4B6478', cssFilter: 'contrast(1.12) saturate(0.82) hue-rotate(-14deg)' },
  { id: 'golden', name: 'Golden Hour', category: 'Color', swatch: '#D98A36', cssFilter: 'brightness(1.06) saturate(1.32) sepia(0.22)', canvasFx: 'warm-glow' },
  { id: 'arctic', name: 'Arctic Cool', category: 'Color', swatch: '#5C8EA8', cssFilter: 'brightness(1.05) contrast(1.08) saturate(0.88) hue-rotate(-22deg)', canvasFx: 'frost' },
  { id: 'neon-night', name: 'Neon Night', category: 'Color', swatch: '#D64161', cssFilter: 'contrast(1.28) saturate(1.65) hue-rotate(18deg)', canvasFx: 'rgb-split' },
  { id: 'cyber-teal', name: 'Teal & Orange', category: 'Color', swatch: '#2B7A78', cssFilter: 'contrast(1.2) saturate(1.28) hue-rotate(-10deg)' },
  { id: 'amber-dusk', name: 'Amber Dusk', category: 'Color', swatch: '#C96A2B', cssFilter: 'contrast(1.14) saturate(1.25) sepia(0.32)' },
  { id: 'midnight', name: 'Midnight Blue', category: 'Color', swatch: '#23395B', cssFilter: 'brightness(0.88) contrast(1.22) saturate(1.1) hue-rotate(-32deg)' },
  { id: 'emerald', name: 'Emerald Mood', category: 'Color', swatch: '#2C6E49', cssFilter: 'contrast(1.12) saturate(1.2) hue-rotate(36deg)' },
  { id: 'crimson-pop', name: 'Crimson Pop', category: 'Color', swatch: '#B83B3B', cssFilter: 'contrast(1.22) saturate(1.42) hue-rotate(-8deg)' },
  { id: 'pastel-fade', name: 'Soft Pastel', category: 'Color', swatch: '#A89F91', cssFilter: 'brightness(1.12) contrast(0.86) saturate(0.82)' },

  // Stylize
  { id: 'glitch', name: 'Glitch Shift', category: 'Stylize', swatch: '#E04F26', cssFilter: 'contrast(1.22) saturate(1.35)', canvasFx: 'glitch' },
  { id: 'vhs', name: 'VHS Tape', category: 'Stylize', swatch: '#6B5B95', cssFilter: 'contrast(1.12) saturate(1.2) sepia(0.12)', canvasFx: 'vhs' },
  { id: 'scanlines', name: 'CRT Scanlines', category: 'Stylize', swatch: '#3B6E5C', cssFilter: 'contrast(1.18) saturate(0.95)', canvasFx: 'scanlines' },
  { id: 'rgb-split', name: 'RGB Chromatic', category: 'Stylize', swatch: '#C84B31', cssFilter: 'contrast(1.15) saturate(1.28)', canvasFx: 'rgb-split' },
  { id: 'duotone-gold', name: 'Duotone Gold', category: 'Stylize', swatch: '#C8A96A', cssFilter: 'grayscale(1) contrast(1.2)', canvasFx: 'duotone-gold' },
  { id: 'duotone-crimson', name: 'Duotone Ember', category: 'Stylize', swatch: '#E04F26', cssFilter: 'grayscale(1) contrast(1.24)', canvasFx: 'duotone-crimson' },
  { id: 'halftone', name: 'Print Halftone', category: 'Stylize', swatch: '#8E8A82', cssFilter: 'contrast(1.25) saturate(0.7)', canvasFx: 'halftone' },
  { id: 'lofi-pixel', name: 'Lo-Fi Pixel', category: 'Stylize', swatch: '#6F7D8C', cssFilter: 'contrast(1.15) saturate(1.2)', canvasFx: 'pixelate' },
  { id: 'infrared', name: 'Infrared Shift', category: 'Stylize', swatch: '#A3485A', cssFilter: 'hue-rotate(155deg) saturate(1.5) contrast(1.18)' },
  { id: 'invert-neg', name: 'Film Negative', category: 'Stylize', swatch: '#40403C', cssFilter: 'invert(0.92) contrast(1.1)' },

  // Cinema
  { id: 'bleach', name: 'Bleach Bypass', category: 'Cinema', swatch: '#66635B', cssFilter: 'contrast(1.38) saturate(0.42) brightness(1.04)' },
  { id: 'anamorphic', name: 'Anamorphic 2.39', category: 'Cinema', swatch: '#1F1F1D', cssFilter: 'contrast(1.18) saturate(1.1) sepia(0.08)', canvasFx: 'letterbox' },
  { id: 'high-key', name: 'High Key Studio', category: 'Cinema', swatch: '#D6D1C7', cssFilter: 'brightness(1.2) contrast(0.96) saturate(0.92)' },
  { id: 'low-key', name: 'Low Key Drama', category: 'Cinema', swatch: '#292926', cssFilter: 'brightness(0.8) contrast(1.36) saturate(0.9)', canvasFx: 'vignette' },
  { id: 'gallery-frame', name: 'Contact Frame', category: 'Cinema', swatch: '#C8A96A', cssFilter: 'contrast(1.1) saturate(1.05)', canvasFx: 'frame-border' },

  // Optics
  { id: 'soft-blur', name: 'Soft Focus Blur', category: 'Optics', swatch: '#8C8981', cssFilter: 'blur(2.5px) brightness(1.04)' },
  { id: 'heavy-vignette', name: 'Deep Vignette', category: 'Optics', swatch: '#1C1C1A', cssFilter: 'contrast(1.12)', canvasFx: 'vignette' },
  { id: 'prism-flare', name: 'Prism Flare', category: 'Optics', swatch: '#D49A6A', cssFilter: 'contrast(1.1) saturate(1.2)', canvasFx: 'prism' },
  { id: 'strobe-pulse', name: 'Strobe Pulse', category: 'Optics', swatch: '#E04F26', cssFilter: 'contrast(1.18)', canvasFx: 'strobe' },
];

export const VIDEO_STICKER_GROUPS: Array<{ title: string; items: Array<{ emoji: string; label: string }> }> = [
  {
    title: 'Vibes & Reactions',
    items: [
      { emoji: '🔥', label: 'Fire' },
      { emoji: '✨', label: 'Sparkles' },
      { emoji: '❤️', label: 'Heart' },
      { emoji: '😍', label: 'Love' },
      { emoji: '😎', label: 'Cool' },
      { emoji: '🎉', label: 'Party' },
      { emoji: '💯', label: '100' },
      { emoji: '👑', label: 'Crown' },
    ],
  },
  {
    title: 'Badges & Motion',
    items: [
      { emoji: '🎬', label: 'Clapper' },
      { emoji: '⚡', label: 'Bolt' },
      { emoji: '🚀', label: 'Rocket' },
      { emoji: '🎯', label: 'Target' },
      { emoji: '⭐', label: 'Star' },
      { emoji: '🎵', label: 'Music' },
      { emoji: '📸', label: 'Camera' },
      { emoji: '🏆', label: 'Trophy' },
    ],
  },
];

export const AI_AVATAR_BADGES: Array<{
  id: string;
  emoji: string;
  label: string;
  role: string;
  accent: string;
}> = [
  { id: 'director', emoji: '🎥', label: 'Studio Host', role: 'DIRECTOR', accent: '#E04F26' },
  { id: 'creator', emoji: '🧑‍🎨', label: 'Visual Artist', role: 'CREATOR', accent: '#C8A96A' },
  { id: 'vlogger', emoji: '🎙️', label: 'Podcast Host', role: 'VOICEOVER', accent: '#5C8EA8' },
  { id: 'tech', emoji: '🤖', label: 'Cyber Guide', role: 'AI HOST', accent: '#3B9E7E' },
  { id: 'narrator', emoji: '👩‍💼', label: 'News Anchor', role: 'PRESENTER', accent: '#C85A32' },
  { id: 'gamer', emoji: '🎧', label: 'Stream Avatar', role: 'LIVE REEL', accent: '#8F6AD4' },
];

export function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00.0';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function buildVideoCssFilter(
  grade: VideoGradeState,
  fxPreset: VideoFxPreset | undefined,
  aiEnhanced: boolean
): string {
  const parts: string[] = [];
  const bright = grade.brightness + (aiEnhanced ? 6 : 0);
  const contrast = grade.contrast + (aiEnhanced ? 14 : 0);
  const sat = grade.saturation + (aiEnhanced ? 16 : 0);

  if (bright !== 100) parts.push(`brightness(${(bright / 100).toFixed(2)})`);
  if (contrast !== 100) parts.push(`contrast(${(contrast / 100).toFixed(2)})`);
  if (sat !== 100) parts.push(`saturate(${(sat / 100).toFixed(2)})`);
  if (grade.warmth > 0) parts.push(`sepia(${(grade.warmth / 100).toFixed(2)})`);
  if (grade.warmth < 0) parts.push(`hue-rotate(${Math.round(grade.warmth * 0.45)}deg)`);
  if (grade.fade > 0) parts.push(`opacity(${(1 - grade.fade * 0.003).toFixed(2)})`);
  if (fxPreset && fxPreset.cssFilter) parts.push(fxPreset.cssFilter);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function getSegmentDuration(seg: VideoSegment): number {
  if (seg.freezeDuration && seg.freezeDuration > 0) {
    return seg.freezeDuration;
  }
  return Math.max(0.1, seg.end - seg.start);
}

export function getTotalTimelineDuration(segments: VideoSegment[], fallbackDuration: number): number {
  if (!segments.length) return Math.max(0, fallbackDuration);
  return segments.reduce((sum, seg) => sum + getSegmentDuration(seg), 0);
}

export function splitSegmentsAt(segments: VideoSegment[], virtualTime: number): VideoSegment[] {
  if (!segments.length) return segments;
  let cursor = 0;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const segDur = getSegmentDuration(seg);
    if (virtualTime > cursor + 0.25 && virtualTime < cursor + segDur - 0.25) {
      if (seg.freezeDuration && seg.freezeDuration > 0) {
        return segments;
      }
      const offset = virtualTime - cursor;
      const splitPoint = Number((seg.start + offset).toFixed(2));
      const left: VideoSegment = {
        id: `${seg.id}-a-${Date.now().toString(36)}`,
        start: seg.start,
        end: splitPoint,
        label: `Clip ${i + 1}A`,
      };
      const right: VideoSegment = {
        id: `${seg.id}-b-${Date.now().toString(36)}`,
        start: splitPoint,
        end: seg.end,
        label: `Clip ${i + 1}B`,
      };
      return [...segments.slice(0, i), left, right, ...segments.slice(i + 1)];
    }
    cursor += segDur;
  }
  return segments;
}

export function insertFreezeFrame(
  segments: VideoSegment[],
  virtualTime: number,
  freezeSeconds: number
): VideoSegment[] {
  const safeFreeze = Math.max(1, Math.min(5, freezeSeconds));
  if (!segments.length) return segments;

  let cursor = 0;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const segDur = getSegmentDuration(seg);
    if (virtualTime >= cursor && virtualTime <= cursor + segDur) {
      const offset = Math.max(0, Math.min(segDur, virtualTime - cursor));
      const sourceTimestamp =
        seg.freezeDuration && seg.freezeAt !== undefined
          ? seg.freezeAt
          : Number((seg.start + offset).toFixed(2));

      const freezeSeg: VideoSegment = {
        id: `freeze-${Date.now().toString(36)}-${i}`,
        start: sourceTimestamp,
        end: sourceTimestamp,
        freezeAt: sourceTimestamp,
        freezeDuration: safeFreeze,
        label: `Freeze ${safeFreeze.toFixed(1)}s`,
      };

      if (seg.freezeDuration) {
        return [...segments.slice(0, i + 1), freezeSeg, ...segments.slice(i + 1)];
      }

      const next: VideoSegment[] = [...segments.slice(0, i)];
      if (sourceTimestamp > seg.start + 0.15) {
        next.push({
          id: `${seg.id}-pre-${Date.now().toString(36)}`,
          start: seg.start,
          end: sourceTimestamp,
          label: seg.label,
        });
      }
      next.push(freezeSeg);
      if (seg.end > sourceTimestamp + 0.15) {
        next.push({
          id: `${seg.id}-post-${Date.now().toString(36)}`,
          start: sourceTimestamp,
          end: seg.end,
          label: `${seg.label} (Cont.)`,
        });
      }
      next.push(...segments.slice(i + 1));
      return next;
    }
    cursor += segDur;
  }
  return segments;
}

export interface ResolvedPlaybackFrame {
  sourceTime: number;
  isFrozen: boolean;
  activeSegmentIndex: number;
}

export function resolveTimelinePlayback(
  virtualTime: number,
  segments: VideoSegment[],
  reverse: boolean,
  trimStart: number,
  trimEnd: number
): ResolvedPlaybackFrame {
  const activeSegments: VideoSegment[] =
    segments.length > 0
      ? segments
      : [
          {
            id: 'default',
            start: trimStart,
            end: Math.max(trimStart + 0.1, trimEnd),
            label: 'Main Clip',
          },
        ];

  const totalDur = getTotalTimelineDuration(activeSegments, Math.max(0.1, trimEnd - trimStart));
  const clamped = Math.max(0, Math.min(totalDur, virtualTime));
  const mappedTime = reverse ? Math.max(0, totalDur - clamped) : clamped;

  let cursor = 0;
  for (let i = 0; i < activeSegments.length; i++) {
    const seg = activeSegments[i];
    const segDur = getSegmentDuration(seg);
    if (mappedTime <= cursor + segDur || i === activeSegments.length - 1) {
      const localOffset = Math.max(0, Math.min(segDur, mappedTime - cursor));
      if (seg.freezeDuration && seg.freezeAt !== undefined) {
        return {
          sourceTime: seg.freezeAt,
          isFrozen: true,
          activeSegmentIndex: i,
        };
      }
      return {
        sourceTime: seg.start + localOffset,
        isFrozen: false,
        activeSegmentIndex: i,
      };
    }
    cursor += segDur;
  }

  return {
    sourceTime: trimStart,
    isFrozen: false,
    activeSegmentIndex: 0,
  };
}

export function computeKenBurnsTransform(
  progress01: number,
  enabled: boolean
): { scale: number; panX: number; panY: number } {
  if (!enabled) return { scale: 1, panX: 0, panY: 0 };
  const t = Math.max(0, Math.min(1, progress01));
  const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  return {
    scale: Number((1 + eased * 0.16).toFixed(4)),
    panX: Number(((eased - 0.5) * 0.04).toFixed(4)),
    panY: Number(((0.5 - eased) * 0.03).toFixed(4)),
  };
}

export function generateDeterministicWaveform(barCount = 64, seed = 13): number[] {
  const peaks: number[] = [];
  for (let i = 0; i < barCount; i++) {
    const wave1 = Math.abs(Math.sin((i + seed) * 0.34));
    const wave2 = Math.abs(Math.cos((i + seed * 2) * 0.71)) * 0.55;
    const envelope = 0.22 + 0.78 * Math.sin(((i + 1) / (barCount + 1)) * Math.PI);
    const val = Math.max(0.12, Math.min(1, (wave1 * 0.65 + wave2 * 0.35) * envelope));
    peaks.push(Number(val.toFixed(3)));
  }
  return peaks;
}

export function computeWaveformPeaksFromChannelData(
  channelData: Float32Array,
  barCount = 64
): number[] {
  if (!channelData.length || barCount <= 0) return generateDeterministicWaveform(barCount);
  const blockSize = Math.max(1, Math.floor(channelData.length / barCount));
  const raw: number[] = [];
  let maxPeak = 0.001;
  for (let i = 0; i < barCount; i++) {
    const start = i * blockSize;
    const end = Math.min(channelData.length, start + blockSize);
    let sumSq = 0;
    const step = Math.max(1, Math.floor((end - start) / 64));
    let count = 0;
    for (let j = start; j < end; j += step) {
      const s = channelData[j] || 0;
      sumSq += s * s;
      count++;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    if (rms > maxPeak) maxPeak = rms;
    raw.push(rms);
  }
  return raw.map((v) => Number(Math.max(0.08, Math.min(1, v / maxPeak)).toFixed(3)));
}

export function hitTestOverlay(
  overlays: VideoOverlayItem[],
  xNorm: number,
  yNorm: number,
  currentTime: number
): VideoOverlayItem | null {
  for (let i = overlays.length - 1; i >= 0; i--) {
    const item = overlays[i];
    if (currentTime < item.start || currentTime > item.end) continue;
    const radiusX = item.kind === 'avatar' ? 0.13 * item.scale : 0.08 * item.scale;
    const radiusY = item.kind === 'avatar' ? 0.075 * item.scale : 0.08 * item.scale;
    if (Math.abs(xNorm - item.x) <= radiusX && Math.abs(yNorm - item.y) <= radiusY) {
      return item;
    }
  }
  return null;
}

export function hitTestMosaicBox(mosaic: MosaicBox, xNorm: number, yNorm: number): boolean {
  if (!mosaic.enabled) return false;
  return (
    Math.abs(xNorm - mosaic.x) <= mosaic.w / 2 && Math.abs(yNorm - mosaic.y) <= mosaic.h / 2
  );
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function applyChromaKeyCutout(
  data: Uint8ClampedArray,
  keyHex: string,
  tolerance: number
): number {
  const { r: kr, g: kg, b: kb } = hexToRgb(keyHex);
  const tolSq = tolerance * tolerance;
  const featherSq = (tolerance + 22) * (tolerance + 22);
  let removedPixels = 0;

  for (let i = 0; i < data.length; i += 4) {
    const dr = data[i] - kr;
    const dg = data[i + 1] - kg;
    const db = data[i + 2] - kb;
    const distSq = dr * dr + dg * dg + db * db;
    if (distSq <= tolSq) {
      data[i + 3] = 0;
      removedPixels++;
    } else if (distSq < featherSq) {
      const ratio = (distSq - tolSq) / Math.max(1, featherSq - tolSq);
      data[i + 3] = Math.round(data[i + 3] * ratio);
    }
  }

  return removedPixels;
}
