import {
  FILTER_PRESETS,
  type ActiveGuideLine,
  type BgRemovalConfig,
  type EditorDocumentState,
  type StudioLayer,
  type VectorShapeKind,
} from '../types/editor';
import { buildCurveLUT, hasActiveCurves } from './geometry';

let cachedNoiseCanvas: HTMLCanvasElement | null = null;
const stickerImageCache = new Map<string, HTMLImageElement>();

export function getOrLoadStickerImage(src: string, onLoad?: () => void): HTMLImageElement | null {
  if (!src) return null;
  const existing = stickerImageCache.get(src);
  if (existing) {
    if (existing.complete && existing.naturalWidth > 0) return existing;
    return null;
  }
  const img = new Image();
  img.onload = () => {
    if (onLoad) onLoad();
  };
  img.src = src;
  stickerImageCache.set(src, img);
  return null;
}

export function hexToRgba(hex: string, alpha = 1): string {
  const clean = String(hex || '#141413').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function getNoisePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!cachedNoiseCanvas) {
    cachedNoiseCanvas = document.createElement('canvas');
    cachedNoiseCanvas.width = 256;
    cachedNoiseCanvas.height = 256;
    const nCtx = cachedNoiseCanvas.getContext('2d')!;
    const imgData = nCtx.createImageData(256, 256);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    nCtx.putImageData(imgData, 0, 0);
  }
  return ctx.createPattern(cachedNoiseCanvas, 'repeat');
}

function applyPixelToneAdjustments(
  targetCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  doc: EditorDocumentState
): void {
  const { highlights, shadows } = doc.adjustments;
  const { shadowsHue, shadowsSat, highlightsHue, highlightsSat, balance } = doc.colorGrading;
  const curvesActive = hasActiveCurves(doc.curves);
  const toneActive = highlights !== 0 || shadows !== 0;
  const gradingActive = shadowsSat > 0 || highlightsSat > 0;

  if (!curvesActive && !toneActive && !gradingActive) return;

  const masterLUT = curvesActive ? buildCurveLUT(doc.curves.rgb) : null;
  const rLUT = curvesActive ? buildCurveLUT(doc.curves.r) : null;
  const gLUT = curvesActive ? buildCurveLUT(doc.curves.g) : null;
  const bLUT = curvesActive ? buildCurveLUT(doc.curves.b) : null;

  const [sr, sg, sb] = gradingActive ? hslToRgb(shadowsHue, 0.85, 0.5) : [0, 0, 0];
  const [hr, hg, hb] = gradingActive ? hslToRgb(highlightsHue, 0.85, 0.5) : [0, 0, 0];
  const sStrength = shadowsSat / 180;
  const hStrength = highlightsSat / 180;
  const midPivot = 128 + balance * 1.1;

  const imgData = targetCtx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    if (toneActive) {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (shadows !== 0) {
        const wShadow = Math.pow(1 - lum, 1.8);
        const delta = shadows * 1.35 * wShadow;
        r += delta;
        g += delta;
        b += delta;
      }
      if (highlights !== 0) {
        const wHigh = Math.pow(lum, 1.8);
        const delta = highlights * 1.35 * wHigh;
        r += delta;
        g += delta;
        b += delta;
      }
    }

    if (gradingActive) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (shadowsSat > 0 && lum < midPivot) {
        const wt = (1 - lum / Math.max(1, midPivot)) * sStrength;
        r += (sr - 128) * wt;
        g += (sg - 128) * wt;
        b += (sb - 128) * wt;
      }
      if (highlightsSat > 0 && lum > midPivot) {
        const wt = ((lum - midPivot) / Math.max(1, 255 - midPivot)) * hStrength;
        r += (hr - 128) * wt;
        g += (hg - 128) * wt;
        b += (hb - 128) * wt;
      }
    }

    r = r < 0 ? 0 : r > 255 ? 255 : r | 0;
    g = g < 0 ? 0 : g > 255 ? 255 : g | 0;
    b = b < 0 ? 0 : b > 255 ? 255 : b | 0;

    if (masterLUT && rLUT && gLUT && bLUT) {
      r = masterLUT[rLUT[r]];
      g = masterLUT[gLUT[g]];
      b = masterLUT[bLUT[b]];
    }

    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }

  targetCtx.putImageData(imgData, 0, 0);
}

function applySharpenFilter(targetCtx: CanvasRenderingContext2D, w: number, h: number, amount: number): void {
  if (amount <= 0) return;
  const factor = (amount / 100) * 0.72;
  const imgData = targetCtx.getImageData(0, 0, w, h);
  const src = imgData.data;
  const output = targetCtx.createImageData(w, h);
  const dst = output.data;
  const centerWeight = 1 + 4 * factor;
  const edgeWeight = -factor;

  for (let y = 0; y < h; y++) {
    const yAbove = (y > 0 ? y - 1 : y) * w;
    const yCenter = y * w;
    const yBelow = (y < h - 1 ? y + 1 : y) * w;
    for (let x = 0; x < w; x++) {
      const xLeft = x > 0 ? x - 1 : x;
      const xRight = x < w - 1 ? x + 1 : x;
      const idx = (yCenter + x) * 4;
      const idxUp = (yAbove + x) * 4;
      const idxDown = (yBelow + x) * 4;
      const idxLeft = (yCenter + xLeft) * 4;
      const idxRight = (yCenter + xRight) * 4;

      dst[idx] = Math.min(255, Math.max(0, src[idx] * centerWeight + (src[idxUp] + src[idxDown] + src[idxLeft] + src[idxRight]) * edgeWeight));
      dst[idx + 1] = Math.min(255, Math.max(0, src[idx + 1] * centerWeight + (src[idxUp + 1] + src[idxDown + 1] + src[idxLeft + 1] + src[idxRight + 1]) * edgeWeight));
      dst[idx + 2] = Math.min(255, Math.max(0, src[idx + 2] * centerWeight + (src[idxUp + 2] + src[idxDown + 2] + src[idxLeft + 2] + src[idxRight + 2]) * edgeWeight));
      dst[idx + 3] = src[idx + 3];
    }
  }
  targetCtx.putImageData(output, 0, 0);
}

function applyCreativeGradient(ctx: CanvasRenderingContext2D, w: number, h: number, doc: EditorDocumentState): void {
  if (doc.gradient === 'none') return;
  ctx.save();
  ctx.globalCompositeOperation = doc.gradientBlend || 'overlay';
  ctx.globalAlpha = doc.gradientOpacity / 100;

  let grad: CanvasGradient | null = null;
  if (doc.gradient === 'sunset') {
    grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#f43f5e');
    grad.addColorStop(0.5, '#a855f7');
    grad.addColorStop(1, '#fb923c');
  } else if (doc.gradient === 'cyberpunk') {
    grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#06b6d4');
    grad.addColorStop(1, '#d946ef');
  } else if (doc.gradient === 'golden') {
    grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.hypot(w, h) / 1.5);
    grad.addColorStop(0, '#fbbf24');
    grad.addColorStop(0.7, '#d97706');
    grad.addColorStop(1, '#78350f');
  } else if (doc.gradient === 'emerald') {
    grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#10b981');
    grad.addColorStop(1, '#0f172a');
  } else if (doc.gradient === 'vintage') {
    grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#fde68a');
    grad.addColorStop(0.6, '#b45309');
    grad.addColorStop(1, '#451a03');
  } else if (doc.gradient === 'neon-pulse') {
    grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.5, '#8b5cf6');
    grad.addColorStop(1, '#ec4899');
  }

  if (grad) {
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

function applySymmetry(ctx: CanvasRenderingContext2D, srcCanvas: HTMLCanvasElement, w: number, h: number, mode: EditorDocumentState['symmetry']): void {
  if (mode === 'none') return;
  const halfW = Math.round(w / 2);
  const halfH = Math.round(h / 2);

  ctx.save();
  if (mode === 'horizontal') {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(srcCanvas, 0, 0, halfW, h, 0, 0, halfW, h);
  } else if (mode === 'vertical') {
    ctx.translate(0, h);
    ctx.scale(1, -1);
    ctx.drawImage(srcCanvas, 0, 0, w, halfH, 0, 0, w, halfH);
  } else if (mode === 'quad') {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(srcCanvas, 0, 0, halfW, halfH, 0, 0, halfW, halfH);

    ctx.translate(0, h);
    ctx.scale(1, -1);
    ctx.drawImage(srcCanvas, 0, 0, halfW, halfH, 0, 0, halfW, halfH);

    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(srcCanvas, 0, 0, halfW, halfH, 0, 0, halfW, halfH);
  }
  ctx.restore();
}

export function buildCanvasFontString(layer: StudioLayer, scale = 1): string {
  const style = layer.italic ? 'italic' : 'normal';
  const weight = layer.bold === false ? '400' : '700';
  const fam = layer.fontFamily || 'Sora, sans-serif';
  return `${style} ${weight} ${Math.round(layer.size * scale)}px ${fam}`;
}

function measureSpacedLine(ctx: CanvasRenderingContext2D, line: string, spacing: number): number {
  if (!line) return 0;
  const baseW = ctx.measureText(line).width;
  if (!spacing || line.length <= 1) return baseW;
  return Math.max(10, baseW + spacing * (line.length - 1));
}

export function computeTextLayerLayout(ctx: CanvasRenderingContext2D, layer: StudioLayer, scale = 1) {
  ctx.save();
  ctx.font = buildCanvasFontString(layer, scale);
  const lines = String(layer.text || '').split(/\r?\n/);
  const effSize = layer.size * scale;
  const spacing = Number(layer.letterSpacing || 0) * (effSize / 48);
  const lineHeightMult = Number(layer.lineHeight || 1.2);
  const lineStep = effSize * lineHeightMult;
  const padX = Math.max(12 * scale, effSize * 0.28);
  const padY = Math.max(10 * scale, effSize * 0.24);

  let maxLineW = 0;
  const lineWidths = lines.map((line) => {
    const lw = measureSpacedLine(ctx, line, spacing);
    if (lw > maxLineW) maxLineW = lw;
    return lw;
  });
  ctx.restore();

  const contentW = Math.max(48 * scale, maxLineW);
  const contentH = Math.max(effSize, (lines.length - 1) * lineStep + effSize);
  return {
    lines,
    lineWidths,
    spacing,
    lineStep,
    contentW,
    contentH,
    boxW: contentW + padX * 2,
    boxH: contentH + padY * 1.4,
    effSize,
  };
}

function drawSpacedText(ctx: CanvasRenderingContext2D, line: string, startX: number, y: number, spacing: number, strokeIt: boolean): void {
  if (!spacing || line.length <= 1) {
    if (strokeIt) ctx.strokeText(line, startX, y);
    else ctx.fillText(line, startX, y);
    return;
  }
  let curX = startX;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (strokeIt) ctx.strokeText(ch, curX, y);
    else ctx.fillText(ch, curX, y);
    curX += ctx.measureText(ch).width + spacing;
  }
}

function drawVectorShapePath(ctx: CanvasRenderingContext2D, kind: VectorShapeKind, w: number, h: number): void {
  const hw = w / 2;
  const hh = h / 2;
  ctx.beginPath();
  if (kind === 'rect') {
    ctx.rect(-hw, -hh, w, h);
  } else if (kind === 'rounded-rect') {
    ctx.roundRect(-hw, -hh, w, h, Math.min(hw, hh) * 0.28);
  } else if (kind === 'circle') {
    ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
  } else if (kind === 'triangle') {
    ctx.moveTo(0, -hh);
    ctx.lineTo(hw, hh);
    ctx.lineTo(-hw, hh);
    ctx.closePath();
  } else if (kind === 'diamond') {
    ctx.moveTo(0, -hh);
    ctx.lineTo(hw, 0);
    ctx.lineTo(0, hh);
    ctx.lineTo(-hw, 0);
    ctx.closePath();
  } else if (kind === 'hexagon') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * hw;
      const py = Math.sin(a) * hh;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (kind === 'star') {
    const spikes = 5;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 1 : 0.44;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const px = Math.cos(a) * hw * r;
      const py = Math.sin(a) * hh * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (kind === 'heart') {
    ctx.moveTo(0, hh * 0.82);
    ctx.bezierCurveTo(-hw * 1.15, hh * 0.12, -hw * 0.95, -hh * 0.95, 0, -hh * 0.32);
    ctx.bezierCurveTo(hw * 0.95, -hh * 0.95, hw * 1.15, hh * 0.12, 0, hh * 0.82);
    ctx.closePath();
  } else if (kind === 'arrow') {
    ctx.moveTo(-hw, -hh * 0.34);
    ctx.lineTo(hw * 0.22, -hh * 0.34);
    ctx.lineTo(hw * 0.22, -hh * 0.82);
    ctx.lineTo(hw, 0);
    ctx.lineTo(hw * 0.22, hh * 0.82);
    ctx.lineTo(hw * 0.22, hh * 0.34);
    ctx.lineTo(-hw, hh * 0.34);
    ctx.closePath();
  } else if (kind === 'line') {
    ctx.moveTo(-hw, 0);
    ctx.lineTo(hw, 0);
  }
}

export function getLayerBoundingBox(ctx: CanvasRenderingContext2D, layer: StudioLayer, canvasW: number, canvasH: number, scale = 1) {
  const ox = layer.x * canvasW;
  const oy = layer.y * canvasH;
  let boxW = 80 * scale;
  let boxH = 50 * scale;

  if (layer.type === 'text') {
    const layout = computeTextLayerLayout(ctx, layer, scale);
    boxW = layout.boxW;
    boxH = layout.boxH;
  } else if (layer.type === 'emoji' || layer.type === 'sticker') {
    boxW = layer.size * scale * 1.32;
    boxH = layer.size * scale * 1.32;
  } else if (layer.type === 'shape') {
    boxW = (layer.widthPx || layer.size * 2) * scale;
    boxH = (layer.heightPx || layer.size * 2) * scale;
  } else if (layer.type === 'image') {
    const aspect = layer.aspect || 1;
    boxW = layer.size * scale * 2.2;
    boxH = boxW / Math.max(0.2, aspect);
  }
  return { ox, oy, boxW, boxH };
}

export interface RenderPipelineInputs {
  targetCanvas: HTMLCanvasElement;
  baseImage: HTMLImageElement;
  originalImage: HTMLImageElement;
  doc: EditorDocumentState;
  drawCanvas: HTMLCanvasElement;
  privacyCanvas: HTMLCanvasElement;
  retouchCanvas: HTMLCanvasElement;
  maskCanvas: HTMLCanvasElement;
  bgAlphaCanvas: HTMLCanvasElement | null;
  bgRemovalPreview: BgRemovalConfig;
  selectedLayerId: string | null;
  activeGuides: ActiveGuideLine[];
  dragPositionLabel: string | null;
  showOriginalOnly: boolean;
  forExport: boolean;
  transparentExport?: boolean;
  outputScale?: number;
  onStickerImageReady?: () => void;
}

export function getTransformedDimensions(img: HTMLImageElement, rotation: number): { w: number; h: number } {
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  return rotation % 180 === 0 ? { w: nw, h: nh } : { w: nh, h: nw };
}

export function renderStudioCanvas(input: RenderPipelineInputs): void {
  const {
    targetCanvas,
    baseImage,
    originalImage,
    doc,
    drawCanvas,
    privacyCanvas,
    retouchCanvas,
    maskCanvas,
    bgAlphaCanvas,
    bgRemovalPreview,
    selectedLayerId,
    activeGuides,
    dragPositionLabel,
    showOriginalOnly,
    forExport,
    transparentExport = false,
    outputScale = 1,
    onStickerImageReady,
  } = input;

  const baseDims = getTransformedDimensions(baseImage, doc.rotation);
  const w = Math.max(1, Math.round(baseDims.w * outputScale));
  const h = Math.max(1, Math.round(baseDims.h * outputScale));

  if (targetCanvas.width !== w || targetCanvas.height !== h) {
    targetCanvas.width = w;
    targetCanvas.height = h;
  }

  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true })!;
  ctx.clearRect(0, 0, w, h);

  if (showOriginalOnly && !forExport) {
    const oDims = getTransformedDimensions(originalImage, doc.rotation);
    const scaleX = w / Math.max(1, oDims.w);
    const scaleY = h / Math.max(1, oDims.h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate((doc.rotation * Math.PI) / 180);
    ctx.scale((doc.flipH ? -1 : 1) * scaleX, (doc.flipV ? -1 : 1) * scaleY);
    ctx.drawImage(
      originalImage,
      -(originalImage.naturalWidth || originalImage.width) / 2,
      -(originalImage.naturalHeight || originalImage.height) / 2
    );
    ctx.restore();
    return;
  }

  // Offscreen edited surface so layer masking and background removal composite cleanly
  const editedCanvas = document.createElement('canvas');
  editedCanvas.width = w;
  editedCanvas.height = h;
  const eCtx = editedCanvas.getContext('2d', { willReadFrequently: true })!;

  const { brightness, contrast, saturation, temperature, tint, exposure, sharpness, grain, vignette, blur } = doc.adjustments;
  const expBrightness = Math.max(10, Math.round(brightness * Math.pow(2, exposure / 42)));
  const baseFilterStr = `brightness(${expBrightness}%) contrast(${contrast}%) saturate(${saturation}%) blur(${blur * outputScale}px)`;

  const presetObj = FILTER_PRESETS.find((f) => f.id === doc.filter);
  const hasPreset = Boolean(presetObj && presetObj.id !== 'none' && doc.filterIntensity > 0);

  // 1. Draw base photo with tone adjustments
  const drawTransformedBase = (c: CanvasRenderingContext2D, filterStr: string) => {
    c.save();
    c.translate(w / 2, h / 2);
    c.rotate((doc.rotation * Math.PI) / 180);
    c.scale((doc.flipH ? -1 : 1) * outputScale, (doc.flipV ? -1 : 1) * outputScale);
    c.filter = filterStr;
    c.drawImage(
      baseImage,
      -(baseImage.naturalWidth || baseImage.width) / 2,
      -(baseImage.naturalHeight || baseImage.height) / 2
    );
    c.restore();
    c.filter = 'none';
  };

  if (hasPreset && presetObj && doc.filterIntensity < 100) {
    drawTransformedBase(eCtx, baseFilterStr);
    const filteredLayer = document.createElement('canvas');
    filteredLayer.width = w;
    filteredLayer.height = h;
    const fCtx = filteredLayer.getContext('2d')!;
    drawTransformedBase(fCtx, `${baseFilterStr} ${presetObj.cssFilter}`);
    eCtx.save();
    eCtx.globalAlpha = doc.filterIntensity / 100;
    eCtx.drawImage(filteredLayer, 0, 0);
    eCtx.restore();
  } else {
    const fullFilter = hasPreset && presetObj ? `${baseFilterStr} ${presetObj.cssFilter}` : baseFilterStr;
    drawTransformedBase(eCtx, fullFilter);
  }

  // 2. Temperature & Tint
  if (temperature !== 0) {
    eCtx.save();
    eCtx.fillStyle =
      temperature > 0
        ? `rgba(255, 160, 48, ${temperature / 205})`
        : `rgba(56, 148, 255, ${Math.abs(temperature) / 205})`;
    eCtx.fillRect(0, 0, w, h);
    eCtx.restore();
  }
  if (tint !== 0) {
    eCtx.save();
    eCtx.fillStyle =
      tint > 0
        ? `rgba(232, 72, 196, ${tint / 240})`
        : `rgba(38, 212, 130, ${Math.abs(tint) / 240})`;
    eCtx.fillRect(0, 0, w, h);
    eCtx.restore();
  }

  // 3. Highlights, Shadows, Split-Tone Color Grading, and RGB Tone Curves
  applyPixelToneAdjustments(eCtx, w, h, doc);

  // 4. Sharpen & Film Grain
  if (sharpness > 0) applySharpenFilter(eCtx, w, h, sharpness);
  if (grain > 0) {
    eCtx.save();
    eCtx.globalCompositeOperation = 'overlay';
    eCtx.globalAlpha = (grain / 100) * 0.4;
    const pat = getNoisePattern(eCtx);
    if (pat) {
      eCtx.fillStyle = pat;
      eCtx.fillRect(0, 0, w, h);
    }
    eCtx.restore();
  }

  // 5. Gradient Overlay & Symmetry
  applyCreativeGradient(eCtx, w, h, doc);
  applySymmetry(eCtx, editedCanvas, w, h, doc.symmetry);

  // 6. Retouch & Privacy Blur buffers
  if (retouchCanvas.width > 0 && retouchCanvas.height > 0) {
    eCtx.drawImage(retouchCanvas, 0, 0, w, h);
  }
  if (privacyCanvas.width > 0 && privacyCanvas.height > 0) {
    eCtx.drawImage(privacyCanvas, 0, 0, w, h);
  }

  // 7. Vignette
  if (vignette > 0) {
    eCtx.save();
    const cx = w / 2;
    const cy = h / 2;
    const rad = Math.hypot(cx, cy);
    const grad = eCtx.createRadialGradient(cx, cy, rad * 0.32, cx, cy, rad);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${(vignette / 100) * 0.88})`);
    eCtx.fillStyle = grad;
    eCtx.fillRect(0, 0, w, h);
    eCtx.restore();
  }

  // 8. Freehand Drawings & Shapes buffer
  if (drawCanvas.width > 0 && drawCanvas.height > 0) {
    eCtx.drawImage(drawCanvas, 0, 0, w, h);
  }

  // 9. Apply Background Removal Alpha Mask (either previewing or applied)
  const useBgMask = Boolean(bgAlphaCanvas && (doc.bgRemovalApplied || (!forExport && bgRemovalPreview.active)));
  if (useBgMask && bgAlphaCanvas) {
    if (!forExport && bgRemovalPreview.active && bgRemovalPreview.previewBg === 'red-mask') {
      // Show red tint over removed background for easy visual inspection before applying
      const redOverlay = document.createElement('canvas');
      redOverlay.width = w;
      redOverlay.height = h;
      const rCtx = redOverlay.getContext('2d')!;
      rCtx.fillStyle = 'rgba(244, 63, 94, 0.55)';
      rCtx.fillRect(0, 0, w, h);
      rCtx.globalCompositeOperation = 'destination-out';
      rCtx.drawImage(bgAlphaCanvas, 0, 0, w, h);
      eCtx.drawImage(redOverlay, 0, 0);
    } else {
      eCtx.save();
      eCtx.globalCompositeOperation = 'destination-in';
      eCtx.drawImage(bgAlphaCanvas, 0, 0, w, h);
      eCtx.restore();
    }
  }

  // 10. Layer Masking (Hide/Reveal edits)
  if (doc.hasMaskData && maskCanvas.width > 0) {
    eCtx.save();
    eCtx.globalCompositeOperation = 'destination-in';
    eCtx.drawImage(maskCanvas, 0, 0, w, h);
    eCtx.restore();
  }

  // Composite onto target canvas
  if (!forExport && bgRemovalPreview.active && bgAlphaCanvas) {
    if (bgRemovalPreview.previewBg === 'dark') {
      ctx.fillStyle = '#141413';
      ctx.fillRect(0, 0, w, h);
    } else if (bgRemovalPreview.previewBg === 'white') {
      ctx.fillStyle = '#EAE6DF';
      ctx.fillRect(0, 0, w, h);
    }
  }

  if (!transparentExport && doc.hasMaskData && !useBgMask) {
    // Draw unedited base behind masked edits
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate((doc.rotation * Math.PI) / 180);
    ctx.scale((doc.flipH ? -1 : 1) * outputScale, (doc.flipV ? -1 : 1) * outputScale);
    ctx.drawImage(
      baseImage,
      -(baseImage.naturalWidth || baseImage.width) / 2,
      -(baseImage.naturalHeight || baseImage.height) / 2
    );
    ctx.restore();
  }

  ctx.drawImage(editedCanvas, 0, 0);

  // 11. Frames / Borders
  if (doc.frame !== 'none') {
    ctx.save();
    const bw = Math.max(8, Math.round(Math.min(w, h) * (doc.frameWidth / 100)));
    if (doc.frame === 'polaroid') {
      ctx.fillStyle = '#EAE6DF';
      ctx.fillRect(0, 0, w, bw);
      ctx.fillRect(0, 0, bw, h);
      ctx.fillRect(w - bw, 0, bw, h);
      ctx.fillRect(0, h - bw * 2.8, w, bw * 2.8);
    } else {
      ctx.lineWidth = bw * 2;
      ctx.strokeStyle =
        doc.frame === 'white'
          ? '#EAE6DF'
          : doc.frame === 'dark'
          ? '#141413'
          : doc.frame === 'cyan'
          ? '#C8A96A'
          : '#E04F26';
      ctx.strokeRect(0, 0, w, h);
    }
    ctx.restore();
  }

  // 12. Grid Layout Overlay (1x1 to 6x6) — non-destructive unless bakeIntoExport is explicitly checked
  if (doc.grid.enabled && (!forExport || doc.grid.bakeIntoExport)) {
    ctx.save();
    const padX = (doc.grid.spacing / 100) * w;
    const padY = (doc.grid.spacing / 100) * h;
    const gx = padX;
    const gy = padY;
    const gw = Math.max(10, w - padX * 2);
    const gh = Math.max(10, h - padY * 2);
    const n = doc.grid.size;

    ctx.strokeStyle = hexToRgba(doc.grid.color, doc.grid.opacity / 100);
    ctx.lineWidth = Math.max(1.5, Math.round(Math.min(w, h) * 0.0022));
    ctx.strokeRect(gx, gy, gw, gh);

    for (let i = 1; i < n; i++) {
      const lx = gx + (gw / n) * i;
      const ly = gy + (gh / n) * i;
      ctx.beginPath();
      ctx.moveTo(lx, gy);
      ctx.lineTo(lx, gy + gh);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(gx, ly);
      ctx.lineTo(gx + gw, ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 13. Independent Editable Layers (Text, Emojis, Stickers, Shapes, Custom Images, Memes, Watermarks)
  for (const layer of doc.layers) {
    if (!layer.visible) continue;
    ctx.save();
    ctx.globalAlpha = layer.opacity ?? 1;
    ctx.globalCompositeOperation = (layer.blendMode || 'source-over') as GlobalCompositeOperation;

    if (layer.type === 'meme') {
      const fontSize = Math.max(24, Math.round(layer.size * outputScale));
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      if (layer.memeTemplate === 'modern-bar') {
        const barH = Math.round(fontSize * 1.9);
        ctx.fillStyle = 'rgba(8, 11, 24, 0.88)';
        if (layer.memeTop) ctx.fillRect(0, 0, w, barH);
        if (layer.memeBottom) ctx.fillRect(0, h - barH, w, barH);
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.round(fontSize * 0.72)}px Sora, sans-serif`;
        ctx.textBaseline = 'middle';
        if (layer.memeTop) ctx.fillText(layer.memeTop, w / 2, barH / 2);
        if (layer.memeBottom) ctx.fillText(layer.memeBottom, w / 2, h - barH / 2);
      } else if (layer.memeTemplate === 'demotivational') {
        const border = Math.round(Math.min(w, h) * 0.05);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(3, Math.round(w * 0.004));
        ctx.strokeRect(border, border, w - border * 2, h - border * 3.5);
        ctx.fillStyle = 'rgba(4, 6, 14, 0.9)';
        ctx.fillRect(0, h - border * 2.4, w, border * 2.4);
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.round(fontSize * 0.85)}px 'Cinzel', Georgia, serif`;
        ctx.textBaseline = 'middle';
        if (layer.memeTop) ctx.fillText(layer.memeTop.toUpperCase(), w / 2, h - border * 1.55);
        ctx.font = `400 ${Math.round(fontSize * 0.45)}px Sora, sans-serif`;
        ctx.fillStyle = '#cbd5e1';
        if (layer.memeBottom) ctx.fillText(layer.memeBottom, w / 2, h - border * 0.65);
      } else {
        // Classic Impact meme
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(3, fontSize / 7);
        ctx.font = `900 ${fontSize}px 'Anton', Impact, sans-serif`;
        if (layer.memeTop) {
          ctx.textBaseline = 'top';
          ctx.strokeText(layer.memeTop.toUpperCase(), w / 2, h * 0.035);
          ctx.fillText(layer.memeTop.toUpperCase(), w / 2, h * 0.035);
        }
        if (layer.memeBottom) {
          ctx.textBaseline = 'bottom';
          ctx.strokeText(layer.memeBottom.toUpperCase(), w / 2, h * 0.965);
          ctx.fillText(layer.memeBottom.toUpperCase(), w / 2, h * 0.965);
        }
      }
      ctx.restore();
      continue;
    }

    if (layer.type === 'watermark') {
      const wmText = layer.text || '© YOUR EDITS';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = Math.max(1.5, 2 * outputScale);
      ctx.font = `600 ${Math.max(16, Math.round(w * 0.024))}px Sora, sans-serif`;

      if (layer.watermarkPosition === 'tile') {
        ctx.save();
        ctx.rotate(-Math.PI / 6);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const stepX = Math.max(120, Math.round(w * 0.3));
        const stepY = Math.max(90, Math.round(h * 0.22));
        for (let tx = -w; tx < w * 2; tx += stepX) {
          for (let ty = -h; ty < h * 2; ty += stepY) {
            ctx.fillText(wmText, tx, ty);
          }
        }
        ctx.restore();
      } else {
        const margin = Math.round(24 * outputScale);
        let wx = w - margin;
        let wy = h - margin;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        if (layer.watermarkPosition === 'top-left') {
          wx = margin; wy = margin; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        } else if (layer.watermarkPosition === 'top-right') {
          wx = w - margin; wy = margin; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
        } else if (layer.watermarkPosition === 'bottom-left') {
          wx = margin; wy = h - margin; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
        } else if (layer.watermarkPosition === 'center') {
          wx = w / 2; wy = h / 2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        }
        ctx.strokeText(wmText, wx, wy);
        ctx.fillText(wmText, wx, wy);
      }
      ctx.restore();
      continue;
    }

    // Transformable positioned layers: text, emoji, sticker, shape, image
    const { ox, oy, boxW, boxH } = getLayerBoundingBox(ctx, layer, w, h, outputScale);
    const rotRad = ((layer.rotation || 0) * Math.PI) / 180;

    ctx.translate(ox, oy);
    ctx.rotate(rotRad);

    if (layer.type === 'text') {
      const layout = computeTextLayerLayout(ctx, layer, outputScale);
      if (layer.bgPill) {
        ctx.fillStyle = hexToRgba(layer.bgColor || '#0B1024', 0.85);
        ctx.beginPath();
        ctx.roundRect(-layout.boxW / 2, -layout.boxH / 2, layout.boxW, layout.boxH, Math.min(18 * outputScale, layout.boxH / 2));
        ctx.fill();
      }

      ctx.font = buildCanvasFontString(layer, outputScale);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.lineJoin = 'round';
      const align = layer.align || 'center';
      const shadowBlur = Number(layer.shadowBlur ?? 6);
      const scaleF = layout.effSize / 48;
      const outlineW = Number(layer.outlineWidth ?? 3) * scaleF;
      const totalH = (layout.lines.length - 1) * layout.lineStep;
      const firstY = -totalH / 2;

      layout.lines.forEach((line, idx) => {
        const lw = layout.lineWidths[idx];
        const ly = firstY + idx * layout.lineStep;
        let startX = -lw / 2;
        if (align === 'left') startX = -layout.contentW / 2;
        else if (align === 'right') startX = layout.contentW / 2 - lw;

        if (shadowBlur > 0) {
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.72)';
          ctx.shadowBlur = shadowBlur * scaleF;
          ctx.shadowOffsetY = Math.max(2, shadowBlur * 0.25 * scaleF);
          ctx.fillStyle = layer.color || '#ffffff';
          drawSpacedText(ctx, line, startX, ly, layout.spacing, false);
          ctx.restore();
        }
        if (outlineW > 0.2) {
          ctx.lineWidth = Math.max(1, outlineW);
          ctx.strokeStyle = layer.outlineColor || '#000000';
          drawSpacedText(ctx, line, startX, ly, layout.spacing, true);
        }
        ctx.fillStyle = layer.color || '#ffffff';
        drawSpacedText(ctx, line, startX, ly, layout.spacing, false);

        if (layer.underline && lw > 0) {
          ctx.fillStyle = layer.color || '#ffffff';
          ctx.fillRect(startX, ly + layout.effSize * 0.44, lw, Math.max(2, layout.effSize * 0.065));
        }
      });
    } else if (layer.type === 'emoji' || layer.type === 'sticker') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${Math.round(layer.size * outputScale)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif`;
      ctx.fillStyle = layer.color || '#EAE6DF';
      ctx.fillText(layer.text || '✨', 0, 0);
    } else if (layer.type === 'shape') {
      const kind = layer.shapeKind || 'rect';
      drawVectorShapePath(ctx, kind, boxW, boxH);
      if (layer.filled !== false && kind !== 'line') {
        ctx.fillStyle = layer.fillColor || '#E04F26';
        ctx.fill();
      }
      const sw = (layer.strokeWidth ?? 4) * outputScale;
      if (sw > 0) {
        ctx.lineWidth = sw;
        ctx.strokeStyle = layer.strokeColor || '#C8A96A';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    } else if (layer.type === 'image' && layer.imageSrc) {
      const stickerImg = getOrLoadStickerImage(layer.imageSrc, onStickerImageReady);
      if (stickerImg) {
        ctx.drawImage(stickerImg, -boxW / 2, -boxH / 2, boxW, boxH);
      }
    }

    // Selection Handles (interactive preview only, NEVER in exports)
    if (!forExport && layer.id === selectedLayerId) {
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      const lineW = Math.max(2, w * 0.0024);
      ctx.strokeStyle = '#C8A96A';
      ctx.lineWidth = lineW;
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
      ctx.setLineDash([]);

      const handleR = Math.max(8, w * 0.011);
      const rotStemY = -boxH / 2 - handleR * 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -boxH / 2);
      ctx.lineTo(0, rotStemY);
      ctx.stroke();

      // Rotate handle (Vermilion)
      ctx.fillStyle = '#E04F26';
      ctx.fillRect(-handleR, rotStemY - handleR, handleR * 2, handleR * 2);
      ctx.strokeStyle = '#EAE6DF';
      ctx.lineWidth = Math.max(1.5, lineW * 0.8);
      ctx.strokeRect(-handleR, rotStemY - handleR, handleR * 2, handleR * 2);

      // Resize handle (Raw Brass)
      ctx.fillStyle = '#C8A96A';
      ctx.fillRect(boxW / 2 - handleR, boxH / 2 - handleR, handleR * 2, handleR * 2);
      ctx.strokeStyle = '#141413';
      ctx.strokeRect(boxW / 2 - handleR, boxH / 2 - handleR, handleR * 2, handleR * 2);
    }

    ctx.restore();
  }

  // 14. Smart Guides & Live Position Indicator (never in exports unless explicitly requested)
  if ((!forExport || doc.smartGuides.showInExport) && activeGuides.length > 0) {
    ctx.save();
    ctx.strokeStyle = '#C8A96A';
    ctx.lineWidth = Math.max(1.5, w * 0.002);
    ctx.setLineDash([6, 6]);
    for (const g of activeGuides) {
      if (g.orientation === 'v') {
        const x = g.position * w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      } else {
        const y = g.position * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (!forExport && dragPositionLabel) {
    ctx.save();
    const fontPx = Math.max(13, Math.round(w * 0.016));
    ctx.font = `500 ${fontPx}px 'IBM Plex Mono', monospace`;
    const tw = ctx.measureText(dragPositionLabel).width;
    const pad = Math.round(fontPx * 0.55);
    ctx.fillStyle = 'rgba(20, 20, 19, 0.94)';
    ctx.strokeStyle = 'rgba(200, 169, 106, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, 14, tw + pad * 2, fontPx + pad * 1.4, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EAE6DF';
    ctx.textBaseline = 'middle';
    ctx.fillText(dragPositionLabel, 14 + pad, 14 + (fontPx + pad * 1.4) / 2);
    ctx.restore();
  }
}

/**
 * Draw live RGB histogram onto the small inspector histogram canvas.
 */
export function drawHistogramCanvas(sourceCanvas: HTMLCanvasElement, histCanvas: HTMLCanvasElement): void {
  if (!sourceCanvas.width || !sourceCanvas.height) return;
  const hCtx = histCanvas.getContext('2d');
  if (!hCtx) return;
  const w = histCanvas.width;
  const h = histCanvas.height;
  hCtx.clearRect(0, 0, w, h);

  const sampleW = 128;
  const sampleH = Math.max(32, Math.round((sourceCanvas.height / sourceCanvas.width) * sampleW));
  const tmp = document.createElement('canvas');
  tmp.width = sampleW;
  tmp.height = sampleH;
  const tCtx = tmp.getContext('2d')!;
  tCtx.drawImage(sourceCanvas, 0, 0, sampleW, sampleH);
  const data = tCtx.getImageData(0, 0, sampleW, sampleH).data;

  const rHist = new Uint32Array(256);
  const gHist = new Uint32Array(256);
  const bHist = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 10) continue;
    rHist[data[i]]++;
    gHist[data[i + 1]]++;
    bHist[data[i + 2]]++;
  }

  let maxVal = 1;
  for (let i = 3; i < 253; i++) {
    if (rHist[i] > maxVal) maxVal = rHist[i];
    if (gHist[i] > maxVal) maxVal = gHist[i];
    if (bHist[i] > maxVal) maxVal = bHist[i];
  }

  hCtx.globalCompositeOperation = 'screen';
  const drawCh = (hist: Uint32Array, fill: string) => {
    hCtx.fillStyle = fill;
    hCtx.beginPath();
    hCtx.moveTo(0, h);
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * w;
      const barH = Math.min(h, (hist[i] / maxVal) * h * 0.9);
      hCtx.lineTo(x, h - barH);
    }
    hCtx.lineTo(w, h);
    hCtx.closePath();
    hCtx.fill();
  };

  drawCh(rHist, 'rgba(224, 79, 38, 0.58)');
  drawCh(gHist, 'rgba(130, 166, 128, 0.52)');
  drawCh(bHist, 'rgba(116, 150, 178, 0.58)');
  hCtx.globalCompositeOperation = 'source-over';
}
