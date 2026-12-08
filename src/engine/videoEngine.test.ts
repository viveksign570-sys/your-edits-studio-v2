import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChromaKeyCutout,
  buildVideoCssFilter,
  computeKenBurnsTransform,
  computeWaveformPeaksFromChannelData,
  DEFAULT_VIDEO_GRADE,
  getTotalTimelineDuration,
  hitTestMosaicBox,
  hitTestOverlay,
  insertFreezeFrame,
  resolveTimelinePlayback,
  splitSegmentsAt,
  VIDEO_FX_PRESETS,
} from './videoEngine';
import type { VideoOverlayItem, VideoSegment } from '../types/video';

test('VIDEO_FX_PRESETS provides at least 35 distinct visual FX presets', () => {
  assert.ok(VIDEO_FX_PRESETS.length >= 35, `Expected >= 35 FX presets, got ${VIDEO_FX_PRESETS.length}`);
  const ids = new Set(VIDEO_FX_PRESETS.map((p) => p.id));
  assert.equal(ids.size, VIDEO_FX_PRESETS.length);
});

test('splitSegmentsAt splits a clip cleanly at the playhead timestamp', () => {
  const initial: VideoSegment[] = [{ id: 'main', start: 0, end: 10, label: 'Main Clip' }];
  const split = splitSegmentsAt(initial, 4.2);
  assert.equal(split.length, 2);
  assert.equal(split[0].start, 0);
  assert.equal(split[0].end, 4.2);
  assert.equal(split[1].start, 4.2);
  assert.equal(split[1].end, 10);
});

test('insertFreezeFrame inserts a 2.5s freeze hold and resolves frozen sourceTime accurately', () => {
  const initial: VideoSegment[] = [{ id: 'main', start: 0, end: 10, label: 'Main Clip' }];
  const withFreeze = insertFreezeFrame(initial, 3.0, 2.5);
  assert.equal(withFreeze.length, 3);
  assert.equal(getTotalTimelineDuration(withFreeze, 10), 12.5);

  // Inside freeze window (3.0 -> 5.5)
  const duringFreeze = resolveTimelinePlayback(4.2, withFreeze, false, 0, 10);
  assert.equal(duringFreeze.isFrozen, true);
  assert.equal(duringFreeze.sourceTime, 3.0);

  // After freeze window (6.5 virtual -> 4.0 source)
  const afterFreeze = resolveTimelinePlayback(6.5, withFreeze, false, 0, 10);
  assert.equal(afterFreeze.isFrozen, false);
  assert.equal(Number(afterFreeze.sourceTime.toFixed(1)), 4.0);
});

test('resolveTimelinePlayback reverses playback direction when reverse mode is enabled', () => {
  const initial: VideoSegment[] = [{ id: 'main', start: 0, end: 10, label: 'Main Clip' }];
  const atStart = resolveTimelinePlayback(1.5, initial, true, 0, 10);
  assert.equal(Number(atStart.sourceTime.toFixed(1)), 8.5);
  const atEnd = resolveTimelinePlayback(9.0, initial, true, 0, 10);
  assert.equal(Number(atEnd.sourceTime.toFixed(1)), 1.0);
});

test('computeKenBurnsTransform smoothly scales from 1.0 to 1.16 when enabled', () => {
  assert.equal(computeKenBurnsTransform(0.5, false).scale, 1);
  const start = computeKenBurnsTransform(0, true);
  const end = computeKenBurnsTransform(1, true);
  assert.equal(start.scale, 1);
  assert.equal(end.scale, 1.16);
});

test('buildVideoCssFilter boosts sliders when AI Edit auto-enhance is enabled', () => {
  const plain = buildVideoCssFilter(DEFAULT_VIDEO_GRADE, VIDEO_FX_PRESETS[0], false);
  assert.equal(plain, 'none');
  const enhanced = buildVideoCssFilter(DEFAULT_VIDEO_GRADE, VIDEO_FX_PRESETS[0], true);
  assert.ok(enhanced.includes('brightness(1.06)'));
  assert.ok(enhanced.includes('contrast(1.14)'));
  assert.ok(enhanced.includes('saturate(1.16)'));
});

test('computeWaveformPeaksFromChannelData normalizes audio PCM data into bounded bar peaks', () => {
  const samples = new Float32Array(256);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.sin(i * 0.25) * (i < 128 ? 0.25 : 0.95);
  }
  const peaks = computeWaveformPeaksFromChannelData(samples, 16);
  assert.equal(peaks.length, 16);
  assert.ok(peaks.every((p) => p >= 0.08 && p <= 1));
  assert.ok(peaks[12] > peaks[2]);
});

test('hitTestOverlay and hitTestMosaicBox detect normalized canvas hits accurately', () => {
  const overlays: VideoOverlayItem[] = [
    {
      id: 'ov1',
      kind: 'emoji',
      content: '🔥',
      label: 'Fire',
      x: 0.5,
      y: 0.5,
      scale: 1,
      rotation: 0,
      start: 0,
      end: 10,
    },
  ];
  assert.equal(hitTestOverlay(overlays, 0.51, 0.49, 2)?.id, 'ov1');
  assert.equal(hitTestOverlay(overlays, 0.1, 0.1, 2), null);
  assert.equal(hitTestOverlay(overlays, 0.5, 0.5, 12), null);

  const mosaic = { enabled: true, x: 0.3, y: 0.4, w: 0.2, h: 0.2, blockSize: 16 };
  assert.equal(hitTestMosaicBox(mosaic, 0.32, 0.42), true);
  assert.equal(hitTestMosaicBox(mosaic, 0.8, 0.8), false);
});

test('applyChromaKeyCutout strips alpha on key-colored pixels while keeping subject pixels opaque', () => {
  // 2 pixels: pixel 0 = exact green (#00FF00), pixel 1 = red (#E04F26)
  const pixels = new Uint8ClampedArray([
    0, 255, 0, 255,
    224, 79, 38, 255,
  ]);
  const removed = applyChromaKeyCutout(pixels, '#00FF00', 45);
  assert.equal(removed, 1);
  assert.equal(pixels[3], 0);
  assert.equal(pixels[7], 255);
});
