import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCurveLUT,
  clampPanOffset,
  computeConstrainedCropRect,
  computeSmartGuides,
  createDefaultCropRect,
  evaluatePhotoHeuristics,
  extractEmojis,
  remapLayersAfterCrop,
  remapLayersAfterFlip,
  remapLayersAfterRotate,
  screenToImage,
  updateCropRectByHandle,
} from './geometry';
import type { StudioLayer } from '../types/editor';

test('screenToImage maps screen pointer to image pixels accurately under zoom and pan', () => {
  const pt = screenToImage(
    300,
    250,
    { left: 100, top: 50, width: 400, height: 400 },
    1600,
    1600
  );
  assert.equal(pt.x, 800);
  assert.equal(pt.y, 800);
});

test('clampPanOffset keeps cropped/zoomed image reachable inside stage bounds', () => {
  const clamped = clampPanOffset(5000, -5000, 1000, 700, 600, 400);
  assert.ok(clamped.x <= 700 && clamped.x > 0);
  assert.ok(clamped.y >= -500 && clamped.y < 0);
});

test('createDefaultCropRect respects 1:1 and 16:9 aspect ratios', () => {
  const sq = createDefaultCropRect(1600, 1000, '1:1');
  assert.equal(sq.w, sq.h);
  const wide = createDefaultCropRect(1000, 1000, '16:9');
  assert.ok(Math.abs(wide.w / wide.h - 16 / 9) < 0.05);
});

test('computeConstrainedCropRect enforces aspect ratio and image boundaries', () => {
  const r = computeConstrainedCropRect({ x: 100, y: 100 }, { x: 900, y: 400 }, 1000, 800, '1:1');
  assert.equal(r.w, r.h);
  assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 1000 && r.y + r.h <= 800);
});

test('updateCropRectByHandle moves and resizes crop box cleanly without escaping bounds', () => {
  const initial = { x: 100, y: 100, w: 400, h: 400 };
  const moved = updateCropRectByHandle(initial, 'move', 800, 50, 1000, 800, 'free');
  assert.equal(moved.x, 600);
  assert.equal(moved.y, 150);

  const resized = updateCropRectByHandle(initial, 'se', 100, 200, 1000, 800, '1:1');
  assert.equal(resized.w, resized.h);
  assert.ok(resized.w > initial.w);
});

test('remapLayersAfterCrop preserves layer alignment on cropped canvas', () => {
  const layers: StudioLayer[] = [
    {
      id: 'l1',
      type: 'text',
      name: 'Title',
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      x: 0.5,
      y: 0.5,
      rotation: 0,
      size: 60,
      text: 'Hello',
    },
  ];
  // Original 1000x1000, crop center 500x500 at (250, 250) -> center stays (0.5, 0.5)
  const remapped = remapLayersAfterCrop(layers, 1000, 1000, { x: 250, y: 250, w: 500, h: 500 });
  assert.equal(remapped[0].x, 0.5);
  assert.equal(remapped[0].y, 0.5);
});

test('remapLayersAfterRotate and remapLayersAfterFlip keep overlay coordinates synced', () => {
  const layers: StudioLayer[] = [
    {
      id: 'l2',
      type: 'emoji',
      name: 'Star',
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      x: 0.25,
      y: 0.75,
      rotation: 0,
      size: 64,
      text: '⭐',
    },
  ];
  const rot90 = remapLayersAfterRotate(layers, 90);
  assert.equal(rot90[0].x, 0.25);
  assert.equal(rot90[0].y, 0.25);
  assert.equal(rot90[0].rotation, 90);

  const flippedH = remapLayersAfterFlip(layers, 'h');
  assert.equal(flippedH[0].x, 0.75);
  assert.equal(flippedH[0].y, 0.75);
});

test('computeSmartGuides snaps near center and grid intersections', () => {
  const res = computeSmartGuides(0.506, 0.495, 'dragged', [], {
    guidesEnabled: true,
    snapToGrid: false,
    gridSize: 3,
  });
  assert.equal(res.x, 0.5);
  assert.equal(res.y, 0.5);
  assert.equal(res.guides.length, 2);

  const gridSnap = computeSmartGuides(0.33, 0.66, 'dragged', [], {
    guidesEnabled: false,
    snapToGrid: true,
    gridSize: 3,
  });
  assert.ok(Math.abs(gridSnap.x - 1 / 3) < 0.001);
  assert.ok(Math.abs(gridSnap.y - 2 / 3) < 0.001);
});

test('buildCurveLUT produces identity curve at zero offsets and lifts midtones when positive', () => {
  const identity = buildCurveLUT({ s: 0, m: 0, h: 0 });
  assert.equal(identity[0], 0);
  assert.equal(identity[128], 128);
  assert.equal(identity[255], 255);

  const lifted = buildCurveLUT({ s: 0, m: 30, h: 0 });
  assert.ok(lifted[128] > 150);
});

test('extractEmojis extracts single and multiple emojis from clipboard strings', () => {
  const found = extractEmojis('Hello 🔥✨😎 world ❤️');
  assert.deepEqual(found, ['🔥', '✨', '😎', '❤️']);
});

test('evaluatePhotoHeuristics computes deterministic pixel metrics and tips', () => {
  // Uniform dark pixels (RGB 30,30,30)
  const darkPixels = new Uint8ClampedArray(400);
  for (let i = 0; i < darkPixels.length; i += 4) {
    darkPixels[i] = 30;
    darkPixels[i + 1] = 30;
    darkPixels[i + 2] = 30;
    darkPixels[i + 3] = 255;
  }
  const result = evaluatePhotoHeuristics(darkPixels, {
    blur: 0,
    filter: 'none',
    hasCurves: false,
    sharpen: 0,
  });
  assert.equal(result.avgLum, 30);
  assert.ok(result.score < 7.5);
  assert.ok(result.tips.length >= 1);
});
