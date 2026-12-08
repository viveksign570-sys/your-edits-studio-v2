import type {
  ActiveGuideLine,
  CropHandle,
  CurvePoints,
  CurvesState,
  Rect,
  StudioLayer,
} from '../types/editor';

export interface Point2D {
  x: number;
  y: number;
}

export interface ViewportRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Convert client/screen coordinates to exact image pixel coordinates.
 * Works regardless of CSS zoom/pan transform because `canvasScreenRect`
 * reflects the live rendered bounding box of the transformed canvas.
 */
export function screenToImage(
  clientX: number,
  clientY: number,
  canvasScreenRect: ViewportRect,
  imageWidth: number,
  imageHeight: number
): Point2D {
  if (canvasScreenRect.width <= 0 || canvasScreenRect.height <= 0) {
    return { x: 0, y: 0 };
  }
  const x = ((clientX - canvasScreenRect.left) / canvasScreenRect.width) * imageWidth;
  const y = ((clientY - canvasScreenRect.top) / canvasScreenRect.height) * imageHeight;
  return { x, y };
}

/**
 * Convert image pixel coordinates back into stage-relative CSS coordinates
 * for rendering overlays (like the interactive 8-handle Crop Box).
 */
export function imageRectToStageRect(
  imgRect: Rect,
  imageWidth: number,
  imageHeight: number,
  canvasScreenRect: ViewportRect,
  stageScreenRect: ViewportRect
): Rect {
  if (imageWidth <= 0 || imageHeight <= 0) {
    return { x: 0, y: 0, w: 0, h: 0 };
  }
  const scaleX = canvasScreenRect.width / imageWidth;
  const scaleY = canvasScreenRect.height / imageHeight;
  return {
    x: canvasScreenRect.left - stageScreenRect.left + imgRect.x * scaleX,
    y: canvasScreenRect.top - stageScreenRect.top + imgRect.y * scaleY,
    w: imgRect.w * scaleX,
    h: imgRect.h * scaleY,
  };
}

/**
 * Clamp pan offsets so the user can freely reposition a cropped or zoomed image
 * in Move Mode without ever losing the image completely off-screen.
 */
export function clampPanOffset(
  panX: number,
  panY: number,
  stageWidth: number,
  stageHeight: number,
  renderedCanvasWidth: number,
  renderedCanvasHeight: number
): Point2D {
  const maxPanX = Math.max(stageWidth * 0.45, (renderedCanvasWidth + stageWidth) * 0.42);
  const maxPanY = Math.max(stageHeight * 0.45, (renderedCanvasHeight + stageHeight) * 0.42);
  return {
    x: Math.max(-maxPanX, Math.min(maxPanX, Math.round(panX))),
    y: Math.max(-maxPanY, Math.min(maxPanY, Math.round(panY))),
  };
}

/**
 * Parse an aspect ratio string ("free", "1:1", "16:9", "4:5", "3:2", or custom "W:H").
 * Returns null for freeform.
 */
export function parseAspectRatio(ratioStr: string): number | null {
  if (!ratioStr || ratioStr === 'free') return null;
  const parts = ratioStr.split(':').map(Number);
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1]) || parts[0] <= 0 || parts[1] <= 0) {
    return null;
  }
  return parts[0] / parts[1];
}

/**
 * Build a centered default crop rectangle inside (imgW, imgH) that respects an aspect ratio.
 */
export function createDefaultCropRect(imgW: number, imgH: number, ratioStr: string): Rect {
  const ratio = parseAspectRatio(ratioStr);
  const margin = 0.08;
  const maxW = imgW * (1 - margin * 2);
  const maxH = imgH * (1 - margin * 2);

  if (!ratio) {
    return {
      x: Math.round(imgW * margin),
      y: Math.round(imgH * margin),
      w: Math.max(20, Math.round(maxW)),
      h: Math.max(20, Math.round(maxH)),
    };
  }

  let w = maxW;
  let h = w / ratio;
  if (h > maxH) {
    h = maxH;
    w = h * ratio;
  }

  return {
    x: Math.round((imgW - w) / 2),
    y: Math.round((imgH - h) / 2),
    w: Math.max(20, Math.round(w)),
    h: Math.max(20, Math.round(h)),
  };
}

/**
 * Compute a clamped crop rectangle when dragging from `start` to `current` inside (imgW, imgH).
 */
export function computeConstrainedCropRect(
  start: Point2D,
  current: Point2D,
  imgW: number,
  imgH: number,
  ratioStr: string
): Rect {
  const sx = Math.max(0, Math.min(imgW, start.x));
  const sy = Math.max(0, Math.min(imgH, start.y));
  const cx = Math.max(0, Math.min(imgW, current.x));
  const cy = Math.max(0, Math.min(imgH, current.y));

  const dx = cx - sx;
  const dy = cy - sy;
  let w = Math.abs(dx);
  let h = Math.abs(dy);

  const ratio = parseAspectRatio(ratioStr);
  if (ratio) {
    if (w / Math.max(1, h) > ratio) {
      w = h * ratio;
    } else {
      h = w / ratio;
    }
  }

  const x = dx >= 0 ? sx : sx - w;
  const y = dy >= 0 ? sy : sy - h;

  const clampedX = Math.max(0, Math.min(imgW - 10, x));
  const clampedY = Math.max(0, Math.min(imgH - 10, y));
  let clampedW = Math.min(imgW - clampedX, Math.max(10, w));
  let clampedH = Math.min(imgH - clampedY, Math.max(10, h));

  if (ratio) {
    if (clampedW / Math.max(1, clampedH) > ratio) {
      clampedW = clampedH * ratio;
    } else {
      clampedH = clampedW / ratio;
    }
  }

  return {
    x: Math.round(clampedX),
    y: Math.round(clampedY),
    w: Math.max(10, Math.round(clampedW)),
    h: Math.max(10, Math.round(clampedH)),
  };
}

/**
 * Resize or move an existing crop rectangle via any of the 8 resize handles or interior drag.
 */
export function updateCropRectByHandle(
  initial: Rect,
  handle: CropHandle,
  deltaX: number,
  deltaY: number,
  imgW: number,
  imgH: number,
  ratioStr: string
): Rect {
  const minSize = 24;

  if (handle === 'move') {
    const nx = Math.max(0, Math.min(imgW - initial.w, initial.x + deltaX));
    const ny = Math.max(0, Math.min(imgH - initial.h, initial.y + deltaY));
    return {
      x: Math.round(nx),
      y: Math.round(ny),
      w: Math.round(initial.w),
      h: Math.round(initial.h),
    };
  }

  let left = initial.x;
  let top = initial.y;
  let right = initial.x + initial.w;
  let bottom = initial.y + initial.h;

  if (handle.includes('w')) left = Math.max(0, Math.min(right - minSize, initial.x + deltaX));
  if (handle.includes('e')) right = Math.min(imgW, Math.max(left + minSize, initial.x + initial.w + deltaX));
  if (handle.includes('n')) top = Math.max(0, Math.min(bottom - minSize, initial.y + deltaY));
  if (handle.includes('s')) bottom = Math.min(imgH, Math.max(top + minSize, initial.y + initial.h + deltaY));

  let w = right - left;
  let h = bottom - top;

  const ratio = parseAspectRatio(ratioStr);
  if (ratio) {
    if (handle === 'n' || handle === 's') {
      const cx = (left + right) / 2;
      w = Math.min(imgW, h * ratio);
      h = w / ratio;
      left = Math.max(0, Math.min(imgW - w, cx - w / 2));
      if (handle === 'n') top = bottom - h;
    } else if (handle === 'e' || handle === 'w') {
      const cy = (top + bottom) / 2;
      h = Math.min(imgH, w / ratio);
      w = h * ratio;
      top = Math.max(0, Math.min(imgH - h, cy - h / 2));
      if (handle === 'w') left = right - w;
    } else {
      // Corner handle
      if (w / Math.max(1, h) > ratio) {
        w = h * ratio;
      } else {
        h = w / ratio;
      }
      if (handle.includes('w')) left = right - w;
      if (handle.includes('n')) top = bottom - h;
    }

    if (left < 0) {
      left = 0;
      w = Math.min(w, imgW);
      h = w / ratio;
    }
    if (top < 0) {
      top = 0;
      h = Math.min(h, imgH);
      w = h * ratio;
    }
    if (left + w > imgW) {
      w = imgW - left;
      h = w / ratio;
    }
    if (top + h > imgH) {
      h = imgH - top;
      w = h * ratio;
    }
  }

  return {
    x: Math.max(0, Math.round(left)),
    y: Math.max(0, Math.round(top)),
    w: Math.max(minSize, Math.round(w)),
    h: Math.max(minSize, Math.round(h)),
  };
}

/**
 * Remap all overlay layers when an image is cropped so text, emojis, stickers,
 * shapes, and watermarks stay accurately aligned on the cropped image.
 */
export function remapLayersAfterCrop(
  layers: StudioLayer[],
  oldW: number,
  oldH: number,
  cropRect: Rect
): StudioLayer[] {
  if (cropRect.w <= 0 || cropRect.h <= 0 || oldW <= 0 || oldH <= 0) return layers;
  return layers.map((layer) => {
    if (layer.type === 'meme' || layer.type === 'watermark') {
      return { ...layer };
    }
    const oldPxX = layer.x * oldW;
    const oldPxY = layer.y * oldH;
    const newX = (oldPxX - cropRect.x) / cropRect.w;
    const newY = (oldPxY - cropRect.y) / cropRect.h;
    return {
      ...layer,
      x: Math.max(0.02, Math.min(0.98, newX)),
      y: Math.max(0.02, Math.min(0.98, newY)),
    };
  });
}

/**
 * Remap layer positions and angles after rotating the canvas 90° CW (+90) or 90° CCW (-90 / +270).
 */
export function remapLayersAfterRotate(layers: StudioLayer[], deltaDeg: 90 | 270): StudioLayer[] {
  return layers.map((layer) => {
    if (layer.type === 'meme' || layer.type === 'watermark') return { ...layer };
    if (deltaDeg === 90) {
      return {
        ...layer,
        x: 1 - layer.y,
        y: layer.x,
        rotation: ((layer.rotation || 0) + 90 + 360) % 360,
      };
    }
    return {
      ...layer,
      x: layer.y,
      y: 1 - layer.x,
      rotation: ((layer.rotation || 0) - 90 + 360) % 360,
    };
  });
}

/**
 * Remap layer positions after horizontal or vertical flip.
 */
export function remapLayersAfterFlip(layers: StudioLayer[], axis: 'h' | 'v'): StudioLayer[] {
  return layers.map((layer) => {
    if (layer.type === 'meme' || layer.type === 'watermark') return { ...layer };
    if (axis === 'h') {
      return { ...layer, x: 1 - layer.x, rotation: -(layer.rotation || 0) };
    }
    return { ...layer, y: 1 - layer.y, rotation: -(layer.rotation || 0) };
  });
}

/**
 * Compute Smart Guides & Snap-to-Grid alignment for a dragged layer.
 */
export function computeSmartGuides(
  rawX: number,
  rawY: number,
  draggedId: string,
  allLayers: StudioLayer[],
  options: {
    guidesEnabled: boolean;
    snapToGrid: boolean;
    gridSize: number;
    threshold?: number;
  }
): { x: number; y: number; guides: ActiveGuideLine[] } {
  const clampedX = Math.max(0.02, Math.min(0.98, rawX));
  const clampedY = Math.max(0.02, Math.min(0.98, rawY));
  const threshold = options.threshold ?? 0.018;

  let snappedX = clampedX;
  let snappedY = clampedY;
  const guides: ActiveGuideLine[] = [];

  if (!options.guidesEnabled && !options.snapToGrid) {
    return { x: snappedX, y: snappedY, guides };
  }

  const candidateX: Array<{ pos: number; label: string }> = [];
  const candidateY: Array<{ pos: number; label: string }> = [];

  if (options.guidesEnabled) {
    candidateX.push(
      { pos: 0.5, label: 'Center X' },
      { pos: 0.06, label: 'Left Margin' },
      { pos: 0.94, label: 'Right Margin' }
    );
    candidateY.push(
      { pos: 0.5, label: 'Center Y' },
      { pos: 0.06, label: 'Top Margin' },
      { pos: 0.94, label: 'Bottom Margin' }
    );

    // Layer-to-layer alignment & equal spacing
    const peers = allLayers.filter(
      (l) => l.id !== draggedId && l.visible && l.type !== 'meme' && l.type !== 'watermark'
    );
    for (const peer of peers) {
      candidateX.push({ pos: peer.x, label: 'Align Layer' });
      candidateY.push({ pos: peer.y, label: 'Align Layer' });
    }
    // Equal spacing midpoint between pairs of peers
    if (peers.length >= 2) {
      const sortedX = [...peers].sort((a, b) => a.x - b.x);
      const sortedY = [...peers].sort((a, b) => a.y - b.y);
      for (let i = 0; i < sortedX.length - 1; i++) {
        candidateX.push({
          pos: (sortedX[i].x + sortedX[i + 1].x) / 2,
          label: 'Equal Spacing',
        });
      }
      for (let i = 0; i < sortedY.length - 1; i++) {
        candidateY.push({
          pos: (sortedY[i].y + sortedY[i + 1].y) / 2,
          label: 'Equal Spacing',
        });
      }
    }
  }

  if (options.snapToGrid && options.gridSize >= 1) {
    for (let i = 1; i < options.gridSize; i++) {
      const p = i / options.gridSize;
      candidateX.push({ pos: p, label: `Grid ${i}/${options.gridSize}` });
      candidateY.push({ pos: p, label: `Grid ${i}/${options.gridSize}` });
    }
  }

  let bestDistX = threshold;
  let bestGuideX: ActiveGuideLine | null = null;
  for (const cand of candidateX) {
    const d = Math.abs(clampedX - cand.pos);
    if (d < bestDistX) {
      bestDistX = d;
      snappedX = cand.pos;
      bestGuideX = { orientation: 'v', position: cand.pos, label: cand.label };
    }
  }

  let bestDistY = threshold;
  let bestGuideY: ActiveGuideLine | null = null;
  for (const cand of candidateY) {
    const d = Math.abs(clampedY - cand.pos);
    if (d < bestDistY) {
      bestDistY = d;
      snappedY = cand.pos;
      bestGuideY = { orientation: 'h', position: cand.pos, label: cand.label };
    }
  }

  if (bestGuideX) guides.push(bestGuideX);
  if (bestGuideY) guides.push(bestGuideY);

  return { x: snappedX, y: snappedY, guides };
}

/**
 * Catmull-Rom spline LUT builder for RGB Tone Curves (Shadows 25%, Midtones 50%, Highlights 75%).
 */
export function buildCurveLUT(curveObj: CurvePoints): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256);
  const pts = [
    { x: 0, y: 0 },
    { x: 64, y: Math.max(0, Math.min(255, 64 + curveObj.s)) },
    { x: 128, y: Math.max(0, Math.min(255, 128 + curveObj.m)) },
    { x: 192, y: Math.max(0, Math.min(255, 192 + curveObj.h)) },
    { x: 255, y: 255 },
  ];

  for (let seg = 0; seg < pts.length - 1; seg++) {
    const p0 = pts[Math.max(0, seg - 1)];
    const p1 = pts[seg];
    const p2 = pts[seg + 1];
    const p3 = pts[Math.min(pts.length - 1, seg + 2)];

    for (let x = p1.x; x <= p2.x; x++) {
      const t = (x - p1.x) / (p2.x - p1.x);
      const t2 = t * t;
      const t3 = t2 * t;
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      lut[x] = Math.max(0, Math.min(255, Math.round(y)));
    }
  }
  return lut;
}

export function hasActiveCurves(curves: CurvesState): boolean {
  return (
    curves.rgb.s !== 0 || curves.rgb.m !== 0 || curves.rgb.h !== 0 ||
    curves.r.s !== 0 || curves.r.m !== 0 || curves.r.h !== 0 ||
    curves.g.s !== 0 || curves.g.m !== 0 || curves.g.h !== 0 ||
    curves.b.s !== 0 || curves.b.m !== 0 || curves.b.h !== 0
  );
}

/**
 * Extract emoji grapheme clusters from clipboard or text input safely.
 */
export function extractEmojis(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const emojiRegex = /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu;
  const matches = trimmed.match(emojiRegex);
  return matches ? matches.slice(0, 24) : [];
}

/**
 * Local heuristic photo quality evaluation based on real pixel luminance, contrast, and saturation.
 */
export interface PhotoHeuristicResult {
  score: number;
  avgLum: number;
  stdContrast: number;
  avgSat: number;
  notes: string[];
  tips: string[];
}

export function evaluatePhotoHeuristics(
  rgbaData: Uint8ClampedArray,
  context: { blur: number; filter: string; hasCurves: boolean; sharpen: number }
): PhotoHeuristicResult {
  const totalPixels = Math.max(1, rgbaData.length / 4);
  let lumSum = 0;
  let lumSqSum = 0;
  let satSum = 0;

  for (let i = 0; i < rgbaData.length; i += 4) {
    const r = rgbaData[i];
    const g = rgbaData[i + 1];
    const b = rgbaData[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lumSum += lum;
    lumSqSum += lum * lum;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    satSum += max === 0 ? 0 : (max - min) / max;
  }

  const avgLum = lumSum / totalPixels;
  const stdContrast = Math.sqrt(Math.max(0, lumSqSum / totalPixels - avgLum * avgLum));
  const avgSat = (satSum / totalPixels) * 100;

  let score = 8.4;
  const notes: string[] = [];
  const tips: string[] = [];

  if (avgLum < 65) {
    score -= 1.2;
    notes.push(`Low average luminance (${Math.round(avgLum)}/255: underexposed)`);
    tips.push('Raise Exposure (+10 to +20) or Brightness (115%–125%), or lift Shadows.');
  } else if (avgLum > 205) {
    score -= 1.2;
    notes.push(`High average luminance (${Math.round(avgLum)}/255: bright highlights)`);
    tips.push('Lower Highlights or Exposure slightly to recover bright sky/skin details.');
  } else {
    score += 0.4;
    notes.push(`Balanced overall exposure (mean luminance ${Math.round(avgLum)}/255)`);
  }

  if (stdContrast < 35) {
    score -= 0.9;
    notes.push(`Narrow tonal spread (contrast σ=${Math.round(stdContrast)})`);
    tips.push('Increase Contrast to 112%–125% or apply a gentle S-curve in RGB Curves.');
  } else if (stdContrast > 85) {
    score -= 0.6;
    notes.push(`High contrast spread (σ=${Math.round(stdContrast)})`);
    tips.push('Soften Contrast slightly and lift Shadows for smoother midtone transitions.');
  } else {
    score += 0.4;
    notes.push(`Healthy tonal dynamic range (σ=${Math.round(stdContrast)})`);
  }

  const isMonochrome = context.filter === 'bw' || context.filter === 'noir';
  if (!isMonochrome) {
    if (avgSat > 68) {
      score -= 0.7;
      notes.push(`High color saturation (${Math.round(avgSat)}%)`);
      tips.push('Reduce Saturation to 90%–95% to prevent color clipping.');
    } else if (avgSat < 14) {
      score -= 0.5;
      notes.push(`Muted color intensity (${Math.round(avgSat)}%)`);
      tips.push('Boost Saturation (+10–15%) or try the Warm / Cinematic filter preset.');
    } else {
      score += 0.3;
      notes.push(`Natural color saturation (${Math.round(avgSat)}%)`);
    }
  }

  if (context.blur > 2) {
    score -= 0.9;
    notes.push(`Global blur (${context.blur}px) softens fine detail`);
    tips.push('Use the selective Blur Brush instead of global blur to keep subjects crisp.');
  }
  if (context.hasCurves) score += 0.2;
  if (context.sharpen >= 10 && context.sharpen <= 45) score += 0.2;

  return {
    score: Math.max(3.5, Math.min(9.8, Number(score.toFixed(1)))),
    avgLum: Math.round(avgLum),
    stdContrast: Math.round(stdContrast),
    avgSat: Math.round(avgSat),
    notes,
    tips,
  };
}
