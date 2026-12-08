/**
 * Genuine 100% local in-browser background removal engine.
 * Processes pixels directly on the user's device without uploading photos to any external server.
 * Supports:
 * 1. Auto-Edge Flood-Fill Segmentation: samples perimeter backdrop colors & removes contiguous background
 *    regions from image edges with soft edge feathering.
 * 2. Picked Color Keying: removes regions matching a user-clicked background color globally or from edges.
 */

export interface BgRemovalResult {
  alphaCanvas: HTMLCanvasElement;
  removedPercent: number;
}

function colorDistance(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  // Weighted Euclidean distance tuned to human visual perception
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114) * 1.732;
}

/**
 * Sample dominant perimeter color from border pixels for auto-edge background removal.
 */
export function sampleBorderBackgroundColor(sourceCanvas: HTMLCanvasElement): [number, number, number] {
  const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true })!;
  const { width: w, height: h } = sourceCanvas;
  const data = ctx.getImageData(0, 0, w, h).data;

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  const step = Math.max(1, Math.floor(Math.min(w, h) / 60));

  for (let x = 0; x < w; x += step) {
    for (const y of [0, 1, h - 2, h - 1]) {
      const clampedY = Math.max(0, Math.min(h - 1, y));
      const idx = (clampedY * w + x) * 4;
      rSum += data[idx];
      gSum += data[idx + 1];
      bSum += data[idx + 2];
      count++;
    }
  }
  for (let y = 0; y < h; y += step) {
    for (const x of [0, 1, w - 2, w - 1]) {
      const clampedX = Math.max(0, Math.min(w - 1, x));
      const idx = (y * w + clampedX) * 4;
      rSum += data[idx];
      gSum += data[idx + 1];
      bSum += data[idx + 2];
      count++;
    }
  }

  if (count === 0) return [255, 255, 255];
  return [Math.round(rSum / count), Math.round(gSum / count), Math.round(bSum / count)];
}

/**
 * Computes an alpha mask canvas (opaque white = keep foreground, transparent = remove background).
 */
export function computeLocalBackgroundMask(
  sourceCanvas: HTMLCanvasElement,
  options: {
    mode: 'auto-edge' | 'color-pick';
    targetColor: [number, number, number];
    tolerance: number; // 5..120
    feather: number; // 0..24
  }
): BgRemovalResult {
  const origW = sourceCanvas.width;
  const origH = sourceCanvas.height;

  // Work at a fast processing scale (up to 900px) then smoothly upscale mask to full canvas size
  const maxProc = 900;
  const scale = Math.min(1, maxProc / Math.max(origW, origH));
  const w = Math.max(16, Math.round(origW * scale));
  const h = Math.max(16, Math.round(origH * scale));

  const proc = document.createElement('canvas');
  proc.width = w;
  proc.height = h;
  const pCtx = proc.getContext('2d', { willReadFrequently: true })!;
  pCtx.drawImage(sourceCanvas, 0, 0, w, h);

  const imgData = pCtx.getImageData(0, 0, w, h);
  const src = imgData.data;

  const [tr, tg, tb] =
    options.mode === 'auto-edge' ? sampleBorderBackgroundColor(proc) : options.targetColor;

  const tol = Math.max(5, options.tolerance);
  const softBand = Math.max(8, tol * 0.35);
  const alphaMap = new Uint8ClampedArray(w * h);
  alphaMap.fill(255);

  let removedCount = 0;

  if (options.mode === 'auto-edge') {
    // Edge-seeded BFS flood fill with local color continuity + border reference check
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const enqueueIfBg = (x: number, y: number, refR: number, refG: number, refB: number) => {
      const p = y * w + x;
      if (visited[p]) return;
      const idx = p * 4;
      const dTarget = colorDistance(src[idx], src[idx + 1], src[idx + 2], tr, tg, tb);
      const dLocal = colorDistance(src[idx], src[idx + 1], src[idx + 2], refR, refG, refB);
      if (dTarget <= tol * 1.15 || (dTarget <= tol * 1.55 && dLocal <= tol * 0.48)) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    };

    // Seed all 4 edges
    for (let x = 0; x < w; x++) {
      enqueueIfBg(x, 0, tr, tg, tb);
      enqueueIfBg(x, h - 1, tr, tg, tb);
    }
    for (let y = 0; y < h; y++) {
      enqueueIfBg(0, y, tr, tg, tb);
      enqueueIfBg(w - 1, y, tr, tg, tb);
    }

    while (head < tail) {
      const p = queue[head++];
      alphaMap[p] = 0;
      removedCount++;

      const x = p % w;
      const y = (p - x) / w;
      const idx = p * 4;
      const cr = src[idx];
      const cg = src[idx + 1];
      const cb = src[idx + 2];

      if (x > 0) enqueueIfBg(x - 1, y, cr, cg, cb);
      if (x < w - 1) enqueueIfBg(x + 1, y, cr, cg, cb);
      if (y > 0) enqueueIfBg(x, y - 1, cr, cg, cb);
      if (y < h - 1) enqueueIfBg(x, y + 1, cr, cg, cb);
    }

    // Soft transition along foreground boundary pixels
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (alphaMap[p] === 255) {
          const touchesBg =
            alphaMap[p - 1] === 0 ||
            alphaMap[p + 1] === 0 ||
            alphaMap[p - w] === 0 ||
            alphaMap[p + w] === 0;
          if (touchesBg) {
            const idx = p * 4;
            const d = colorDistance(src[idx], src[idx + 1], src[idx + 2], tr, tg, tb);
            if (d < tol + softBand) {
              const t = Math.max(0, Math.min(1, (d - tol * 0.75) / softBand));
              alphaMap[p] = Math.round(t * 255);
            }
          }
        }
      }
    }
  } else {
    // Global picked-color keying with smooth transition band
    for (let p = 0; p < w * h; p++) {
      const idx = p * 4;
      const d = colorDistance(src[idx], src[idx + 1], src[idx + 2], tr, tg, tb);
      if (d <= tol) {
        alphaMap[p] = 0;
        removedCount++;
      } else if (d < tol + softBand) {
        alphaMap[p] = Math.round(((d - tol) / softBand) * 255);
      }
    }
  }

  // Write alpha mask into small canvas
  const smallMask = document.createElement('canvas');
  smallMask.width = w;
  smallMask.height = h;
  const smCtx = smallMask.getContext('2d')!;
  const maskData = smCtx.createImageData(w, h);
  for (let p = 0; p < w * h; p++) {
    const idx = p * 4;
    maskData.data[idx] = 255;
    maskData.data[idx + 1] = 255;
    maskData.data[idx + 2] = 255;
    maskData.data[idx + 3] = alphaMap[p];
  }
  smCtx.putImageData(maskData, 0, 0);

  // Upscale & apply optional smooth edge feathering onto full-resolution alpha mask canvas
  const fullMask = document.createElement('canvas');
  fullMask.width = origW;
  fullMask.height = origH;
  const fmCtx = fullMask.getContext('2d')!;
  fmCtx.imageSmoothingEnabled = true;
  fmCtx.imageSmoothingQuality = 'high';
  if (options.feather > 0) {
    fmCtx.filter = `blur(${options.feather * 0.5}px)`;
  }
  fmCtx.drawImage(smallMask, 0, 0, origW, origH);
  fmCtx.filter = 'none';

  return {
    alphaCanvas: fullMask,
    removedPercent: Math.round((removedCount / (w * h)) * 100),
  };
}
