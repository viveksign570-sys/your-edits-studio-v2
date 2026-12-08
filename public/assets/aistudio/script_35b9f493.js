(() => {
  'use strict';

  // Helper selectors
  const $ = id => document.getElementById(id);
  const canvas = $('editorCanvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const stage = $('canvasStage');

  // Offscreen Buffers for Non-Destructive Pipeline & Masking
  const drawCanvas = document.createElement('canvas');
  const drawCtx = drawCanvas.getContext('2d', { willReadFrequently: true });
  const privacyCanvas = document.createElement('canvas');
  const privacyCtx = privacyCanvas.getContext('2d', { willReadFrequently: true });
  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  const editedLayerCanvas = document.createElement('canvas');
  const editedLayerCtx = editedLayerCanvas.getContext('2d', { willReadFrequently: true });

  // Application State
  const state = {
    image: null,
    source: null,
    original: null,
    fileName: 'Untitled Photo',
    brightness: 100,
    contrast: 100,
    saturation: 100,
    warmth: 0,
    vignette: 0,
    blur: 0,
    sharpen: 0,
    grain: 0,
    filter: 'none',
    frame: 'none',
    rotation: 0,
    flipH: false,
    flipV: false,
    zoom: 100,
    panX: 0,
    panY: 0,
    aspectRatio: 'free',
    cropMode: false,
    cropStart: null,
    cropRect: null,
    comparing: false,
    compareLocked: false,

    // RGB Tone Curves State (Shadows 25%, Midtones 50%, Highlights 75%)
    activeCurveChannel: 'rgb',
    curves: {
      rgb: { s: 0, m: 0, h: 0 },
      r: { s: 0, m: 0, h: 0 },
      g: { s: 0, m: 0, h: 0 },
      b: { s: 0, m: 0, h: 0 }
    },

    // Creative Gradient & Symmetry State
    gradient: 'none',
    gradientOpacity: 40,
    gradientBlend: 'overlay',
    symmetry: 'none',

    // Drawing & Privacy Brush State
    activeTab: 'adjust',
    brushMode: 'brush',
    brushSize: 14,
    brushOpacity: 100,
    brushColor: '#ffffff',
    isDrawing: false,
    lastPoint: null,

    privacyMode: 'pixelate',
    privacyBrushSize: 36,
    privacyBlockSize: 14,

    // Layer Masking State
    maskPaintMode: false,
    maskAction: 'hide',   // 'hide' | 'reveal'
    maskEdge: 'soft',     // 'soft' | 'hard'
    maskBrushSize: 40,
    hasMaskData: false,

    // Layer Management State
    layers: [],
    selectedLayerId: null,
    draggingLayerId: null,
    transformHandleMode: null, // 'resize' | 'rotate' | null
    transformStart: null,
    dragOffset: { x: 0, y: 0 },

    // Collage State
    collageLayout: '2v',
    collageImages: [null, null, null, null],
    collageSpacing: 12,

    // Writing Styles & Text Typography State
    writingCategory: 'handwriting',
    selectedFontName: 'Modern Sans Serif',
    selectedFontFamily: 'Sora, sans-serif',
    textBold: true,
    textItalic: false,
    textUnderline: false,
    textAlign: 'center',
    textLetterSpacing: 0,
    textLineHeight: 1.2,
    textShadowBlur: 6,
    textOutlineColor: '#000000',
    textOutlineWidth: 3,
    textBgColor: '#17151D',

    // Watermark & Meme State
    watermarkPos: 'bottom-right',
    watermarkOpacity: 60,

    // Preferences & Export State
    hapticEnabled: localStorage.getItem('ye_haptics') !== 'off',
    history: [],
    historyIndex: -1,
    exportMime: 'image/jpeg',
    exportQuality: 0.92,
    exportExt: 'jpg',
    exportWidth: 0,
    exportHeight: 0,
    exportRatioLocked: true,
    exportPngTransparent: false
  };

  let toastTimer, saveTimer, historyDebounce, exportDebounce, renderRafId = null;
  let noisePatternCanvas = null;
  let snapshotLoadToken = 0; // Guard against async Undo/Redo race conditions

  // Multi-touch Gesture Tracking
  const activePointers = new Map();
  let initialPinchDist = 0;
  let initialPinchZoom = 100;
  let initialPanCenter = null;
  let lastTapTime = 0;

  // ==========================================
  // BUFFER GEOMETRY HELPERS (CROP / ROTATE / FLIP SYNC)
  // ==========================================
  function transformOffscreenBuffer(bufCanvas, bufCtx, rotDelta, flipHorizontal, flipVertical) {
    if (bufCanvas.width <= 0 || bufCanvas.height <= 0) return;
    const oldW = bufCanvas.width;
    const oldH = bufCanvas.height;
    const temp = document.createElement('canvas');
    temp.width = oldW;
    temp.height = oldH;
    temp.getContext('2d').drawImage(bufCanvas, 0, 0);

    const swap = Math.abs(rotDelta) % 180 !== 0;
    const newW = swap ? oldH : oldW;
    const newH = swap ? oldW : oldH;

    bufCanvas.width = newW;
    bufCanvas.height = newH;
    bufCtx.save();
    bufCtx.clearRect(0, 0, newW, newH);
    bufCtx.translate(newW / 2, newH / 2);
    if (rotDelta) bufCtx.rotate((rotDelta * Math.PI) / 180);
    bufCtx.scale(flipHorizontal ? -1 : 1, flipVertical ? -1 : 1);
    bufCtx.drawImage(temp, -oldW / 2, -oldH / 2);
    bufCtx.restore();
  }

  function cropOffscreenBuffer(bufCanvas, bufCtx, rect) {
    if (bufCanvas.width <= 0 || bufCanvas.height <= 0) return;
    const temp = document.createElement('canvas');
    temp.width = Math.round(rect.w);
    temp.height = Math.round(rect.h);
    temp.getContext('2d').drawImage(
      bufCanvas,
      rect.x, rect.y, rect.w, rect.h,
      0, 0, temp.width, temp.height
    );
    bufCanvas.width = temp.width;
    bufCanvas.height = temp.height;
    bufCtx.clearRect(0, 0, temp.width, temp.height);
    bufCtx.drawImage(temp, 0, 0);
  }

  // ==========================================
  // HAPTICS & TOAST NOTIFICATIONS
  // ==========================================
  function haptic(ms = 12) {
    if (state.hapticEnabled && navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  function toast(message) {
    const el = $('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  // ==========================================
  // INDEXEDDB + LOCALSTORAGE AUTOSAVE ENGINE
  // ==========================================
  const DB_NAME = 'YourEditsStudioDB';
  const STORE_NAME = 'projects';

  function openStudioDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = e => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = e => resolve(e.target.result);
      req.onerror = e => reject(e.target.error);
    });
  }

  async function dbSaveProject(key, value) {
    const db = await openStudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = e => reject(e.target.error);
    });
  }

  async function dbLoadProject(key) {
    const db = await openStudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = e => resolve(e.target.result);
      req.onerror = e => reject(e.target.error);
    });
  }

  async function dbDeleteProject(key) {
    try {
      const db = await openStudioDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
    } catch (_) {}
  }

  // ==========================================
  // IMAGE HELPERS & MEMORY-EFFICIENT HISTORY
  // ==========================================
  function getBaseImageDataUrl(img) {
    if (!img) return null;
    if (img.src && img.src.startsWith('data:')) return img.src;
    const temp = document.createElement('canvas');
    temp.width = img.naturalWidth || img.width;
    temp.height = img.naturalHeight || img.height;
    temp.getContext('2d').drawImage(img, 0, 0);
    return temp.toDataURL('image/jpeg', 0.92);
  }

  function snapshot() {
    return {
      imageRef: state.image,
      sourceRef: state.source,
      fileName: state.fileName,
      brightness: state.brightness,
      contrast: state.contrast,
      saturation: state.saturation,
      warmth: state.warmth,
      vignette: state.vignette,
      blur: state.blur,
      sharpen: state.sharpen,
      grain: state.grain,
      filter: state.filter,
      frame: state.frame,
      rotation: state.rotation,
      flipH: state.flipH,
      flipV: state.flipV,
      gradient: state.gradient,
      gradientOpacity: state.gradientOpacity,
      gradientBlend: state.gradientBlend,
      symmetry: state.symmetry,
      curves: JSON.parse(JSON.stringify(state.curves)),
      layers: JSON.parse(JSON.stringify(state.layers)),
      hasMaskData: state.hasMaskData,
      drawData: drawCanvas.width > 0 ? drawCanvas.toDataURL('image/png') : null,
      privacyData: privacyCanvas.width > 0 ? privacyCanvas.toDataURL('image/png') : null,
      maskData: state.hasMaskData && maskCanvas.width > 0 ? maskCanvas.toDataURL('image/png') : null
    };
  }

  function snapshotsEqual(a, b) {
    if (!a || !b) return false;
    return (
      a.imageRef === b.imageRef &&
      a.brightness === b.brightness &&
      a.contrast === b.contrast &&
      a.saturation === b.saturation &&
      a.warmth === b.warmth &&
      a.vignette === b.vignette &&
      a.blur === b.blur &&
      a.sharpen === b.sharpen &&
      a.grain === b.grain &&
      a.filter === b.filter &&
      a.frame === b.frame &&
      a.rotation === b.rotation &&
      a.flipH === b.flipH &&
      a.flipV === b.flipV &&
      a.gradient === b.gradient &&
      a.gradientOpacity === b.gradientOpacity &&
      a.gradientBlend === b.gradientBlend &&
      a.symmetry === b.symmetry &&
      JSON.stringify(a.curves) === JSON.stringify(b.curves) &&
      JSON.stringify(a.layers) === JSON.stringify(b.layers) &&
      a.drawData === b.drawData &&
      a.privacyData === b.privacyData &&
      a.maskData === b.maskData
    );
  }

  function pushHistory() {
    if (!state.image) return;
    const snap = snapshot();
    if (snapshotsEqual(state.history[state.historyIndex], snap)) return;
    state.history = state.history.slice(0, state.historyIndex + 1);
    state.history.push(snap);
    if (state.history.length > 20) state.history.shift();
    state.historyIndex = state.history.length - 1;
    updateHistoryButtons();
    scheduleSave();
  }

  function updateHistoryButtons() {
    const canUndo = state.historyIndex > 0;
    const canRedo = state.historyIndex < state.history.length - 1;
    $('undoBtn').disabled = !canUndo;
    $('redoBtn').disabled = !canRedo;
    if ($('undoBtnMobile')) $('undoBtnMobile').disabled = !canUndo;
    if ($('redoBtnMobile')) $('redoBtnMobile').disabled = !canRedo;
    if ($('removeOverlayBtn')) $('removeOverlayBtn').disabled = !state.selectedLayerId;
    updateLayersUI();
  }

  function applySnapshot(v) {
    if (!v) return;
    const token = ++snapshotLoadToken;
    unlockCompareIfLocked();

    if (v.imageRef) {
      state.image = v.imageRef;
      state.source = v.sourceRef || v.imageRef;
    }
    state.brightness = v.brightness ?? 100;
    state.contrast = v.contrast ?? 100;
    state.saturation = v.saturation ?? 100;
    state.warmth = v.warmth ?? 0;
    state.vignette = v.vignette ?? 0;
    state.blur = v.blur ?? 0;
    state.sharpen = v.sharpen ?? 0;
    state.grain = v.grain ?? 0;
    state.filter = v.filter ?? 'none';
    state.frame = v.frame ?? 'none';
    state.rotation = v.rotation ?? 0;
    state.flipH = !!v.flipH;
    state.flipV = !!v.flipV;
    state.gradient = v.gradient ?? 'none';
    state.gradientOpacity = v.gradientOpacity ?? 40;
    state.gradientBlend = v.gradientBlend ?? 'overlay';
    state.symmetry = v.symmetry ?? 'none';
    state.curves = v.curves ? JSON.parse(JSON.stringify(v.curves)) : {
      rgb: { s: 0, m: 0, h: 0 }, r: { s: 0, m: 0, h: 0 }, g: { s: 0, m: 0, h: 0 }, b: { s: 0, m: 0, h: 0 }
    };
    state.layers = v.layers ? JSON.parse(JSON.stringify(v.layers)) : [];
    state.selectedLayerId = state.layers.length ? state.layers[state.layers.length - 1].id : null;
    state.hasMaskData = !!v.hasMaskData;
    if (v.fileName) setFileName(v.fileName);

    const d = dimensions();
    drawCanvas.width = d.w; drawCanvas.height = d.h;
    drawCtx.clearRect(0, 0, d.w, d.h);
    if (v.drawData) {
      const dImg = new Image();
      dImg.onload = () => {
        if (token !== snapshotLoadToken) return;
        drawCtx.clearRect(0, 0, d.w, d.h);
        drawCtx.drawImage(dImg, 0, 0);
        requestRender();
      };
      dImg.src = v.drawData;
    }

    privacyCanvas.width = d.w; privacyCanvas.height = d.h;
    privacyCtx.clearRect(0, 0, d.w, d.h);
    if (v.privacyData) {
      const pImg = new Image();
      pImg.onload = () => {
        if (token !== snapshotLoadToken) return;
        privacyCtx.clearRect(0, 0, d.w, d.h);
        privacyCtx.drawImage(pImg, 0, 0);
        requestRender();
      };
      pImg.src = v.privacyData;
    }

    resetMaskBuffer(d.w, d.h);
    if (v.maskData && state.hasMaskData) {
      const mImg = new Image();
      mImg.onload = () => {
        if (token !== snapshotLoadToken) return;
        maskCtx.clearRect(0, 0, d.w, d.h);
        maskCtx.drawImage(mImg, 0, 0);
        requestRender();
      };
      mImg.src = v.maskData;
    }

    applyControls();
    requestRender();
    updateHistoryButtons();
  }

  function undo() {
    if (state.historyIndex > 0) {
      state.historyIndex--;
      applySnapshot(state.history[state.historyIndex]);
      updateHistoryButtons();
      scheduleSave();
      haptic(15);
      toast('Undo');
    }
  }

  function redo() {
    if (state.historyIndex < state.history.length - 1) {
      state.historyIndex++;
      applySnapshot(state.history[state.historyIndex]);
      updateHistoryButtons();
      scheduleSave();
      haptic(15);
      toast('Redo');
    }
  }

  function dimensions() {
    if (!state.image) return { w: 0, h: 0 };
    const w = state.image.naturalWidth || state.image.width;
    const h = state.image.naturalHeight || state.image.height;
    return state.rotation % 180 === 0 ? { w, h } : { w: h, h: w };
  }

  function setFileName(name) {
    state.fileName = name || 'Untitled Photo';
    const display = $('fileNameDisplay');
    if (display) display.textContent = state.fileName;
    const exportInput = $('exportFilename');
    if (exportInput) {
      const base = state.fileName.replace(/\.[^/.]+$/, '');
      exportInput.value = base || 'your-edits-photo';
    }
  }

  // ==========================================
  // RGB TONE CURVES & LIVE HISTOGRAM ENGINE
  // ==========================================
  function buildCurveLUT(curveObj) {
    const lut = new Uint8ClampedArray(256);
    const pts = [
      { x: 0, y: 0 },
      { x: 64, y: Math.max(0, Math.min(255, 64 + curveObj.s)) },
      { x: 128, y: Math.max(0, Math.min(255, 128 + curveObj.m)) },
      { x: 192, y: Math.max(0, Math.min(255, 192 + curveObj.h)) },
      { x: 255, y: 255 }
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
        const y = 0.5 * (
          (2 * p1.y) +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3
        );
        lut[x] = Math.max(0, Math.min(255, Math.round(y)));
      }
    }
    return lut;
  }

  function hasActiveCurves() {
    const c = state.curves;
    return (
      c.rgb.s !== 0 || c.rgb.m !== 0 || c.rgb.h !== 0 ||
      c.r.s !== 0 || c.r.m !== 0 || c.r.h !== 0 ||
      c.g.s !== 0 || c.g.m !== 0 || c.g.h !== 0 ||
      c.b.s !== 0 || c.b.m !== 0 || c.b.h !== 0
    );
  }

  function applyRGBCurves(targetCtx, w, h) {
    if (!hasActiveCurves()) return;
    const masterLUT = buildCurveLUT(state.curves.rgb);
    const rLUT = buildCurveLUT(state.curves.r);
    const gLUT = buildCurveLUT(state.curves.g);
    const bLUT = buildCurveLUT(state.curves.b);

    const imgData = targetCtx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = masterLUT[rLUT[d[i]]];
      d[i + 1] = masterLUT[gLUT[d[i + 1]]];
      d[i + 2] = masterLUT[bLUT[d[i + 2]]];
    }
    targetCtx.putImageData(imgData, 0, 0);
  }

  function drawCurveUI() {
    const cCanvas = $('curveCanvas');
    if (!cCanvas) return;
    const cCtx = cCanvas.getContext('2d');
    const w = cCanvas.width, h = cCanvas.height;
    cCtx.clearRect(0, 0, w, h);

    // High-contrast Lavender Grid for Light Theme
    cCtx.strokeStyle = 'rgba(135, 83, 232, 0.14)';
    cCtx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      cCtx.beginPath(); cCtx.moveTo((w / 4) * i, 0); cCtx.lineTo((w / 4) * i, h); cCtx.stroke();
      cCtx.beginPath(); cCtx.moveTo(0, (h / 4) * i); cCtx.lineTo(w, (h / 4) * i); cCtx.stroke();
    }

    // Diagonal baseline
    cCtx.strokeStyle = 'rgba(23, 21, 29, 0.22)';
    cCtx.setLineDash([4, 4]);
    cCtx.beginPath(); cCtx.moveTo(0, h); cCtx.lineTo(w, 0); cCtx.stroke();
    cCtx.setLineDash([]);

    const ch = state.activeCurveChannel;
    const curve = state.curves[ch];
    const lut = buildCurveLUT(curve);

    const strokeColors = { rgb: '#8753E8', r: '#dc2626', g: '#059669', b: '#2563eb' };
    cCtx.strokeStyle = strokeColors[ch] || '#8753E8';
    cCtx.lineWidth = 2.5;
    cCtx.beginPath();
    for (let x = 0; x < 256; x++) {
      const px = (x / 255) * w;
      const py = h - (lut[x] / 255) * h;
      if (x === 0) cCtx.moveTo(px, py);
      else cCtx.lineTo(px, py);
    }
    cCtx.stroke();

    // Control handles at 25%, 50%, 75%
    const handles = [
      { x: 0.25 * w, y: h - (lut[64] / 255) * h },
      { x: 0.50 * w, y: h - (lut[128] / 255) * h },
      { x: 0.75 * w, y: h - (lut[192] / 255) * h }
    ];
    handles.forEach(pt => {
      cCtx.fillStyle = '#ffffff';
      cCtx.beginPath();
      cCtx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      cCtx.fill();
      cCtx.strokeStyle = strokeColors[ch];
      cCtx.lineWidth = 2;
      cCtx.stroke();
    });
  }

  function updateHistogram() {
    const hCanvas = $('histogramCanvas');
    if (!hCanvas || !state.image) return;
    const hCtx = hCanvas.getContext('2d');
    const w = hCanvas.width, h = hCanvas.height;
    hCtx.clearRect(0, 0, w, h);

    const sampleW = 120;
    const sampleH = Math.max(30, Math.round((canvas.height / Math.max(1, canvas.width)) * sampleW));
    const tmp = document.createElement('canvas');
    tmp.width = sampleW;
    tmp.height = sampleH;
    const tCtx = tmp.getContext('2d');
    tCtx.drawImage(canvas, 0, 0, sampleW, sampleH);
    const data = tCtx.getImageData(0, 0, sampleW, sampleH).data;

    const rHist = new Uint32Array(256);
    const gHist = new Uint32Array(256);
    const bHist = new Uint32Array(256);

    for (let i = 0; i < data.length; i += 4) {
      rHist[data[i]]++;
      gHist[data[i + 1]]++;
      bHist[data[i + 2]]++;
    }

    let maxVal = 1;
    for (let i = 4; i < 252; i++) {
      if (rHist[i] > maxVal) maxVal = rHist[i];
      if (gHist[i] > maxVal) maxVal = gHist[i];
      if (bHist[i] > maxVal) maxVal = bHist[i];
    }

    hCtx.globalCompositeOperation = 'multiply';
    const drawChannel = (hist, color) => {
      hCtx.fillStyle = color;
      hCtx.beginPath();
      hCtx.moveTo(0, h);
      for (let i = 0; i < 256; i++) {
        const x = (i / 255) * w;
        const barH = Math.min(h, (hist[i] / maxVal) * h * 0.92);
        hCtx.lineTo(x, h - barH);
      }
      hCtx.lineTo(w, h);
      hCtx.closePath();
      hCtx.fill();
    };

    drawChannel(rHist, 'rgba(239, 68, 68, 0.45)');
    drawChannel(gHist, 'rgba(16, 185, 129, 0.45)');
    drawChannel(bHist, 'rgba(59, 130, 246, 0.45)');
    hCtx.globalCompositeOperation = 'source-over';
  }

  document.querySelectorAll('.curve-ch-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.curve-ch-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeCurveChannel = btn.dataset.channel;
      syncCurveSliders();
      drawCurveUI();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (state.image) requestRender();
    });
  }
    });
  });

  function syncCurveSliders() {
    const c = state.curves[state.activeCurveChannel];
    $('curveShadows').value = c.s;
    $('curveMidtones').value = c.m;
    $('curveHighlights').value = c.h;
    $('curveShadowsVal').textContent = c.s;
    $('curveMidtonesVal').textContent = c.m;
    $('curveHighlightsVal').textContent = c.h;
  }

  ['curveShadows', 'curveMidtones', 'curveHighlights'].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('input', e => {
      unlockCompareIfLocked();
      const val = Number(e.target.value);
      const key = id === 'curveShadows' ? 's' : id === 'curveMidtones' ? 'm' : 'h';
      state.curves[state.activeCurveChannel][key] = val;
      $(id + 'Val').textContent = val;
      drawCurveUI();
      requestRender();
      scheduleHistory();
    });
  });

  if ($('curveCanvas')) {
    let activeCurveHandle = null;
    $('curveCanvas').addEventListener('pointerdown', e => {
      unlockCompareIfLocked();
      const rect = $('curveCanvas').getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      if (nx < 0.38) activeCurveHandle = 's';
      else if (nx < 0.63) activeCurveHandle = 'm';
      else activeCurveHandle = 'h';
      $('curveCanvas').setPointerCapture(e.pointerId);
    });
    $('curveCanvas').addEventListener('pointermove', e => {
      if (!activeCurveHandle) return;
      const rect = $('curveCanvas').getBoundingClientRect();
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const baseVal = activeCurveHandle === 's' ? 64 : activeCurveHandle === 'm' ? 128 : 192;
      const targetY = (1 - ny) * 255;
      const offset = Math.max(-60, Math.min(60, Math.round(targetY - baseVal)));
      state.curves[state.activeCurveChannel][activeCurveHandle] = offset;
      syncCurveSliders();
      drawCurveUI();
      requestRender();
    });
    $('curveCanvas').addEventListener('pointerup', () => {
      if (activeCurveHandle) {
        activeCurveHandle = null;
        pushHistory();
      }
    });
  }

  if ($('resetCurvesBtn')) {
    $('resetCurvesBtn').addEventListener('click', () => {
      unlockCompareIfLocked();
      state.curves = {
        rgb: { s: 0, m: 0, h: 0 },
        r: { s: 0, m: 0, h: 0 },
        g: { s: 0, m: 0, h: 0 },
        b: { s: 0, m: 0, h: 0 }
      };
      syncCurveSliders();
      drawCurveUI();
      requestRender();
      pushHistory();
      toast('RGB Curves reset.');
    });
  }

  // ==========================================
  // PROCEDURAL FILM GRAIN & SHARPEN ENGINE
  // ==========================================
  function getNoisePattern(targetCtx) {
    if (!noisePatternCanvas) {
      noisePatternCanvas = document.createElement('canvas');
      noisePatternCanvas.width = 256;
      noisePatternCanvas.height = 256;
      const nCtx = noisePatternCanvas.getContext('2d');
      const imgData = nCtx.createImageData(256, 256);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const val = (Math.random() * 255) | 0;
        data[i] = val;
        data[i + 1] = val;
        data[i + 2] = val;
        data[i + 3] = 255;
      }
      nCtx.putImageData(imgData, 0, 0);
    }
    return targetCtx.createPattern(noisePatternCanvas, 'repeat');
  }

  function applyFilmGrain(targetCtx, w, h, amount) {
    if (amount <= 0) return;
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'overlay';
    targetCtx.globalAlpha = (amount / 100) * 0.42;
    targetCtx.fillStyle = getNoisePattern(targetCtx);
    targetCtx.fillRect(0, 0, w, h);
    targetCtx.restore();
  }

  function applySharpen(targetCtx, w, h, amount) {
    if (amount <= 0) return;
    const factor = (amount / 100) * 0.75;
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

  // ==========================================
  // CREATIVE GRADIENT OVERLAYS & SYMMETRY
  // ==========================================
  function applyCreativeGradient(targetCtx, w, h) {
    if (state.gradient === 'none') return;
    targetCtx.save();
    targetCtx.globalCompositeOperation = state.gradientBlend;
    targetCtx.globalAlpha = state.gradientOpacity / 100;

    let grad;
    if (state.gradient === 'sunset') {
      grad = targetCtx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#f43f5e');
      grad.addColorStop(0.5, '#a855f7');
      grad.addColorStop(1, '#fb923c');
    } else if (state.gradient === 'cyberpunk') {
      grad = targetCtx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#06b6d4');
      grad.addColorStop(1, '#d946ef');
    } else if (state.gradient === 'golden') {
      grad = targetCtx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.hypot(w, h) / 1.5);
      grad.addColorStop(0, '#fbbf24');
      grad.addColorStop(0.7, '#d97706');
      grad.addColorStop(1, '#78350f');
    } else if (state.gradient === 'emerald') {
      grad = targetCtx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#10b981');
      grad.addColorStop(1, '#0f172a');
    } else if (state.gradient === 'vintage') {
      grad = targetCtx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#fde68a');
      grad.addColorStop(0.6, '#b45309');
      grad.addColorStop(1, '#451a03');
    }

    if (grad) {
      targetCtx.fillStyle = grad;
      targetCtx.fillRect(0, 0, w, h);
    }
    targetCtx.restore();
  }

  function applySymmetry(targetCtx, sourceCanvas, w, h) {
    if (state.symmetry === 'none') return;
    const halfW = Math.round(w / 2);
    const halfH = Math.round(h / 2);

    targetCtx.save();
    if (state.symmetry === 'horizontal') {
      targetCtx.translate(w, 0);
      targetCtx.scale(-1, 1);
      targetCtx.drawImage(sourceCanvas, 0, 0, halfW, h, 0, 0, halfW, h);
    } else if (state.symmetry === 'vertical') {
      targetCtx.translate(0, h);
      targetCtx.scale(1, -1);
      targetCtx.drawImage(sourceCanvas, 0, 0, w, halfH, 0, 0, w, halfH);
    } else if (state.symmetry === 'quad') {
      targetCtx.translate(w, 0);
      targetCtx.scale(-1, 1);
      targetCtx.drawImage(sourceCanvas, 0, 0, halfW, halfH, 0, 0, halfW, halfH);

      targetCtx.translate(0, h);
      targetCtx.scale(1, -1);
      targetCtx.drawImage(sourceCanvas, 0, 0, halfW, halfH, 0, 0, halfW, halfH);

      targetCtx.translate(w, 0);
      targetCtx.scale(-1, 1);
      targetCtx.drawImage(sourceCanvas, 0, 0, halfW, halfH, 0, 0, halfW, halfH);
    }
    targetCtx.restore();
  }

  // ==========================================
  // LAYER MASKING ENGINE (HIDE / REVEAL)
  // ==========================================
  function resetMaskBuffer(w, h) {
    maskCanvas.width = w;
    maskCanvas.height = h;
    maskCtx.save();
    maskCtx.globalCompositeOperation = 'source-over';
    maskCtx.fillStyle = '#ffffff';
    maskCtx.fillRect(0, 0, w, h);
    maskCtx.restore();
  }

  function paintMaskStroke(x, y) {
    if (!state.image) return;
    unlockCompareIfLocked();
    state.hasMaskData = true;
    const r = state.maskBrushSize / 2;
    maskCtx.save();
    if (state.maskAction === 'hide') {
      maskCtx.globalCompositeOperation = 'destination-out';
    } else {
      maskCtx.globalCompositeOperation = 'source-over';
    }

    if (state.maskEdge === 'soft') {
      const grad = maskCtx.createRadialGradient(x, y, r * 0.15, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      maskCtx.fillStyle = grad;
    } else {
      maskCtx.fillStyle = '#ffffff';
    }

    maskCtx.beginPath();
    maskCtx.arc(x, y, r, 0, Math.PI * 2);
    maskCtx.fill();
    maskCtx.restore();
    requestRender();
  }

  if ($('maskPaintToggleBtn')) {
    $('maskPaintToggleBtn').addEventListener('click', () => {
      state.maskPaintMode = !state.maskPaintMode;
      $('maskPaintToggleBtn').classList.toggle('active', state.maskPaintMode);
      $('maskPaintToggleBtn').textContent = state.maskPaintMode ? '🖌️ Mask Brush: ON' : '🖌️ Mask Brush: OFF';
      stage.classList.toggle('drawing', state.maskPaintMode);
      haptic(12);
      toast(state.maskPaintMode ? 'Paint on photo to hide/reveal edits' : 'Mask brush turned off');
    });
  }

  document.querySelectorAll('[data-mask-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-mask-action]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.maskAction = btn.dataset.maskAction;
    });
  });

  document.querySelectorAll('[data-mask-edge]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-mask-edge]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.maskEdge = btn.dataset.maskEdge;
    });
  });

  if ($('maskBrushSize')) {
    $('maskBrushSize').addEventListener('input', e => {
      state.maskBrushSize = Number(e.target.value);
      $('maskBrushSizeVal').textContent = state.maskBrushSize + 'px';
    });
  }

  if ($('maskInvertBtn')) {
    $('maskInvertBtn').addEventListener('click', () => {
      if (!state.image) return;
      unlockCompareIfLocked();
      state.hasMaskData = true;
      const tmp = document.createElement('canvas');
      tmp.width = maskCanvas.width;
      tmp.height = maskCanvas.height;
      const tCtx = tmp.getContext('2d');
      tCtx.fillStyle = '#ffffff';
      tCtx.fillRect(0, 0, tmp.width, tmp.height);
      tCtx.globalCompositeOperation = 'destination-out';
      tCtx.drawImage(maskCanvas, 0, 0);

      maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      maskCtx.drawImage(tmp, 0, 0);
      requestRender();
      pushHistory();
      toast('Layer mask inverted.');
    });
  }

  if ($('maskResetBtn')) {
    $('maskResetBtn').addEventListener('click', () => {
      if (!state.image) return;
      unlockCompareIfLocked();
      state.hasMaskData = false;
      resetMaskBuffer(canvas.width, canvas.height);
      requestRender();
      pushHistory();
      toast('Layer mask reset.');
    });
  }

  // ==========================================
  // REQUESTANIMATIONFRAME RENDERING PIPELINE
  // ==========================================
  function requestRender() {
    if (renderRafId) return;
    renderRafId = requestAnimationFrame(() => {
      renderRafId = null;
      render(false);
    });
  }

  function render(forExport = false, transparentBg = false) {
    if (!state.image) return;

    if ((state.comparing || state.compareLocked) && state.original && !forExport) {
      renderOriginalComparison();
      return;
    }

    $('compareBadge').hidden = true;

    const d = dimensions();
    canvas.width = d.w;
    canvas.height = d.h;

    if (drawCanvas.width !== d.w || drawCanvas.height !== d.h) {
      const temp = document.createElement('canvas');
      temp.width = drawCanvas.width || d.w;
      temp.height = drawCanvas.height || d.h;
      if (drawCanvas.width > 0) temp.getContext('2d').drawImage(drawCanvas, 0, 0);
      drawCanvas.width = d.w;
      drawCanvas.height = d.h;
      drawCtx.drawImage(temp, 0, 0, d.w, d.h);
    }

    if (privacyCanvas.width !== d.w || privacyCanvas.height !== d.h) {
      const temp = document.createElement('canvas');
      temp.width = privacyCanvas.width || d.w;
      temp.height = privacyCanvas.height || d.h;
      if (privacyCanvas.width > 0) temp.getContext('2d').drawImage(privacyCanvas, 0, 0);
      privacyCanvas.width = d.w;
      privacyCanvas.height = d.h;
      privacyCtx.drawImage(temp, 0, 0, d.w, d.h);
    }

    if (maskCanvas.width !== d.w || maskCanvas.height !== d.h) {
      resetMaskBuffer(d.w, d.h);
    }

    editedLayerCanvas.width = d.w;
    editedLayerCanvas.height = d.h;
    const eCtx = editedLayerCtx;
    eCtx.clearRect(0, 0, d.w, d.h);

    // 1. Draw base transformed photo with adjustments & filters
    eCtx.save();
    eCtx.translate(d.w / 2, d.h / 2);
    eCtx.rotate(state.rotation * Math.PI / 180);
    eCtx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
    eCtx.filter = `brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(${state.saturation}%) blur(${state.blur}px) ${state.filter === 'none' ? '' : state.filter}`;
    eCtx.drawImage(
      state.image,
      -(state.image.naturalWidth || state.image.width) / 2,
      -(state.image.naturalHeight || state.image.height) / 2
    );
    eCtx.restore();
    eCtx.filter = 'none';

    // 2. Warmth overlay
    if (state.warmth !== 0) {
      eCtx.save();
      eCtx.fillStyle = state.warmth > 0
        ? `rgba(255, 160, 45, ${state.warmth / 210})`
        : `rgba(60, 140, 255, ${Math.abs(state.warmth) / 210})`;
      eCtx.fillRect(0, 0, d.w, d.h);
      eCtx.restore();
    }

    // 3. RGB Tone Curves
    if (hasActiveCurves()) applyRGBCurves(eCtx, d.w, d.h);

    // 4. Sharpen & Film Grain
    if (state.sharpen > 0) applySharpen(eCtx, d.w, d.h, state.sharpen);
    if (state.grain > 0) applyFilmGrain(eCtx, d.w, d.h, state.grain);

    // 5. Creative Gradient Overlay
    if (state.gradient !== 'none') applyCreativeGradient(eCtx, d.w, d.h);

    // 6. Mirror & Symmetry
    if (state.symmetry !== 'none') applySymmetry(eCtx, editedLayerCanvas, d.w, d.h);

    // 7. Privacy Pixelate & Blur Layer
    eCtx.drawImage(privacyCanvas, 0, 0);

    // 8. Vignette
    if (state.vignette > 0) {
      eCtx.save();
      const cx = d.w / 2, cy = d.h / 2;
      const radius = Math.hypot(cx, cy);
      const grad = eCtx.createRadialGradient(cx, cy, radius * 0.32, cx, cy, radius);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${(state.vignette / 100) * 0.88})`);
      eCtx.fillStyle = grad;
      eCtx.fillRect(0, 0, d.w, d.h);
      eCtx.restore();
    }

    // 9. Freehand Drawings Layer
    eCtx.drawImage(drawCanvas, 0, 0);

    // Apply Mask to Edited Layer if active
    if (state.hasMaskData) {
      eCtx.save();
      eCtx.globalCompositeOperation = 'destination-in';
      eCtx.drawImage(maskCanvas, 0, 0);
      eCtx.restore();
    }

    // Composite onto main display canvas
    ctx.clearRect(0, 0, d.w, d.h);
    if (!transparentBg && state.original && state.hasMaskData) {
      ctx.save();
      ctx.translate(d.w / 2, d.h / 2);
      ctx.rotate(state.rotation * Math.PI / 180);
      ctx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
      ctx.drawImage(
        state.original,
        -(state.original.naturalWidth || state.original.width) / 2,
        -(state.original.naturalHeight || state.original.height) / 2
      );
      ctx.restore();
    }
    ctx.drawImage(editedLayerCanvas, 0, 0);

    // 10. Frame Borders
    if (state.frame !== 'none') {
      ctx.save();
      const borderSize = Math.max(14, Math.round(Math.min(d.w, d.h) * 0.038));
      ctx.lineWidth = borderSize * 2;
      ctx.strokeStyle = state.frame === 'white' ? '#ffffff' : state.frame === 'dark' ? '#0e0e11' : '#8b5cf6';
      ctx.strokeRect(0, 0, d.w, d.h);
      ctx.restore();
    }

    // 11. Independent Layers (Text, Stickers, Meme, Watermarks)
    let showSnapX = false, showSnapY = false;

    state.layers.forEach(layer => {
      if (!layer.visible) return;

      ctx.save();
      ctx.globalAlpha = layer.opacity ?? 1;
      ctx.globalCompositeOperation = layer.blendMode || 'source-over';

      if (layer.type === 'text' || layer.type === 'sticker') {
        const ox = layer.x * d.w;
        const oy = layer.y * d.h;
        const rotRad = ((layer.rotation || 0) * Math.PI) / 180;

        if (!forExport && layer.id === state.draggingLayerId) {
          if (Math.abs(layer.x - 0.5) < 0.015) showSnapX = true;
          if (Math.abs(layer.y - 0.5) < 0.015) showSnapY = true;
        }

        ctx.translate(ox, oy);
        ctx.rotate(rotRad);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        let boxW = 80, boxH = 50;
        if (layer.type === 'text') {
          const layout = computeTextLayerLayout(ctx, layer);
          boxW = layout.boxW;
          boxH = layout.boxH;

          if (layer.bgPill) {
            ctx.fillStyle = layer.bgColor ? hexToRgba(layer.bgColor, 0.84) : 'rgba(12, 12, 18, 0.78)';
            const r = Math.min(18, boxH / 2);
            ctx.beginPath();
            ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, r);
            ctx.fill();
          }

          drawStyledTextLayer(ctx, layer, layout);
        } else {
          ctx.font = `700 ${layer.size}px Sora, sans-serif`;
          boxW = layer.size * 1.3;
          boxH = layer.size * 1.3;
          ctx.fillText(layer.text, 0, 0);
        }

        if (!forExport && layer.id === state.selectedLayerId && !state.cropMode) {
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
          const lineW = Math.max(2, d.w * 0.0028);
          ctx.strokeStyle = '#a78bfa';
          ctx.lineWidth = lineW;
          ctx.setLineDash([7, 5]);
          ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
          ctx.setLineDash([]);

          const handleR = Math.max(8, d.w * 0.011);

          // Top Rotation Handle
          const rotStemY = -boxH / 2 - handleR * 2.4;
          ctx.beginPath();
          ctx.moveTo(0, -boxH / 2);
          ctx.lineTo(0, rotStemY);
          ctx.stroke();

          ctx.fillStyle = '#ec4899';
          ctx.beginPath();
          ctx.arc(0, rotStemY, handleR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.stroke();

          // Bottom-Right Resize Handle
          ctx.fillStyle = '#8b5cf6';
          ctx.beginPath();
          ctx.arc(boxW / 2, boxH / 2, handleR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.stroke();
        }
      } else if (layer.type === 'meme') {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(3, layer.size / 7);
        ctx.lineJoin = 'round';
        ctx.font = `900 ${layer.size}px Impact, Sora, sans-serif`;

        if (layer.topText) {
          ctx.textBaseline = 'top';
          ctx.strokeText(layer.topText.toUpperCase(), d.w / 2, d.h * 0.04);
          ctx.fillText(layer.topText.toUpperCase(), d.w / 2, d.h * 0.04);
        }
        if (layer.bottomText) {
          ctx.textBaseline = 'bottom';
          ctx.strokeText(layer.bottomText.toUpperCase(), d.w / 2, d.h * 0.96);
          ctx.fillText(layer.bottomText.toUpperCase(), d.w / 2, d.h * 0.96);
        }
      } else if (layer.type === 'watermark') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.lineWidth = 2;
        ctx.font = `600 ${Math.max(16, Math.round(d.w * 0.024))}px Sora, sans-serif`;

        if (layer.position === 'tile') {
          ctx.save();
          ctx.rotate(-Math.PI / 6);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const stepX = Math.round(d.w * 0.3);
          const stepY = Math.round(d.h * 0.2);
          for (let tx = -d.w; tx < d.w * 2; tx += stepX) {
            for (let ty = -d.h; ty < d.h * 2; ty += stepY) {
              ctx.fillText(layer.text, tx, ty);
            }
          }
          ctx.restore();
        } else {
          let wx = d.w - 24, wy = d.h - 24;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';

          if (layer.position === 'top-left') {
            wx = 24; wy = 24;
            ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          } else if (layer.position === 'top-right') {
            wx = d.w - 24; wy = 24;
            ctx.textAlign = 'right'; ctx.textBaseline = 'top';
          } else if (layer.position === 'bottom-left') {
            wx = 24; wy = d.h - 24;
            ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          } else if (layer.position === 'center') {
            wx = d.w / 2; wy = d.h / 2;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          }

          ctx.strokeText(layer.text, wx, wy);
          ctx.fillText(layer.text, wx, wy);
        }
      }

      ctx.restore();
    });

    if (!forExport && (showSnapX || showSnapY)) {
      ctx.save();
      ctx.strokeStyle = '#ec4899';
      ctx.lineWidth = Math.max(1.5, d.w * 0.002);
      ctx.setLineDash([6, 6]);
      if (showSnapX) {
        ctx.beginPath(); ctx.moveTo(d.w / 2, 0); ctx.lineTo(d.w / 2, d.h); ctx.stroke();
      }
      if (showSnapY) {
        ctx.beginPath(); ctx.moveTo(0, d.h / 2); ctx.lineTo(d.w, d.h / 2); ctx.stroke();
      }
      ctx.restore();
    }

    canvas.hidden = false;
    $('emptyState').hidden = true;
    $('imageInfo').textContent = `${d.w} × ${d.h} px`;
    $('canvasMessage').textContent = state.cropMode
      ? `Crop (${state.aspectRatio}): Drag across photo`
      : state.maskPaintMode
      ? `Mask Brush (${state.maskAction.toUpperCase()}): Paint on photo`
      : state.activeTab === 'draw'
      ? 'Draw or blur directly on photo'
      : 'Tap overlay to resize/rotate • Pinch to zoom';

    updateHistoryButtons();
    if (!forExport) updateHistogram();
  }

  function renderOriginalComparison() {
    if (!state.original) return;
    const d = dimensions();
    canvas.width = d.w;
    canvas.height = d.h;

    ctx.save();
    ctx.translate(d.w / 2, d.h / 2);
    ctx.rotate(state.rotation * Math.PI / 180);
    ctx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
    ctx.filter = 'none';
    ctx.drawImage(
      state.original,
      -(state.original.naturalWidth || state.original.width) / 2,
      -(state.original.naturalHeight || state.original.height) / 2
    );
    ctx.restore();

    $('compareBadge').hidden = false;
  }

  // ==========================================
  // LAYER MANAGEMENT ENGINE
  // ==========================================
  function createLayer(type, name, data = {}) {
    unlockCompareIfLocked();
    const id = 'layer_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
    const layer = {
      id,
      type,
      name: name || `${type.toUpperCase()} Layer`,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      rotation: 0,
      ...data
    };
    state.layers.push(layer);
    state.selectedLayerId = id;
    syncSelectedLayerControls();
    requestRender();
    pushHistory();
    updateLayersUI();
    return layer;
  }

  function getSelectedLayer() {
    return state.layers.find(l => l.id === state.selectedLayerId);
  }

  function syncSelectedLayerControls() {
    const layer = getSelectedLayer();
    if (!layer) return;
    if ($('layerOpacitySlider')) {
      const pct = Math.round((layer.opacity ?? 1) * 100);
      $('layerOpacitySlider').value = pct;
      $('layerOpacityVal').textContent = pct + '%';
    }
    if ($('layerBlendSelect')) {
      $('layerBlendSelect').value = layer.blendMode || 'source-over';
    }
    if ((layer.type === 'text' || layer.type === 'sticker') && canvas.width > 0) {
      const relSize = Math.round((layer.size / canvas.width) * 1000);
      if ($('textSize')) {
        $('textSize').value = Math.max(18, Math.min(180, relSize));
        $('textSizeVal').textContent = $('textSize').value;
      }
      if ($('textRotation')) {
        $('textRotation').value = Math.round(layer.rotation || 0);
        $('textRotationVal').textContent = Math.round(layer.rotation || 0) + '°';
      }
      if (layer.type === 'text') {
        if ($('textInput')) $('textInput').value = layer.text || '';
        if ($('textColor')) $('textColor').value = layer.color || '#ffffff';
        if ($('textFont') && layer.fontFamily) $('textFont').value = layer.fontFamily;
        if ($('textOpacity')) {
          const opPct = Math.round((layer.opacity ?? 1) * 100);
          $('textOpacity').value = opPct;
          if ($('textOpacityVal')) $('textOpacityVal').textContent = opPct + '%';
        }
        if ($('textLetterSpacing')) {
          const ls = layer.letterSpacing ?? 0;
          $('textLetterSpacing').value = ls;
          if ($('textLetterSpacingVal')) $('textLetterSpacingVal').textContent = ls + 'px';
        }
        if ($('textLineHeight')) {
          const lhPct = Math.round((layer.lineHeight ?? 1.2) * 100);
          $('textLineHeight').value = lhPct;
          if ($('textLineHeightVal')) $('textLineHeightVal').textContent = (lhPct / 100).toFixed(2);
        }
        if ($('textShadowBlur')) {
          const sh = layer.shadowBlur ?? 6;
          $('textShadowBlur').value = sh;
          if ($('textShadowBlurVal')) $('textShadowBlurVal').textContent = sh + 'px';
        }
        if ($('textOutlineColor')) $('textOutlineColor').value = layer.outlineColor || '#000000';
        if ($('textOutlineWidth')) {
          const ow = layer.outlineWidth ?? 3;
          $('textOutlineWidth').value = ow;
          if ($('textOutlineWidthVal')) $('textOutlineWidthVal').textContent = ow;
        }
        if ($('textBgPill')) $('textBgPill').checked = !!layer.bgPill;
        if ($('textBgColor')) $('textBgColor').value = layer.bgColor || '#17151D';

        state.textBold = layer.bold !== false;
        state.textItalic = !!layer.italic;
        state.textUnderline = !!layer.underline;
        state.textAlign = layer.align || 'center';
        if (layer.fontFamily) state.selectedFontFamily = layer.fontFamily;
        if (layer.fontName) state.selectedFontName = layer.fontName;

        syncWritingStyleUI();
      }
    }
  }

  function updateLayersUI() {
    const stack = $('layerStack');
    if (!stack) return;

    if (!state.layers.length) {
      stack.innerHTML = '<div class="empty-layers" id="emptyLayersMsg">No active overlay layers. Add text, stickers, or meme text to manage layers.</div>';
      return;
    }

    stack.innerHTML = '';
    [...state.layers].reverse().forEach(layer => {
      const item = document.createElement('div');
      item.className = `layer-item ${layer.id === state.selectedLayerId ? 'active' : ''}`;
      item.dataset.layerId = layer.id;

      const typeIco = layer.type === 'text' ? '🔤' : layer.type === 'sticker' ? '⭐' : layer.type === 'meme' ? '🎭' : '🖼️';
      const opPct = Math.round((layer.opacity ?? 1) * 100);

      item.innerHTML = `
        <div class="layer-left">
          <span class="layer-ico">${typeIco}</span>
          <span class="layer-title">${escapeHtml(layer.name)} <small style="opacity:0.6">(${opPct}%)</small></span>
        </div>
        <div class="layer-controls-mini">
          <button class="layer-mini-btn vis-toggle ${layer.visible ? 'active' : ''}" title="Toggle Visibility">
            ${layer.visible ? '👁️' : '🕶️'}
          </button>
          <button class="layer-mini-btn lock-toggle ${layer.locked ? 'active' : ''}" title="Toggle Lock">
            ${layer.locked ? '🔒' : '🔓'}
          </button>
        </div>
      `;

      item.addEventListener('click', e => {
        if (e.target.closest('.vis-toggle')) {
          layer.visible = !layer.visible;
          requestRender();
          pushHistory();
          updateLayersUI();
          return;
        }
        if (e.target.closest('.lock-toggle')) {
          layer.locked = !layer.locked;
          requestRender();
          pushHistory();
          updateLayersUI();
          return;
        }
        state.selectedLayerId = layer.id;
        syncSelectedLayerControls();
        requestRender();
        updateLayersUI();
      });

      stack.appendChild(item);
    });
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  if ($('layerOpacitySlider')) {
    $('layerOpacitySlider').addEventListener('input', e => {
      unlockCompareIfLocked();
      const val = Number(e.target.value);
      $('layerOpacityVal').textContent = val + '%';
      const layer = getSelectedLayer();
      if (layer) {
        layer.opacity = val / 100;
        requestRender();
        updateLayersUI();
        scheduleHistory();
      }
    });
  }

  if ($('layerBlendSelect')) {
    $('layerBlendSelect').addEventListener('change', e => {
      unlockCompareIfLocked();
      const layer = getSelectedLayer();
      if (layer) {
        layer.blendMode = e.target.value;
        requestRender();
        pushHistory();
        toast(`Blend Mode: ${e.target.options[e.target.selectedIndex].text}`);
      } else {
        toast('Select a layer first.');
      }
    });
  }

  $('layerBringForwardBtn').onclick = () => {
    const idx = state.layers.findIndex(l => l.id === state.selectedLayerId);
    if (idx !== -1 && idx < state.layers.length - 1) {
      [state.layers[idx], state.layers[idx + 1]] = [state.layers[idx + 1], state.layers[idx]];
      requestRender();
      pushHistory();
      toast('Layer moved up.');
    }
  };

  $('layerSendBackwardBtn').onclick = () => {
    const idx = state.layers.findIndex(l => l.id === state.selectedLayerId);
    if (idx > 0) {
      [state.layers[idx], state.layers[idx - 1]] = [state.layers[idx - 1], state.layers[idx]];
      requestRender();
      pushHistory();
      toast('Layer moved down.');
    }
  };

  $('layerDuplicateBtn').onclick = () => {
    const layer = getSelectedLayer();
    if (!layer) return toast('Select a layer first.');
    const copy = JSON.parse(JSON.stringify(layer));
    copy.id = 'layer_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
    copy.name = `${layer.name} (Copy)`;
    if (copy.x !== undefined) copy.x = Math.min(0.92, copy.x + 0.04);
    if (copy.y !== undefined) copy.y = Math.min(0.92, copy.y + 0.04);
    state.layers.push(copy);
    state.selectedLayerId = copy.id;
    requestRender();
    pushHistory();
    toast('Layer duplicated.');
  };

  $('layerToggleLockBtn').onclick = () => {
    const layer = getSelectedLayer();
    if (!layer) return toast('Select a layer first.');
    layer.locked = !layer.locked;
    requestRender();
    pushHistory();
    updateLayersUI();
    toast(layer.locked ? 'Layer locked.' : 'Layer unlocked.');
  };

  $('layerDeleteBtn').onclick = () => {
    const idx = state.layers.findIndex(l => l.id === state.selectedLayerId);
    if (idx !== -1) {
      state.layers.splice(idx, 1);
      state.selectedLayerId = state.layers.length ? state.layers[state.layers.length - 1].id : null;
      requestRender();
      pushHistory();
      toast('Layer deleted.');
    }
  };

  // ==========================================
  // FREEHAND DRAWING & PRIVACY BRUSH
  // ==========================================
  let drawSubTool = 'brush';

  document.querySelectorAll('[data-brush-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      drawSubTool = 'brush';
      document.querySelectorAll('[data-brush-mode]').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('[data-privacy-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.brushMode = btn.dataset.brushMode;
    });
  });

  $('brushSize').addEventListener('input', e => {
    state.brushSize = Number(e.target.value);
    $('brushSizeVal').textContent = state.brushSize + 'px';
  });

  $('brushOpacity').addEventListener('input', e => {
    state.brushOpacity = Number(e.target.value);
    $('brushOpacityVal').textContent = state.brushOpacity + '%';
  });

  document.querySelectorAll('.swatch').forEach(s => {
    s.addEventListener('click', () => {
      document.querySelectorAll('.swatch').forEach(x => x.classList.remove('active'));
      s.classList.add('active');
      state.brushColor = s.dataset.color;
    });
  });

  $('brushColorPicker').addEventListener('input', e => {
    state.brushColor = e.target.value;
  });

  $('clearDrawingBtn').onclick = () => {
    unlockCompareIfLocked();
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    requestRender();
    pushHistory();
    toast('Drawings cleared.');
  };

  document.querySelectorAll('[data-privacy-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      drawSubTool = 'privacy';
      document.querySelectorAll('[data-privacy-mode]').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('[data-brush-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.privacyMode = btn.dataset.privacyMode;
    });
  });

  $('privacyBrushSize').addEventListener('input', e => {
    state.privacyBrushSize = Number(e.target.value);
    $('privacyBrushSizeVal').textContent = state.privacyBrushSize + 'px';
  });

  $('privacyBlockSize').addEventListener('input', e => {
    state.privacyBlockSize = Number(e.target.value);
    $('privacyBlockSizeVal').textContent = state.privacyBlockSize + 'px';
  });

  $('clearPrivacyBtn').onclick = () => {
    unlockCompareIfLocked();
    privacyCtx.clearRect(0, 0, privacyCanvas.width, privacyCanvas.height);
    requestRender();
    pushHistory();
    toast('Privacy edits cleared.');
  };

  function paintPrivacyStamp(x, y) {
    if (!state.image) return;
    unlockCompareIfLocked();
    const r = state.privacyBrushSize / 2;
    const sampleX = Math.max(0, Math.round(x - r));
    const sampleY = Math.max(0, Math.round(y - r));
    const sampleW = Math.min(canvas.width - sampleX, Math.round(r * 2));
    const sampleH = Math.min(canvas.height - sampleY, Math.round(r * 2));

    if (sampleW <= 0 || sampleH <= 0) return;

    if (state.privacyMode === 'pixelate') {
      const bSize = state.privacyBlockSize;
      const snapData = ctx.getImageData(sampleX, sampleY, sampleW, sampleH);
      const s = snapData.data;

      privacyCtx.save();
      privacyCtx.beginPath();
      privacyCtx.arc(x, y, r, 0, Math.PI * 2);
      privacyCtx.clip();

      for (let py = 0; py < sampleH; py += bSize) {
        for (let px = 0; px < sampleW; px += bSize) {
          const idx = (py * sampleW + px) * 4;
          privacyCtx.fillStyle = `rgb(${s[idx]},${s[idx + 1]},${s[idx + 2]})`;
          privacyCtx.fillRect(sampleX + px, sampleY + py, bSize, bSize);
        }
      }
      privacyCtx.restore();
    } else {
      privacyCtx.save();
      privacyCtx.beginPath();
      privacyCtx.arc(x, y, r, 0, Math.PI * 2);
      privacyCtx.clip();
      privacyCtx.filter = 'blur(10px)';
      privacyCtx.drawImage(canvas, sampleX, sampleY, sampleW, sampleH, sampleX, sampleY, sampleW, sampleH);
      privacyCtx.restore();
    }
  }

  // ==========================================
  // MEME GENERATOR & WATERMARK
  // ==========================================
  $('applyMemeBtn').onclick = () => {
    if (!state.image) return toast('Open a photo first.');
    const top = $('memeTopText').value.trim();
    const bottom = $('memeBottomText').value.trim();
    if (!top && !bottom) return toast('Enter top or bottom meme text.');

    state.layers = state.layers.filter(l => l.type !== 'meme');
    const memeSize = Math.max(32, Math.round(canvas.width * 0.085));
    createLayer('meme', 'Meme Caption', { topText: top, bottomText: bottom, size: memeSize });
    toast('Meme caption generated.');
  };

  $('clearMemeBtn').onclick = () => {
    unlockCompareIfLocked();
    state.layers = state.layers.filter(l => l.type !== 'meme');
    $('memeTopText').value = '';
    $('memeBottomText').value = '';
    requestRender();
    pushHistory();
    toast('Meme cleared.');
  };

  document.querySelectorAll('[data-pos]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-pos]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.watermarkPos = btn.dataset.pos;
    });
  });

  $('watermarkOpacity').addEventListener('input', e => {
    state.watermarkOpacity = Number(e.target.value);
    $('watermarkOpacityVal').textContent = state.watermarkOpacity + '%';
  });

  $('applyWatermarkBtn').onclick = () => {
    if (!state.image) return toast('Open a photo first.');
    const text = $('watermarkText').value.trim();
    if (!text) return toast('Type watermark text first.');

    createLayer('watermark', `Watermark: ${text}`, {
      text,
      position: state.watermarkPos,
      opacity: state.watermarkOpacity / 100
    });
    toast('Watermark layer added.');
  };

  // ==========================================
  // PHOTO COLLAGE MAKER
  // ==========================================
  document.querySelectorAll('[data-layout]').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('[data-layout]').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      state.collageLayout = card.dataset.layout;

      const count = state.collageLayout === '4grid' ? 4 : state.collageLayout === '3featured' ? 3 : 2;
      $('slotBox3').style.display = count >= 3 ? 'flex' : 'none';
      $('slotBox4').style.display = count >= 4 ? 'flex' : 'none';
    });
  });

  $('collageSpacing').addEventListener('input', e => {
    state.collageSpacing = Number(e.target.value);
    $('collageSpacingVal').textContent = state.collageSpacing + 'px';
  });

  [1, 2, 3, 4].forEach(idx => {
    $(`slotInput${idx}`).addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => {
        state.collageImages[idx - 1] = img;
        $(`slotThumb${idx}`).textContent = '✓ Loaded';
        $(`slotThumb${idx}`).style.color = '#10b981';
      };
      img.src = URL.createObjectURL(file);
    });
  });

  $('buildCollageBtn').onclick = () => {
    const required = state.collageLayout === '4grid' ? 4 : state.collageLayout === '3featured' ? 3 : 2;
    const filled = state.collageImages.slice(0, required).filter(Boolean);
    if (filled.length < 2) {
      return toast('Upload at least 2 photos into the slots above.');
    }

    const cW = 1600, cH = 1200;
    const collageC = document.createElement('canvas');
    collageC.width = cW;
    collageC.height = cH;
    const cCtx = collageC.getContext('2d');

    cCtx.fillStyle = '#121215';
    cCtx.fillRect(0, 0, cW, cH);

    const pad = state.collageSpacing;

    if (state.collageLayout === '2v') {
      const halfW = (cW - pad * 3) / 2;
      const boxH = cH - pad * 2;
      drawFitted(cCtx, state.collageImages[0], pad, pad, halfW, boxH);
      drawFitted(cCtx, state.collageImages[1], pad * 2 + halfW, pad, halfW, boxH);
    } else if (state.collageLayout === '2h') {
      const halfH = (cH - pad * 3) / 2;
      const boxW = cW - pad * 2;
      drawFitted(cCtx, state.collageImages[0], pad, pad, boxW, halfH);
      drawFitted(cCtx, state.collageImages[1], pad, pad * 2 + halfH, boxW, halfH);
    } else if (state.collageLayout === '3featured') {
      const mainW = Math.round((cW - pad * 3) * 0.58);
      const sideW = (cW - pad * 3) - mainW;
      const sideH = (cH - pad * 3) / 2;
      drawFitted(cCtx, state.collageImages[0], pad, pad, mainW, cH - pad * 2);
      drawFitted(cCtx, state.collageImages[1], pad * 2 + mainW, pad, sideW, sideH);
      drawFitted(cCtx, state.collageImages[2] || state.collageImages[0], pad * 2 + mainW, pad * 2 + sideH, sideW, sideH);
    } else if (state.collageLayout === '4grid') {
      const gW = (cW - pad * 3) / 2;
      const gH = (cH - pad * 3) / 2;
      drawFitted(cCtx, state.collageImages[0], pad, pad, gW, gH);
      drawFitted(cCtx, state.collageImages[1], pad * 2 + gW, pad, gW, gH);
      drawFitted(cCtx, state.collageImages[2] || state.collageImages[0], pad, pad * 2 + gH, gW, gH);
      drawFitted(cCtx, state.collageImages[3] || state.collageImages[1], pad * 2 + gW, pad * 2 + gH, gW, gH);
    }

    const mergedImg = new Image();
    mergedImg.onload = () => {
      unlockCompareIfLocked();
      state.image = mergedImg;
      state.source = mergedImg;
      state.original = mergedImg;
      state.rotation = 0;
      state.flipH = false;
      state.flipV = false;
      state.layers = [];
      state.selectedLayerId = null;
      state.hasMaskData = false;
      drawCanvas.width = cW;
      drawCanvas.height = cH;
      drawCtx.clearRect(0, 0, cW, cH);
      privacyCanvas.width = cW;
      privacyCanvas.height = cH;
      privacyCtx.clearRect(0, 0, cW, cH);
      resetMaskBuffer(cW, cH);
      setZoom(100, true);
      setFileName('Photo-Collage-Studio.jpg');
      applyControls();
      requestRender();
      pushHistory();
      toast('Collage created successfully!');
    };
    mergedImg.src = collageC.toDataURL('image/jpeg', 0.95);
  };

  function drawFitted(targetCtx, img, x, y, w, h) {
    if (!img) return;
    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.rect(x, y, w, h);
    targetCtx.clip();

    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    const scale = Math.max(w / imgW, h / imgH);
    const sw = imgW * scale;
    const sh = imgH * scale;
    const sx = x + (w - sw) / 2;
    const sy = y + (h - sh) / 2;

    targetCtx.drawImage(img, sx, sy, sw, sh);
    targetCtx.restore();
  }

  // ==========================================
  // CREATIVE GRADIENT OVERLAY & SYMMETRY EVENTS
  // ==========================================
  document.querySelectorAll('[data-gradient]').forEach(btn => {
    btn.addEventListener('click', () => {
      unlockCompareIfLocked();
      document.querySelectorAll('[data-gradient]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.gradient = btn.dataset.gradient;
      requestRender();
      pushHistory();
    });
  });

  $('gradientOpacity').addEventListener('input', e => {
    unlockCompareIfLocked();
    state.gradientOpacity = Number(e.target.value);
    $('gradientOpacityValue').textContent = state.gradientOpacity + '%';
    requestRender();
    scheduleHistory();
  });

  $('gradientBlend').addEventListener('change', e => {
    unlockCompareIfLocked();
    state.gradientBlend = e.target.value;
    requestRender();
    pushHistory();
  });

  document.querySelectorAll('[data-sym]').forEach(btn => {
    btn.addEventListener('click', () => {
      unlockCompareIfLocked();
      document.querySelectorAll('[data-sym]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.symmetry = btn.dataset.sym;
      requestRender();
      pushHistory();
      toast(`Symmetry: ${btn.textContent.trim()}`);
    });
  });

  // ==========================================
  // FILE LOADING (LARGE IMAGE SAFE)
  // ==========================================
  function loadFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      toast('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxDim = 2560;
      let targetW = img.naturalWidth || img.width;
      let targetH = img.naturalHeight || img.height;
      if (targetW > maxDim || targetH > maxDim) {
        const ratio = Math.min(maxDim / targetW, maxDim / targetH);
        targetW = Math.round(targetW * ratio);
        targetH = Math.round(targetH * ratio);
      }

      const normCanvas = document.createElement('canvas');
      normCanvas.width = targetW;
      normCanvas.height = targetH;
      normCanvas.getContext('2d').drawImage(img, 0, 0, targetW, targetH);
      const cleanDataUrl = normCanvas.toDataURL('image/jpeg', 0.94);

      const cleanImg = new Image();
      cleanImg.onload = () => {
        unlockCompareIfLocked();
        state.image = cleanImg;
        state.source = cleanImg;
        state.original = cleanImg;
        state.brightness = state.contrast = state.saturation = 100;
        state.warmth = 0;
        state.vignette = 0;
        state.blur = 0;
        state.sharpen = 0;
        state.grain = 0;
        state.gradient = 'none';
        state.symmetry = 'none';
        state.filter = 'none';
        state.frame = 'none';
        state.rotation = 0;
        state.flipH = state.flipV = false;
        state.zoom = 100;
        state.panX = 0;
        state.panY = 0;
        state.curves = {
          rgb: { s: 0, m: 0, h: 0 }, r: { s: 0, m: 0, h: 0 }, g: { s: 0, m: 0, h: 0 }, b: { s: 0, m: 0, h: 0 }
        };
        state.layers = [];
        state.selectedLayerId = null;
        state.hasMaskData = false;
        state.history = [];
        state.historyIndex = -1;
        drawCanvas.width = targetW;
        drawCanvas.height = targetH;
        drawCtx.clearRect(0, 0, targetW, targetH);
        privacyCanvas.width = targetW;
        privacyCanvas.height = targetH;
        privacyCtx.clearRect(0, 0, targetW, targetH);
        resetMaskBuffer(targetW, targetH);
        setFileName(file.name);
        setCropMode(false, true);
        applyControls();
        render(false);
        pushHistory();
        URL.revokeObjectURL(url);
        haptic(18);
        toast(`Loaded: ${file.name}`);
      };
      cleanImg.src = cleanDataUrl;
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      toast('Could not open this image.');
    };
    img.src = url;
  }

  $('fileInput').addEventListener('change', e => {
    if (e.target.files && e.target.files[0]) {
      loadFile(e.target.files[0]);
    }
  });

  stage.addEventListener('dragover', e => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    $('emptyState').classList.add('drag-over');
  });

  stage.addEventListener('dragleave', e => {
    e.preventDefault();
    $('emptyState').classList.remove('drag-over');
  });

  stage.addEventListener('drop', e => {
    e.preventDefault();
    $('emptyState').classList.remove('drag-over');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      loadFile(e.dataTransfer.files[0]);
    }
  });

  function loadSamplePhoto() {
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 1600;
    sampleCanvas.height = 1000;
    const sCtx = sampleCanvas.getContext('2d');

    const sky = sCtx.createLinearGradient(0, 0, 0, 1000);
    sky.addColorStop(0, '#110d29');
    sky.addColorStop(0.35, '#3b1c4c');
    sky.addColorStop(0.65, '#b84257');
    sky.addColorStop(0.85, '#f88c52');
    sky.addColorStop(1, '#ffc774');
    sCtx.fillStyle = sky;
    sCtx.fillRect(0, 0, 1600, 1000);

    const sunGrad = sCtx.createRadialGradient(800, 700, 20, 800, 700, 220);
    sunGrad.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
    sunGrad.addColorStop(0.4, 'rgba(255, 180, 80, 0.6)');
    sunGrad.addColorStop(1, 'rgba(255, 100, 50, 0)');
    sCtx.fillStyle = sunGrad;
    sCtx.beginPath();
    sCtx.arc(800, 700, 220, 0, Math.PI * 2);
    sCtx.fill();

    sCtx.fillStyle = '#21102b';
    sCtx.beginPath();
    sCtx.moveTo(0, 1000); sCtx.lineTo(0, 720); sCtx.lineTo(240, 580); sCtx.lineTo(520, 750); sCtx.lineTo(820, 520); sCtx.lineTo(1180, 740); sCtx.lineTo(1420, 610); sCtx.lineTo(1600, 700); sCtx.lineTo(1600, 1000);
    sCtx.fill();

    sCtx.fillStyle = '#0f0817';
    sCtx.beginPath();
    sCtx.moveTo(0, 1000); sCtx.lineTo(0, 820); sCtx.lineTo(340, 680); sCtx.lineTo(680, 850); sCtx.lineTo(1050, 670); sCtx.lineTo(1400, 840); sCtx.lineTo(1600, 790); sCtx.lineTo(1600, 1000);
    sCtx.fill();

    const sampleImg = new Image();
    sampleImg.onload = () => {
      unlockCompareIfLocked();
      state.image = sampleImg;
      state.source = sampleImg;
      state.original = sampleImg;
      state.brightness = state.contrast = state.saturation = 100;
      state.warmth = 0;
      state.vignette = 0;
      state.blur = 0;
      state.sharpen = 0;
      state.grain = 0;
      state.filter = 'none';
      state.frame = 'none';
      state.rotation = 0;
      state.flipH = state.flipV = false;
      state.zoom = 100;
      state.panX = 0;
      state.panY = 0;
      state.curves = {
        rgb: { s: 0, m: 0, h: 0 }, r: { s: 0, m: 0, h: 0 }, g: { s: 0, m: 0, h: 0 }, b: { s: 0, m: 0, h: 0 }
      };
      state.layers = [];
      state.selectedLayerId = null;
      state.hasMaskData = false;
      state.history = [];
      state.historyIndex = -1;
      drawCanvas.width = 1600;
      drawCanvas.height = 1000;
      drawCtx.clearRect(0, 0, 1600, 1000);
      privacyCanvas.width = 1600;
      privacyCanvas.height = 1000;
      privacyCtx.clearRect(0, 0, 1600, 1000);
      resetMaskBuffer(1600, 1000);
      setFileName('Sunset-Studio-Sample.jpg');
      setCropMode(false, true);
      applyControls();
      render(false);
      pushHistory();
      toast('Loaded sample studio landscape.');
    };
    sampleImg.src = sampleCanvas.toDataURL('image/jpeg', 0.95);
  }

  $('loadSampleBtn').addEventListener('click', loadSamplePhoto);

  // ==========================================
  // ADJUSTMENT CONTROLS
  // ==========================================
  const sliderIds = ['brightness', 'contrast', 'saturation', 'warmth', 'sharpen', 'grain', 'vignette', 'blur'];

  sliderIds.forEach(id => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('input', e => {
      unlockCompareIfLocked();
      state[id] = Number(e.target.value);
      const valEl = $(id + 'Value');
      if (valEl) {
        if (id === 'blur') valEl.textContent = state[id] + 'px';
        else if (id === 'warmth') valEl.textContent = state[id];
        else valEl.textContent = state[id] + '%';
      }
      requestRender();
      scheduleHistory();
    });
  });

  function scheduleHistory() {
    clearTimeout(historyDebounce);
    historyDebounce = setTimeout(pushHistory, 380);
  }

  function applyControls() {
    sliderIds.forEach(k => {
      const el = $(k);
      if (el) el.value = state[k];
      const valEl = $(k + 'Value');
      if (valEl) {
        if (k === 'blur') valEl.textContent = state[k] + 'px';
        else if (k === 'warmth') valEl.textContent = state[k];
        else valEl.textContent = state[k] + '%';
      }
    });

    if ($('frameStyle')) $('frameStyle').value = state.frame;
    applyCanvasViewportTransform();
    syncCurveSliders();
    drawCurveUI();

    document.querySelectorAll('.filter-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.filter === state.filter);
    });

    document.querySelectorAll('[data-gradient]').forEach(b => {
      b.classList.toggle('active', b.dataset.gradient === state.gradient);
    });

    document.querySelectorAll('[data-sym]').forEach(b => {
      b.classList.toggle('active', b.dataset.sym === state.symmetry);
    });
  }

  document.querySelectorAll('.filter-btn').forEach(b => {
    b.addEventListener('click', () => {
      if (!state.image) return toast('Open a photo first to apply filters.');
      unlockCompareIfLocked();
      state.filter = b.dataset.filter;
      document.querySelectorAll('.filter-btn').forEach(x => x.classList.toggle('active', x === b));
      requestRender();
      pushHistory();
      haptic(10);
      toast(`Filter: ${b.querySelector('.f-name')?.textContent || 'Preset'}`);
    });
  });

  if ($('frameStyle')) {
    $('frameStyle').addEventListener('change', e => {
      if (!state.image) return toast('Open a photo first.');
      unlockCompareIfLocked();
      state.frame = e.target.value;
      requestRender();
      pushHistory();
    });
  }

  if ($('resetAdjustmentsBtn')) {
    $('resetAdjustmentsBtn').addEventListener('click', () => {
      if (!state.image) return;
      unlockCompareIfLocked();
      state.brightness = state.contrast = state.saturation = 100;
      state.warmth = 0;
      state.vignette = 0;
      state.blur = 0;
      state.sharpen = 0;
      state.grain = 0;
      applyControls();
      requestRender();
      pushHistory();
      toast('Adjustments reset.');
    });
  }

  // ==========================================
  // MAGIC AUTO-ENHANCE
  // ==========================================
  function magicAutoEnhance() {
    if (!state.image) return toast('Open a photo first to use Auto-Enhance.');
    unlockCompareIfLocked();
    const metrics = analyzePixels();

    let targetBrightness = 100;
    if (metrics.avgLum < 68) {
      targetBrightness = Math.min(136, Math.round(100 + (75 - metrics.avgLum) * 0.85));
    } else if (metrics.avgLum > 195) {
      targetBrightness = Math.max(82, Math.round(100 - (metrics.avgLum - 195) * 0.75));
    } else {
      targetBrightness = 105;
    }

    let targetContrast = 100;
    if (metrics.stdContrast < 40) {
      targetContrast = Math.min(130, Math.round(100 + (48 - metrics.stdContrast) * 0.95));
    } else if (metrics.stdContrast > 82) {
      targetContrast = 104;
    } else {
      targetContrast = 114;
    }

    let targetSaturation = 100;
    if (metrics.avgSat < 25) {
      targetSaturation = Math.min(132, Math.round(100 + (32 - metrics.avgSat) * 1.1));
    } else if (metrics.avgSat > 65) {
      targetSaturation = 96;
    } else {
      targetSaturation = 112;
    }

    state.brightness = targetBrightness;
    state.contrast = targetContrast;
    state.saturation = targetSaturation;
    if (state.vignette === 0) state.vignette = 12;
    if (state.sharpen === 0) state.sharpen = 20;

    applyControls();
    requestRender();
    pushHistory();
    haptic(18);
    toast('✨ Magic Auto-Enhance applied!');
  }

  $('magicEnhanceBtn').addEventListener('click', magicAutoEnhance);
  if ($('magicEnhanceBtn2')) $('magicEnhanceBtn2').addEventListener('click', magicAutoEnhance);

  // ==========================================
  // TRANSFORMS, ZOOM & PAN
  // ==========================================
  function transform(key, value) {
    if (!state.image) return toast('Open a photo first.');
    unlockCompareIfLocked();

    if (key === 'rotation') {
      const delta = (value - state.rotation + 360) % 360;
      transformOffscreenBuffer(drawCanvas, drawCtx, delta, false, false);
      transformOffscreenBuffer(privacyCanvas, privacyCtx, delta, false, false);
      transformOffscreenBuffer(maskCanvas, maskCtx, delta, false, false);
    } else if (key === 'flipH' && value !== state.flipH) {
      transformOffscreenBuffer(drawCanvas, drawCtx, 0, true, false);
      transformOffscreenBuffer(privacyCanvas, privacyCtx, 0, true, false);
      transformOffscreenBuffer(maskCanvas, maskCtx, 0, true, false);
    } else if (key === 'flipV' && value !== state.flipV) {
      transformOffscreenBuffer(drawCanvas, drawCtx, 0, false, true);
      transformOffscreenBuffer(privacyCanvas, privacyCtx, 0, false, true);
      transformOffscreenBuffer(maskCanvas, maskCtx, 0, false, true);
    }

    state[key] = value;
    requestRender();
    pushHistory();
    haptic(10);
  }

  $('rotateLeft').onclick = () => transform('rotation', (state.rotation + 270) % 360);
  $('rotateRight').onclick = () => transform('rotation', (state.rotation + 90) % 360);
  $('flipH').onclick = () => transform('flipH', !state.flipH);
  $('flipV').onclick = () => transform('flipV', !state.flipV);

  function applyCanvasViewportTransform() {
    if ($('zoomValue')) $('zoomValue').textContent = state.zoom + '%';
    if ($('zoomValueInspector')) $('zoomValueInspector').textContent = state.zoom + '%';
    if ($('zoom')) $('zoom').value = Math.min(200, Math.max(50, state.zoom));
    canvas.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom / 100})`;
  }

  function setZoom(val, resetPan = false) {
    state.zoom = Math.max(30, Math.min(350, Math.round(val)));
    if (resetPan || state.zoom <= 100) {
      state.panX = 0;
      state.panY = 0;
    }
    applyCanvasViewportTransform();
  }

  $('zoom').addEventListener('input', e => setZoom(e.target.value));
  $('zoomInBtn').onclick = () => setZoom(state.zoom + 15);
  $('zoomOutBtn').onclick = () => setZoom(state.zoom - 15);
  $('zoomFitBtn').onclick = () => {
    setZoom(100, true);
    haptic(10);
  };

  stage.addEventListener('wheel', e => {
    if (!state.image) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 12 : -12;
      setZoom(state.zoom + delta);
    }
  }, { passive: false });

  canvas.addEventListener('dblclick', () => {
    if (!state.image || state.cropMode || state.activeTab === 'draw' || state.maskPaintMode) return;
    if (state.zoom !== 100) {
      setZoom(100, true);
      toast('Fit to screen (100%)');
    } else {
      setZoom(180);
      toast('Zoomed in (180%)');
    }
    haptic(12);
  });

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      if (state.image) {
        setZoom(100, true);
        requestRender();
      }
    }, 200);
  });

  // ==========================================
  // SOCIAL ASPECT RATIO CROP
  // ==========================================
  document.querySelectorAll('.ratio-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ratio-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.aspectRatio = btn.dataset.ratio;
      const ratioBadge = $('cropRatioBadge');
      if (ratioBadge) {
        ratioBadge.textContent = btn.querySelector('.ratio-title')?.textContent || 'Crop';
      }
      if (!state.cropMode) {
        setCropMode(true);
      }
    });
  });

  function setCropMode(on, silent = false) {
    if (on && !state.image) return toast('Open a photo first.');
    if (on) unlockCompareIfLocked();
    state.cropMode = on;
    state.cropStart = null;
    state.cropRect = null;
    $('cropBox').hidden = true;
    stage.classList.toggle('cropping', on);
    $('cropBtn').textContent = on ? 'Apply Crop' : 'Start Crop';
    if (!silent && state.image) {
      setZoom(100, true);
      requestRender();
    }
  }

  $('cropBtn').onclick = () => {
    if (!state.cropMode) {
      setCropMode(true);
      return;
    }
    if (!state.cropRect || state.cropRect.w < 12 || state.cropRect.h < 12) {
      return toast('Drag a crop box over the photo first.');
    }

    const d = dimensions();
    const baseCanvas = document.createElement('canvas');
    baseCanvas.width = d.w;
    baseCanvas.height = d.h;
    const bCtx = baseCanvas.getContext('2d');
    bCtx.translate(d.w / 2, d.h / 2);
    bCtx.rotate(state.rotation * Math.PI / 180);
    bCtx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
    bCtx.drawImage(
      state.image,
      -(state.image.naturalWidth || state.image.width) / 2,
      -(state.image.naturalHeight || state.image.height) / 2
    );

    const r = state.cropRect;
    const temp = document.createElement('canvas');
    temp.width = Math.round(r.w);
    temp.height = Math.round(r.h);
    temp.getContext('2d').drawImage(baseCanvas, r.x, r.y, r.w, r.h, 0, 0, temp.width, temp.height);

    // Crop offscreen drawing, privacy, and mask buffers to stay 100% aligned
    cropOffscreenBuffer(drawCanvas, drawCtx, r);
    cropOffscreenBuffer(privacyCanvas, privacyCtx, r);
    if (state.hasMaskData) {
      cropOffscreenBuffer(maskCanvas, maskCtx, r);
    } else {
      resetMaskBuffer(temp.width, temp.height);
    }

    const img = new Image();
    img.onload = () => {
      state.image = img;
      state.source = img;
      state.rotation = 0;
      state.flipH = false;
      state.flipV = false;
      setCropMode(false);
      requestRender();
      pushHistory();
      haptic(16);
      toast('Crop applied successfully.');
    };
    img.src = temp.toDataURL('image/png');
  };

  $('cancelCropBtn').onclick = () => {
    if (state.cropMode) setCropMode(false);
  };

  // ==========================================
  // CANVAS POINTER, MULTI-TOUCH PINCH & OVERLAY HANDLES
  // ==========================================
  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * canvas.width / rect.width,
      y: (e.clientY - rect.top) * canvas.height / rect.height
    };
  }

  function hexToRgba(hex, alpha = 1) {
    const clean = String(hex || '#17151D').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, '0');
    const num = parseInt(full, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function buildCanvasFontString(layer) {
    const style = layer.italic ? 'italic' : 'normal';
    const weight = layer.bold === false ? '400' : '700';
    const fam = layer.fontFamily || 'Sora, sans-serif';
    return `${style} ${weight} ${layer.size}px ${fam}`;
  }

  function measureSpacedLine(targetCtx, line, spacing) {
    if (!line) return 0;
    const baseW = targetCtx.measureText(line).width;
    if (!spacing || line.length <= 1) return baseW;
    return Math.max(10, baseW + spacing * (line.length - 1));
  }

  function computeTextLayerLayout(targetCtx, layer) {
    targetCtx.save();
    targetCtx.font = buildCanvasFontString(layer);
    const lines = String(layer.text || '').split(/\r?\n/);
    const spacing = Number(layer.letterSpacing || 0) * (layer.size / 48);
    const lineHeightMult = Number(layer.lineHeight || 1.2);
    const lineStep = layer.size * lineHeightMult;
    const padX = Math.max(12, layer.size * 0.28);
    const padY = Math.max(10, layer.size * 0.24);

    let maxLineW = 0;
    const lineWidths = lines.map(line => {
      const w = measureSpacedLine(targetCtx, line, spacing);
      if (w > maxLineW) maxLineW = w;
      return w;
    });
    targetCtx.restore();

    const contentW = Math.max(48, maxLineW);
    const contentH = Math.max(layer.size, (lines.length - 1) * lineStep + layer.size);
    return {
      lines,
      lineWidths,
      spacing,
      lineStep,
      contentW,
      contentH,
      boxW: contentW + padX * 2,
      boxH: contentH + padY * 1.4
    };
  }

  function drawSpacedLineText(targetCtx, line, startX, y, spacing, strokeIt) {
    if (!spacing || line.length <= 1) {
      if (strokeIt) targetCtx.strokeText(line, startX, y);
      else targetCtx.fillText(line, startX, y);
      return;
    }
    let curX = startX;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (strokeIt) targetCtx.strokeText(ch, curX, y);
      else targetCtx.fillText(ch, curX, y);
      curX += targetCtx.measureText(ch).width + spacing;
    }
  }

  function drawStyledTextLayer(targetCtx, layer, layout) {
    targetCtx.save();
    targetCtx.font = buildCanvasFontString(layer);
    targetCtx.textBaseline = 'middle';
    targetCtx.textAlign = 'left';
    targetCtx.lineJoin = 'round';

    const align = layer.align || 'center';
    const shadowBlur = Number(layer.shadowBlur ?? 6);
    const outlineScale = layer.size / 48;
    const defaultOutline = Math.max(2, layer.size / 11);
    const outlineW = layer.outlineWidth !== undefined
      ? Number(layer.outlineWidth) * outlineScale
      : defaultOutline;

    const totalH = (layout.lines.length - 1) * layout.lineStep;
    const firstY = -totalH / 2;

    layout.lines.forEach((line, idx) => {
      const lw = layout.lineWidths[idx];
      const ly = firstY + idx * layout.lineStep;
      let startX = -lw / 2;
      if (align === 'left') startX = -layout.contentW / 2;
      else if (align === 'right') startX = layout.contentW / 2 - lw;

      if (shadowBlur > 0) {
        targetCtx.save();
        targetCtx.shadowColor = 'rgba(0, 0, 0, 0.65)';
        targetCtx.shadowBlur = shadowBlur * outlineScale;
        targetCtx.shadowOffsetX = 0;
        targetCtx.shadowOffsetY = Math.max(2, shadowBlur * 0.25 * outlineScale);
        targetCtx.fillStyle = layer.color || '#ffffff';
        drawSpacedLineText(targetCtx, line, startX, ly, layout.spacing, false);
        targetCtx.restore();
      }

      if (outlineW > 0.2) {
        targetCtx.lineWidth = Math.max(1, outlineW);
        targetCtx.strokeStyle = layer.outlineColor || 'rgba(0, 0, 0, 0.72)';
        drawSpacedLineText(targetCtx, line, startX, ly, layout.spacing, true);
      }

      targetCtx.fillStyle = layer.color || '#ffffff';
      drawSpacedLineText(targetCtx, line, startX, ly, layout.spacing, false);

      if (layer.underline && lw > 0) {
        const uY = ly + layer.size * 0.44;
        const uThick = Math.max(2, layer.size * 0.065);
        targetCtx.fillStyle = layer.color || '#ffffff';
        targetCtx.fillRect(startX, uY, lw, uThick);
      }
    });

    targetCtx.restore();
  }

  function getLayerBounds(l) {
    const ox = l.x * canvas.width;
    const oy = l.y * canvas.height;
    let boxW = 80, boxH = 50;
    if (l.type === 'text') {
      const layout = computeTextLayerLayout(ctx, l);
      boxW = layout.boxW;
      boxH = layout.boxH;
    } else if (l.type === 'sticker') {
      boxW = l.size * 1.3;
      boxH = l.size * 1.3;
    }
    return { ox, oy, boxW, boxH };
  }

  function hitTestSelectedHandles(p) {
    const l = getSelectedLayer();
    if (!l || l.locked || !l.visible || (l.type !== 'text' && l.type !== 'sticker')) return null;
    const { ox, oy, boxW, boxH } = getLayerBounds(l);
    const rotRad = ((l.rotation || 0) * Math.PI) / 180;
    const dx = p.x - ox;
    const dy = p.y - oy;
    const lx = dx * Math.cos(-rotRad) - dy * Math.sin(-rotRad);
    const ly = dx * Math.sin(-rotRad) + dy * Math.cos(-rotRad);

    const hitTol = Math.max(22, canvas.width * 0.032);
    const handleR = Math.max(8, canvas.width * 0.011);

    if (Math.hypot(lx - boxW / 2, ly - boxH / 2) <= hitTol) {
      return 'resize';
    }
    const rotStemY = -boxH / 2 - handleR * 2.4;
    if (Math.hypot(lx, ly - rotStemY) <= hitTol) {
      return 'rotate';
    }
    return null;
  }

  function findLayerAt(p) {
    for (let i = state.layers.length - 1; i >= 0; i--) {
      const l = state.layers[i];
      if (!l.visible || l.locked) continue;
      if (l.type === 'text' || l.type === 'sticker') {
        const { ox, oy, boxW, boxH } = getLayerBounds(l);
        const rotRad = ((l.rotation || 0) * Math.PI) / 180;
        const dx = p.x - ox;
        const dy = p.y - oy;
        const lx = dx * Math.cos(-rotRad) - dy * Math.sin(-rotRad);
        const ly = dx * Math.sin(-rotRad) + dy * Math.cos(-rotRad);
        if (Math.abs(lx) <= boxW / 2 + 12 && Math.abs(ly) <= boxH / 2 + 12) return l.id;
      }
    }
    return null;
  }

  canvas.addEventListener('pointerdown', e => {
    if (!state.image) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 2 && !state.cropMode) {
      const pts = Array.from(activePointers.values());
      initialPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      initialPinchZoom = state.zoom;
      initialPanCenter = { x: (pts[0].x + pts[1].x) / 2 - state.panX, y: (pts[0].y + pts[1].y) / 2 - state.panY };
      state.isDrawing = false;
      state.draggingLayerId = null;
      return;
    }

    const now = Date.now();
    if (e.pointerType === 'touch' && now - lastTapTime < 280 && !state.cropMode && state.activeTab !== 'draw' && !state.maskPaintMode) {
      lastTapTime = 0;
      if (state.zoom !== 100) setZoom(100, true);
      else setZoom(180);
      haptic(12);
      return;
    }
    lastTapTime = now;

    const p = canvasPoint(e);

    if (state.cropMode) {
      state.cropStart = p;
      state.cropRect = { x: p.x, y: p.y, w: 0, h: 0 };
      canvas.setPointerCapture(e.pointerId);
      return;
    }

    if (state.maskPaintMode && state.activeTab === 'layers') {
      state.isDrawing = true;
      state.lastPoint = p;
      canvas.setPointerCapture(e.pointerId);
      paintMaskStroke(p.x, p.y);
      return;
    }

    if (state.activeTab === 'draw') {
      state.isDrawing = true;
      state.lastPoint = p;
      canvas.setPointerCapture(e.pointerId);
      drawStroke(p.x, p.y, true);
      return;
    }

    const handleHit = hitTestSelectedHandles(p);
    if (handleHit) {
      const layer = getSelectedLayer();
      state.transformHandleMode = handleHit;
      state.transformStart = {
        layerId: layer.id,
        origSize: layer.size,
        origRotation: layer.rotation || 0,
        startDist: Math.max(10, Math.hypot(p.x - layer.x * canvas.width, p.y - layer.y * canvas.height)),
        startAngle: Math.atan2(p.y - layer.y * canvas.height, p.x - layer.x * canvas.width)
      };
      canvas.setPointerCapture(e.pointerId);
      haptic(10);
      return;
    }

    const hitId = findLayerAt(p);
    if (hitId) {
      state.selectedLayerId = hitId;
      state.draggingLayerId = hitId;
      const layer = state.layers.find(l => l.id === hitId);
      state.dragOffset = {
        x: p.x - layer.x * canvas.width,
        y: p.y - layer.y * canvas.height
      };
      canvas.setPointerCapture(e.pointerId);
      syncSelectedLayerControls();
      requestRender();
      updateLayersUI();
      haptic(8);
    } else if (state.selectedLayerId) {
      state.selectedLayerId = null;
      requestRender();
      updateLayersUI();
    }
  });

  function drawStroke(x, y, isStart = false) {
    unlockCompareIfLocked();
    if (drawSubTool === 'privacy') {
      paintPrivacyStamp(x, y);
      requestRender();
      return;
    }

    drawCtx.save();
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';

    if (state.brushMode === 'eraser') {
      drawCtx.globalCompositeOperation = 'destination-out';
      drawCtx.lineWidth = state.brushSize * 1.5;
    } else if (state.brushMode === 'neon') {
      drawCtx.globalCompositeOperation = 'source-over';
      drawCtx.lineWidth = state.brushSize;
      drawCtx.strokeStyle = state.brushColor;
      drawCtx.shadowColor = state.brushColor;
      drawCtx.shadowBlur = Math.max(8, state.brushSize * 1.2);
      drawCtx.globalAlpha = state.brushOpacity / 100;
    } else if (state.brushMode === 'highlighter') {
      drawCtx.globalCompositeOperation = 'multiply';
      drawCtx.lineWidth = state.brushSize * 1.8;
      drawCtx.strokeStyle = state.brushColor;
      drawCtx.globalAlpha = Math.min(0.45, (state.brushOpacity / 100) * 0.45);
    } else {
      drawCtx.globalCompositeOperation = 'source-over';
      drawCtx.lineWidth = state.brushSize;
      drawCtx.strokeStyle = state.brushColor;
      drawCtx.globalAlpha = state.brushOpacity / 100;
    }

    if (isStart) {
      drawCtx.beginPath();
      drawCtx.arc(x, y, state.brushSize / 2, 0, Math.PI * 2);
      drawCtx.fillStyle = state.brushColor;
      drawCtx.fill();
    } else if (state.lastPoint) {
      drawCtx.beginPath();
      drawCtx.moveTo(state.lastPoint.x, state.lastPoint.y);
      drawCtx.lineTo(x, y);
      drawCtx.stroke();
    }

    drawCtx.restore();
    state.lastPoint = { x, y };
    requestRender();
  }

  canvas.addEventListener('pointermove', e => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointers.size === 2 && !state.cropMode) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (initialPinchDist > 10) {
        const scaleFactor = dist / initialPinchDist;
        state.zoom = Math.max(30, Math.min(350, Math.round(initialPinchZoom * scaleFactor)));
      }
      if (initialPanCenter) {
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        state.panX = midX - initialPanCenter.x;
        state.panY = midY - initialPanCenter.y;
      }
      applyCanvasViewportTransform();
      return;
    }

    const p = canvasPoint(e);

    if (state.isDrawing && state.maskPaintMode && state.activeTab === 'layers') {
      paintMaskStroke(p.x, p.y);
      return;
    }

    if (state.isDrawing && state.activeTab === 'draw') {
      drawStroke(p.x, p.y, false);
      return;
    }

    if (state.transformHandleMode && state.transformStart) {
      const layer = state.layers.find(l => l.id === state.transformStart.layerId);
      if (layer && !layer.locked) {
        const cx = layer.x * canvas.width;
        const cy = layer.y * canvas.height;
        if (state.transformHandleMode === 'resize') {
          const curDist = Math.max(10, Math.hypot(p.x - cx, p.y - cy));
          const ratio = curDist / state.transformStart.startDist;
          layer.size = Math.max(16, Math.min(Math.round(canvas.width * 0.45), Math.round(state.transformStart.origSize * ratio)));
          syncSelectedLayerControls();
        } else if (state.transformHandleMode === 'rotate') {
          const curAngle = Math.atan2(p.y - cy, p.x - cx);
          const degDiff = ((curAngle - state.transformStart.startAngle) * 180) / Math.PI;
          let newRot = Math.round(state.transformStart.origRotation + degDiff);
          if (Math.abs(newRot % 90) < 4) newRot = Math.round(newRot / 90) * 90;
          layer.rotation = newRot;
          syncSelectedLayerControls();
        }
        requestRender();
      }
      return;
    }

    if (state.cropMode && state.cropStart) {
      const s = state.cropStart;
      let dx = p.x - s.x;
      let dy = p.y - s.y;
      let w = Math.abs(dx);
      let h = Math.abs(dy);

      if (state.aspectRatio !== 'free') {
        let ratio = 1;
        if (state.aspectRatio === '1:1') ratio = 1;
        else if (state.aspectRatio === '4:5') ratio = 4 / 5;
        else if (state.aspectRatio === '9:16') ratio = 9 / 16;
        else if (state.aspectRatio === '16:9') ratio = 16 / 9;
        else if (state.aspectRatio === '4:3') ratio = 4 / 3;

        if (w / Math.max(1, h) > ratio) w = h * ratio;
        else h = w / ratio;
      }

      const x = dx >= 0 ? s.x : s.x - w;
      const y = dy >= 0 ? s.y : s.y - h;

      const r = {
        x: Math.max(0, Math.min(canvas.width - w, x)),
        y: Math.max(0, Math.min(canvas.height - h, y)),
        w: Math.min(canvas.width, Math.max(10, w)),
        h: Math.min(canvas.height, Math.max(10, h))
      };
      state.cropRect = r;

      const box = $('cropBox'), cr = canvas.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      box.hidden = false;
      box.style.left = (cr.left - sr.left + r.x / canvas.width * cr.width) + 'px';
      box.style.top = (cr.top - sr.top + r.y / canvas.height * cr.height) + 'px';
      box.style.width = (r.w / canvas.width * cr.width) + 'px';
      box.style.height = (r.h / canvas.height * cr.height) + 'px';
      return;
    }

    if (state.draggingLayerId !== null) {
      const layer = state.layers.find(l => l.id === state.draggingLayerId);
      if (layer && !layer.locked) {
        let nx = Math.max(0.03, Math.min(0.97, (p.x - state.dragOffset.x) / canvas.width));
        let ny = Math.max(0.03, Math.min(0.97, (p.y - state.dragOffset.y) / canvas.height));
        if (Math.abs(nx - 0.5) < 0.015) nx = 0.5;
        if (Math.abs(ny - 0.5) < 0.015) ny = 0.5;
        layer.x = nx;
        layer.y = ny;
        requestRender();
      }
    }
  });

  function handlePointerEnd(e) {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) {
      initialPinchDist = 0;
      initialPanCenter = null;
    }
    state.cropStart = null;
    if (state.isDrawing) {
      state.isDrawing = false;
      state.lastPoint = null;
      pushHistory();
    }
    if (state.transformHandleMode) {
      state.transformHandleMode = null;
      state.transformStart = null;
      pushHistory();
    }
    if (state.draggingLayerId !== null) {
      state.draggingLayerId = null;
      requestRender();
      pushHistory();
    }
  }

  canvas.addEventListener('pointerup', handlePointerEnd);
  canvas.addEventListener('pointercancel', handlePointerEnd);

  // ==========================================
  // WRITING STYLES, TEXT & STICKER OVERLAYS
  // ==========================================
  function syncWritingStyleUI() {
    if ($('textBoldBtn')) {
      $('textBoldBtn').classList.toggle('active', state.textBold);
      $('textBoldBtn').setAttribute('aria-pressed', state.textBold ? 'true' : 'false');
    }
    if ($('textItalicBtn')) {
      $('textItalicBtn').classList.toggle('active', state.textItalic);
      $('textItalicBtn').setAttribute('aria-pressed', state.textItalic ? 'true' : 'false');
    }
    if ($('textUnderlineBtn')) {
      $('textUnderlineBtn').classList.toggle('active', state.textUnderline);
      $('textUnderlineBtn').setAttribute('aria-pressed', state.textUnderline ? 'true' : 'false');
    }
    document.querySelectorAll('.fmt-align-btn').forEach(btn => {
      const isAct = btn.dataset.align === state.textAlign;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });
    document.querySelectorAll('.font-style-card').forEach(card => {
      const isAct = card.dataset.fontFamily === state.selectedFontFamily;
      card.classList.toggle('active', isAct);
      if (isAct && card.dataset.fontName) {
        state.selectedFontName = card.dataset.fontName;
      }
    });
    if ($('textFont')) {
      const matchingOpt = Array.from($('textFont').options).find(o => o.value === state.selectedFontFamily);
      if (matchingOpt) $('textFont').value = state.selectedFontFamily;
    }
    if ($('activeFontBadge')) {
      $('activeFontBadge').textContent = state.selectedFontName || 'Modern Sans Serif';
    }
    updateLiveTextPreview();
  }

  function updateLiveTextPreview() {
    const sampleEl = $('textLivePreviewSample');
    if (!sampleEl) return;
    const rawVal = $('textInput')?.value.trim();
    sampleEl.textContent = rawVal || `${state.selectedFontName} Preview`;
    sampleEl.style.fontFamily = state.selectedFontFamily;
    sampleEl.style.fontWeight = state.textBold ? '700' : '400';
    sampleEl.style.fontStyle = state.textItalic ? 'italic' : 'normal';
    sampleEl.style.textDecoration = state.textUnderline ? 'underline' : 'none';
    sampleEl.style.letterSpacing = `${Number($('textLetterSpacing')?.value || 0)}px`;
    sampleEl.style.textAlign = state.textAlign;
    const chosenColor = $('textColor')?.value || '#ffffff';
    sampleEl.style.color = chosenColor.toLowerCase() === '#ffffff' ? '#17151D' : chosenColor;
    sampleEl.style.opacity = (Number($('textOpacity')?.value || 100) / 100).toString();
    const bgOn = !!$('textBgPill')?.checked;
    if (bgOn) {
      sampleEl.style.background = $('textBgColor')?.value || '#17151D';
      sampleEl.style.color = chosenColor;
      sampleEl.style.padding = '6px 14px';
    } else {
      sampleEl.style.background = 'transparent';
      sampleEl.style.padding = '10px 10px 2px';
    }
  }

  document.querySelectorAll('.writing-cat-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const cat = tab.dataset.writingCat;
      state.writingCategory = cat;
      document.querySelectorAll('.writing-cat-tab').forEach(t => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      const hwPanel = $('fontCatHandwriting');
      const proPanel = $('fontCatProfessional');
      if (hwPanel && proPanel) {
        hwPanel.hidden = cat !== 'handwriting';
        hwPanel.classList.toggle('active', cat === 'handwriting');
        proPanel.hidden = cat !== 'professional';
        proPanel.classList.toggle('active', cat === 'professional');
      }
      haptic(8);
    });
  });

  document.querySelectorAll('.font-style-card').forEach(card => {
    card.addEventListener('click', () => {
      unlockCompareIfLocked();
      state.selectedFontFamily = card.dataset.fontFamily;
      state.selectedFontName = card.dataset.fontName || 'Custom Style';
      if (card.dataset.fontWeight === '300') {
        state.textBold = false;
      }

      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.fontFamily = state.selectedFontFamily;
        layer.fontName = state.selectedFontName;
        layer.bold = state.textBold;
        requestRender();
        pushHistory();
      }

      syncWritingStyleUI();
      haptic(10);
      toast(`Style: ${state.selectedFontName}`);
    });
  });

  if ($('textInput')) {
    $('textInput').addEventListener('input', e => {
      updateLiveTextPreview();
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        unlockCompareIfLocked();
        const val = e.target.value;
        layer.text = val || 'Text';
        layer.name = val.trim() || 'Text Layer';
        requestRender();
        updateLayersUI();
        scheduleHistory();
      }
    });

    $('textInput').addEventListener('focus', () => {
      setTimeout(() => {
        $('textInput').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 280);
    });
  }

  $('addTextBtn').onclick = () => {
    if (!state.image) return toast('Open a photo first.');
    const value = $('textInput').value.trim();
    if (!value) return toast('Type caption text first.');
    const offset = (state.layers.length % 5) * 0.04;
    const sizeScale = Number($('textSize').value) / 1000;
    const opacityVal = Number($('textOpacity')?.value || 100) / 100;

    createLayer('text', value, {
      text: value,
      x: 0.5,
      y: Math.min(0.85, 0.5 + offset),
      size: Math.max(24, Math.round(canvas.width * sizeScale)),
      color: $('textColor').value || '#ffffff',
      fontFamily: state.selectedFontFamily || 'Sora, sans-serif',
      fontName: state.selectedFontName || 'Modern Sans Serif',
      bold: state.textBold,
      italic: state.textItalic,
      underline: state.textUnderline,
      align: state.textAlign,
      opacity: opacityVal,
      letterSpacing: Number($('textLetterSpacing')?.value || 0),
      lineHeight: Number($('textLineHeight')?.value || 120) / 100,
      shadowBlur: Number($('textShadowBlur')?.value ?? 6),
      outlineColor: $('textOutlineColor')?.value || '#000000',
      outlineWidth: Number($('textOutlineWidth')?.value ?? 3),
      bgPill: !!$('textBgPill')?.checked,
      bgColor: $('textBgColor')?.value || '#17151D',
      rotation: Number($('textRotation')?.value || 0)
    });

    $('textInput').value = '';
    updateLiveTextPreview();
    haptic(14);
    toast('Text added. Drag corners to resize or top handle to rotate.');
  };

  if ($('textBoldBtn')) {
    $('textBoldBtn').addEventListener('click', () => {
      unlockCompareIfLocked();
      state.textBold = !state.textBold;
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.bold = state.textBold;
        requestRender();
        pushHistory();
      }
      syncWritingStyleUI();
    });
  }

  if ($('textItalicBtn')) {
    $('textItalicBtn').addEventListener('click', () => {
      unlockCompareIfLocked();
      state.textItalic = !state.textItalic;
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.italic = state.textItalic;
        requestRender();
        pushHistory();
      }
      syncWritingStyleUI();
    });
  }

  if ($('textUnderlineBtn')) {
    $('textUnderlineBtn').addEventListener('click', () => {
      unlockCompareIfLocked();
      state.textUnderline = !state.textUnderline;
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.underline = state.textUnderline;
        requestRender();
        pushHistory();
      }
      syncWritingStyleUI();
    });
  }

  document.querySelectorAll('.fmt-align-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      unlockCompareIfLocked();
      state.textAlign = btn.dataset.align;
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.align = state.textAlign;
        requestRender();
        pushHistory();
      }
      syncWritingStyleUI();
    });
  });

  document.querySelectorAll('.text-pos-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const layer = getSelectedLayer();
      if (!layer || (layer.type !== 'text' && layer.type !== 'sticker')) {
        return toast('Select or add a text layer first.');
      }
      if (layer.locked) return toast('Unlock layer first.');
      unlockCompareIfLocked();
      layer.x = Number(btn.dataset.tx);
      layer.y = Number(btn.dataset.ty);
      requestRender();
      pushHistory();
      haptic(10);
    });
  });

  if ($('textSize')) {
    $('textSize').addEventListener('input', e => {
      unlockCompareIfLocked();
      const val = Number(e.target.value);
      if ($('textSizeVal')) $('textSizeVal').textContent = val;
      const layer = getSelectedLayer();
      if (layer && (layer.type === 'text' || layer.type === 'sticker') && canvas.width > 0) {
        layer.size = Math.max(16, Math.round(canvas.width * (val / 1000)));
        requestRender();
        scheduleHistory();
      }
    });
  }

  if ($('textRotation')) {
    $('textRotation').addEventListener('input', e => {
      unlockCompareIfLocked();
      const val = Number(e.target.value);
      if ($('textRotationVal')) $('textRotationVal').textContent = val + '°';
      const layer = getSelectedLayer();
      if (layer && (layer.type === 'text' || layer.type === 'sticker')) {
        layer.rotation = val;
        requestRender();
        scheduleHistory();
      }
    });
  }

  if ($('textOpacity')) {
    $('textOpacity').addEventListener('input', e => {
      unlockCompareIfLocked();
      const val = Number(e.target.value);
      if ($('textOpacityVal')) $('textOpacityVal').textContent = val + '%';
      updateLiveTextPreview();
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.opacity = val / 100;
        requestRender();
        updateLayersUI();
        scheduleHistory();
      }
    });
  }

  if ($('textLetterSpacing')) {
    $('textLetterSpacing').addEventListener('input', e => {
      unlockCompareIfLocked();
      const val = Number(e.target.value);
      if ($('textLetterSpacingVal')) $('textLetterSpacingVal').textContent = val + 'px';
      updateLiveTextPreview();
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.letterSpacing = val;
        requestRender();
        scheduleHistory();
      }
    });
  }

  if ($('textLineHeight')) {
    $('textLineHeight').addEventListener('input', e => {
      unlockCompareIfLocked();
      const val = Number(e.target.value);
      const mult = val / 100;
      if ($('textLineHeightVal')) $('textLineHeightVal').textContent = mult.toFixed(2);
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.lineHeight = mult;
        requestRender();
        scheduleHistory();
      }
    });
  }

  if ($('textShadowBlur')) {
    $('textShadowBlur').addEventListener('input', e => {
      unlockCompareIfLocked();
      const val = Number(e.target.value);
      if ($('textShadowBlurVal')) $('textShadowBlurVal').textContent = val + 'px';
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.shadowBlur = val;
        requestRender();
        scheduleHistory();
      }
    });
  }

  if ($('textOutlineColor')) {
    $('textOutlineColor').addEventListener('input', e => {
      unlockCompareIfLocked();
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.outlineColor = e.target.value;
        requestRender();
        scheduleHistory();
      }
    });
  }

  if ($('textOutlineWidth')) {
    $('textOutlineWidth').addEventListener('input', e => {
      unlockCompareIfLocked();
      const val = Number(e.target.value);
      if ($('textOutlineWidthVal')) $('textOutlineWidthVal').textContent = val;
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.outlineWidth = val;
        requestRender();
        scheduleHistory();
      }
    });
  }

  if ($('textColor')) {
    $('textColor').addEventListener('input', e => {
      unlockCompareIfLocked();
      updateLiveTextPreview();
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.color = e.target.value;
        requestRender();
        scheduleHistory();
      }
    });
  }

  if ($('textFont')) {
    $('textFont').addEventListener('change', e => {
      unlockCompareIfLocked();
      state.selectedFontFamily = e.target.value;
      state.selectedFontName = e.target.options[e.target.selectedIndex]?.text || 'Custom Style';
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.fontFamily = e.target.value;
        layer.fontName = state.selectedFontName;
        requestRender();
        pushHistory();
      }
      syncWritingStyleUI();
    });
  }

  if ($('textBgPill')) {
    $('textBgPill').addEventListener('change', e => {
      unlockCompareIfLocked();
      updateLiveTextPreview();
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.bgPill = e.target.checked;
        requestRender();
        pushHistory();
      }
    });
  }

  if ($('textBgColor')) {
    $('textBgColor').addEventListener('input', e => {
      unlockCompareIfLocked();
      updateLiveTextPreview();
      const layer = getSelectedLayer();
      if (layer && layer.type === 'text') {
        layer.bgColor = e.target.value;
        requestRender();
        scheduleHistory();
      }
    });
  }

  document.querySelectorAll('.sticker-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!state.image) return toast('Open a photo first.');
      const offset = (state.layers.length % 5) * 0.04;
      createLayer('sticker', `Sticker ${btn.dataset.sticker}`, {
        text: btn.dataset.sticker,
        x: 0.5,
        y: Math.min(0.85, 0.65 + offset),
        size: Math.max(38, Math.round(canvas.width * 0.085)),
        rotation: 0
      });
      haptic(12);
      toast('Sticker added.');
    });
  });

  function removeSelectedOverlay() {
    if (!state.selectedLayerId) return toast('Tap a text or sticker on photo first.');
    unlockCompareIfLocked();
    const idx = state.layers.findIndex(l => l.id === state.selectedLayerId);
    if (idx !== -1) {
      state.layers.splice(idx, 1);
      state.selectedLayerId = state.layers.length ? state.layers[state.layers.length - 1].id : null;
      requestRender();
      pushHistory();
      toast('Item removed.');
    }
  }

  $('removeOverlayBtn').onclick = removeSelectedOverlay;

  $('clearOverlaysBtn').onclick = () => {
    if (!state.layers.length) return toast('No text or stickers to clear.');
    unlockCompareIfLocked();
    state.layers = [];
    state.selectedLayerId = null;
    requestRender();
    pushHistory();
    toast('Cleared all overlays.');
  };

  syncWritingStyleUI();

  // ==========================================
  // BEFORE / AFTER COMPARISON
  // ==========================================
  function unlockCompareIfLocked() {
    if (state.compareLocked || state.comparing) {
      state.compareLocked = false;
      state.comparing = false;
      updateCompareButtonUI();
    }
  }

  function setComparing(on) {
    if (!state.original) return;
    state.comparing = on;
    updateCompareButtonUI();
    requestRender();
  }

  function updateCompareButtonUI() {
    const active = state.comparing || state.compareLocked;
    const btn = $('stageCompareBtn');
    const lbl = $('stageCompareLabel');
    if (btn) {
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    if (lbl) {
      lbl.textContent = active ? 'Original' : 'Compare';
    }
  }

  if ($('stageCompareBtn')) {
    $('stageCompareBtn').addEventListener('click', () => {
      if (!state.original) return toast('Open a photo first.');
      state.compareLocked = !state.compareLocked;
      haptic(10);
      updateCompareButtonUI();
      requestRender();
    });
  }

  const compareHoldBtn = $('compareBtn');
  if (compareHoldBtn) {
    compareHoldBtn.addEventListener('pointerdown', () => setComparing(true));
    compareHoldBtn.addEventListener('pointerup', () => setComparing(false));
    compareHoldBtn.addEventListener('pointerleave', () => setComparing(false));
  }

  if ($('compareToggleBtn')) {
    $('compareToggleBtn').addEventListener('pointerdown', () => setComparing(true));
    $('compareToggleBtn').addEventListener('pointerup', () => setComparing(false));
    $('compareToggleBtn').addEventListener('pointerleave', () => setComparing(false));
  }

  // ==========================================
  // KEYBOARD SHORTCUTS
  // ==========================================
  window.addEventListener('keydown', e => {
    const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);

    if (e.key === 'Escape') {
      if (!$('exportModal').hidden) closeExportModal();
      if (!$('chatDrawer').hidden) $('chatDrawer').hidden = true;
      if (state.cropMode) setCropMode(false);
      return;
    }

    if (isInput) return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      openExportModal();
      return;
    }

    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      setComparing(true);
      return;
    }

    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (state.selectedLayerId) {
        e.preventDefault();
        removeSelectedOverlay();
      }
    }
  });

  window.addEventListener('keyup', e => {
    if (e.code === 'Space') setComparing(false);
  });

  $('undoBtn').onclick = undo;
  $('redoBtn').onclick = redo;
  if ($('undoBtnMobile')) $('undoBtnMobile').onclick = undo;
  if ($('redoBtnMobile')) $('redoBtnMobile').onclick = redo;

  // ==========================================
  // PROFESSIONAL EXPORT MODAL
  // ==========================================
  function renderExportCanvas() {
    render(true, state.exportMime === 'image/png' && state.exportPngTransparent);
    const outW = Math.max(32, Math.min(8000, Number($('exportWidthInput')?.value) || canvas.width));
    const outH = Math.max(32, Math.min(8000, Number($('exportHeightInput')?.value) || canvas.height));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const oCtx = outCanvas.getContext('2d');
    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = 'high';
    oCtx.drawImage(canvas, 0, 0, outW, outH);
    render(false);
    return outCanvas;
  }

  function openExportModal() {
    if (!state.image) return toast('Open a photo first to export.');
    unlockCompareIfLocked();
    render(false);
    $('exportModal').hidden = false;
    state.exportWidth = canvas.width;
    state.exportHeight = canvas.height;
    if ($('exportWidthInput')) $('exportWidthInput').value = canvas.width;
    if ($('exportHeightInput')) $('exportHeightInput').value = canvas.height;
    $('exportDimensions').textContent = `${canvas.width} × ${canvas.height} px`;
    updateExportEstimate();
  }

  function closeExportModal() {
    $('exportModal').hidden = true;
    if ($('exportProgressWrap')) $('exportProgressWrap').hidden = true;
  }

  $('openExportBtn').onclick = openExportModal;
  $('closeExportBtn').onclick = closeExportModal;
  $('exportModal').addEventListener('click', e => {
    if (e.target === $('exportModal')) closeExportModal();
  });

  if ($('exportRatioLockBtn')) {
    $('exportRatioLockBtn').addEventListener('click', () => {
      state.exportRatioLocked = !state.exportRatioLocked;
      $('exportRatioLockBtn').classList.toggle('active', state.exportRatioLocked);
    });
  }

  if ($('exportOrigResBtn')) {
    $('exportOrigResBtn').addEventListener('click', () => {
      if (!state.image) return;
      $('exportWidthInput').value = canvas.width;
      $('exportHeightInput').value = canvas.height;
      updateExportEstimate();
    });
  }

  if ($('exportWidthInput')) {
    $('exportWidthInput').addEventListener('input', () => {
      if (state.exportRatioLocked && canvas.width > 0) {
        const w = Number($('exportWidthInput').value) || canvas.width;
        $('exportHeightInput').value = Math.max(1, Math.round(w * (canvas.height / canvas.width)));
      }
      clearTimeout(exportDebounce);
      exportDebounce = setTimeout(updateExportEstimate, 200);
    });
  }

  if ($('exportHeightInput')) {
    $('exportHeightInput').addEventListener('input', () => {
      if (state.exportRatioLocked && canvas.height > 0) {
        const h = Number($('exportHeightInput').value) || canvas.height;
        $('exportWidthInput').value = Math.max(1, Math.round(h * (canvas.width / canvas.height)));
      }
      clearTimeout(exportDebounce);
      exportDebounce = setTimeout(updateExportEstimate, 200);
    });
  }

  if ($('exportPngTransparent')) {
    $('exportPngTransparent').addEventListener('change', e => {
      state.exportPngTransparent = e.target.checked;
      updateExportEstimate();
    });
  }

  document.querySelectorAll('.format-pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.format-pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.exportMime = btn.dataset.format;
      state.exportExt = btn.dataset.ext;
      $('exportExtTag').textContent = '.' + state.exportExt;

      const isPng = state.exportMime === 'image/png';
      $('qualityGroup').style.opacity = isPng ? '0.4' : '1';
      $('qualityGroup').style.pointerEvents = isPng ? 'none' : 'auto';
      if ($('pngTransparentRow')) {
        $('pngTransparentRow').style.display = isPng ? 'flex' : 'none';
      }

      updateExportEstimate();
    });
  });

  $('exportQuality').addEventListener('input', e => {
    state.exportQuality = Number(e.target.value) / 100;
    $('exportQualityValue').textContent = e.target.value + '%';
    clearTimeout(exportDebounce);
    exportDebounce = setTimeout(updateExportEstimate, 150);
  });

  function updateExportEstimate() {
    if (!state.image) return;
    const outCanvas = renderExportCanvas();
    $('exportDimensions').textContent = `${outCanvas.width} × ${outCanvas.height} px`;

    if ($('exportPreviewImg')) {
      $('exportPreviewImg').src = outCanvas.toDataURL(state.exportMime, Math.min(0.85, state.exportQuality));
    }

    outCanvas.toBlob(blob => {
      if (!blob) return;
      const kb = blob.size / 1024;
      const sizeStr = kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${Math.round(kb)} KB`;
      $('exportFileSize').textContent = `~${sizeStr}`;
    }, state.exportMime, state.exportQuality);
  }

  $('downloadConfirmBtn').onclick = () => {
    if (!state.image) return;
    const progWrap = $('exportProgressWrap');
    const progBar = $('exportProgressBar');
    if (progWrap && progBar) {
      progWrap.hidden = false;
      progBar.style.width = '35%';
    }

    setTimeout(() => {
      const outCanvas = renderExportCanvas();
      if (progBar) progBar.style.width = '80%';

      outCanvas.toBlob(blob => {
        if (!blob) {
          if (progWrap) progWrap.hidden = true;
          return toast('Export failed. Try lowering resolution.');
        }
        const blobUrl = URL.createObjectURL(blob);
        const rawName = $('exportFilename').value.trim() || 'your-edits-photo';
        const cleanName = rawName.replace(/[^a-zA-Z0-9_-]/g, '_');
        const a = document.createElement('a');
        a.download = `${cleanName}.${state.exportExt}`;
        a.href = blobUrl;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);

        if (progBar) progBar.style.width = '100%';
        haptic(22);
        setTimeout(() => {
          closeExportModal();
          toast(`Export complete: ${cleanName}.${state.exportExt}`);
        }, 250);
      }, state.exportMime, state.exportQuality);
    }, 60);
  };

  $('copyClipboardBtn').onclick = async () => {
    if (!state.image) return;
    try {
      const outCanvas = renderExportCanvas();
      outCanvas.toBlob(async blob => {
        if (!blob) return toast('Clipboard copy failed.');
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          haptic(15);
          toast('Photo copied to clipboard!');
        } else {
          toast('Clipboard image copy not supported in this browser.');
        }
      }, 'image/png');
    } catch (e) {
      toast('Could not copy image to clipboard.');
    }
  };

  // ==========================================
  // PROJECT AUTOSAVE & RECOVERY
  // ==========================================
  if ($('hapticToggleBtn')) {
    const syncHapticBtn = () => {
      $('hapticToggleBtn').textContent = state.hapticEnabled ? '📳 Haptic Feedback: ON' : '🔕 Haptic Feedback: OFF';
    };
    syncHapticBtn();
    $('hapticToggleBtn').addEventListener('click', () => {
      state.hapticEnabled = !state.hapticEnabled;
      localStorage.setItem('ye_haptics', state.hapticEnabled ? 'on' : 'off');
      syncHapticBtn();
      if (state.hapticEnabled) haptic(18);
      toast(state.hapticEnabled ? 'Haptic feedback enabled' : 'Haptic feedback disabled');
    });
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    $('saveStatus').textContent = 'Unsaved';
    $('saveDot').classList.add('unsaved');
    saveTimer = setTimeout(() => saveProject(false), 900);
  }

  async function saveProject(showToast = true) {
    if (!state.image) return;
    const data = {
      originalImage: getBaseImageDataUrl(state.original),
      currentImage: getBaseImageDataUrl(state.source),
      fileName: state.fileName,
      savedAt: Date.now(),
      state: {
        brightness: state.brightness,
        contrast: state.contrast,
        saturation: state.saturation,
        warmth: state.warmth,
        vignette: state.vignette,
        blur: state.blur,
        sharpen: state.sharpen,
        grain: state.grain,
        filter: state.filter,
        frame: state.frame,
        rotation: state.rotation,
        flipH: state.flipH,
        flipV: state.flipV,
        gradient: state.gradient,
        gradientOpacity: state.gradientOpacity,
        gradientBlend: state.gradientBlend,
        symmetry: state.symmetry,
        curves: state.curves,
        layers: state.layers,
        hasMaskData: state.hasMaskData,
        drawData: drawCanvas.width > 0 ? drawCanvas.toDataURL('image/png') : null,
        privacyData: privacyCanvas.width > 0 ? privacyCanvas.toDataURL('image/png') : null,
        maskData: state.hasMaskData && maskCanvas.width > 0 ? maskCanvas.toDataURL('image/png') : null
      }
    };

    try {
      await dbSaveProject('latestProject', data);
      $('saveStatus').textContent = 'Saved';
      $('saveDot').classList.remove('unsaved');
      if (showToast) {
        haptic(14);
        toast('Studio project saved safely.');
      }
    } catch (e) {
      try {
        localStorage.setItem('yourEditsProject', JSON.stringify(data));
        $('saveStatus').textContent = 'Saved';
        $('saveDot').classList.remove('unsaved');
        if (showToast) toast('Studio project saved.');
      } catch (lsErr) {
        $('saveStatus').textContent = 'Storage full';
        if (showToast) toast('Browser storage is full. Please export/download your photo.');
      }
    }
  }

  $('saveBtn').onclick = () => saveProject(true);

  $('resetBtn').onclick = () => {
    if (!state.image) return toast('Open a photo first.');
    unlockCompareIfLocked();
    state.image = state.original;
    state.source = state.original;
    state.brightness = state.contrast = state.saturation = 100;
    state.warmth = 0;
    state.vignette = 0;
    state.blur = 0;
    state.sharpen = 0;
    state.grain = 0;
    state.gradient = 'none';
    state.symmetry = 'none';
    state.filter = 'none';
    state.frame = 'none';
    state.rotation = 0;
    state.flipH = state.flipV = false;
    state.curves = {
      rgb: { s: 0, m: 0, h: 0 }, r: { s: 0, m: 0, h: 0 }, g: { s: 0, m: 0, h: 0 }, b: { s: 0, m: 0, h: 0 }
    };
    state.layers = [];
    state.selectedLayerId = null;
    state.hasMaskData = false;
    const d = dimensions();
    drawCanvas.width = d.w; drawCanvas.height = d.h;
    drawCtx.clearRect(0, 0, d.w, d.h);
    privacyCanvas.width = d.w; privacyCanvas.height = d.h;
    privacyCtx.clearRect(0, 0, d.w, d.h);
    resetMaskBuffer(d.w, d.h);
    setZoom(100, true);
    setCropMode(false, true);
    applyControls();
    requestRender();
    pushHistory();
    haptic(16);
    toast('All edits reset to original photo.');
  };

  $('clearBtn').onclick = async () => {
    unlockCompareIfLocked();
    state.image = null;
    state.source = null;
    state.original = null;
    state.layers = [];
    state.selectedLayerId = null;
    state.hasMaskData = false;
    state.history = [];
    state.historyIndex = -1;
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    privacyCtx.clearRect(0, 0, privacyCanvas.width, privacyCanvas.height);
    setCropMode(false, true);
    canvas.hidden = true;
    $('emptyState').hidden = false;
    $('imageInfo').textContent = 'No image loaded';
    $('canvasMessage').textContent = 'Upload a photo to begin editing';
    setFileName('Untitled Photo');
    localStorage.removeItem('yourEditsProject');
    await dbDeleteProject('latestProject');
    updateHistoryButtons();
    toast('Canvas cleared.');
  };

  // ==========================================
  // 3-PANEL NAVIGATION & INSPECTOR TABS
  // ==========================================
  const tabTitles = {
    adjust: 'Adjustments & Curves',
    filters: 'Filters & Creative FX',
    crop: 'Crop & Collage Grid',
    draw: 'Draw & Privacy Blur',
    overlays: 'Text, Meme & Watermark',
    layers: 'Layers & Masking',
    project: 'Studio Project'
  };

  document.querySelectorAll('.rail-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.tab;
      state.activeTab = tabId;

      if (tabId !== 'layers' && state.maskPaintMode) {
        state.maskPaintMode = false;
        if ($('maskPaintToggleBtn')) {
          $('maskPaintToggleBtn').classList.remove('active');
          $('maskPaintToggleBtn').textContent = '🖌️ Mask Brush: OFF';
        }
      }

      document.querySelectorAll('.rail-btn').forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
      });

      document.querySelectorAll('.inspector-panel').forEach(p => {
        p.classList.remove('active');
      });

      const targetPanel = $('panel' + tabId.charAt(0).toUpperCase() + tabId.slice(1));
      if (targetPanel) targetPanel.classList.add('active');

      $('inspectorTitle').textContent = tabTitles[tabId] || 'Inspector';
      $('studioInspector').classList.remove('collapsed');

      stage.classList.toggle('drawing', tabId === 'draw' || state.maskPaintMode);
      if (tabId === 'layers') updateLayersUI();
      if (tabId === 'adjust') drawCurveUI();
      haptic(8);
    });
  });

  $('toggleInspectorBtn').addEventListener('click', () => {
    $('studioInspector').classList.toggle('collapsed');
  });

  // ==========================================
  // PHOTO EDIT RATING CHAT ENGINE
  // ==========================================
  const chatDrawer = $('chatDrawer'), chatMessages = $('chatMessages');

  $('openChatBtn').onclick = () => {
    chatDrawer.hidden = false;
    haptic(10);
    if (state.image && chatMessages.children.length === 1) {
      rateCurrentEdit();
    }
  };

  $('closeChatBtn').onclick = () => {
    chatDrawer.hidden = true;
  };

  function appendMessage(html, sender = 'bot') {
    const div = document.createElement('div');
    div.className = `msg ${sender}`;
    div.innerHTML = html;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function analyzePixels() {
    render(true);
    const thumbCanvas = document.createElement('canvas');
    const maxW = 240;
    const scale = Math.min(1, maxW / canvas.width);
    thumbCanvas.width = Math.max(40, Math.round(canvas.width * scale));
    thumbCanvas.height = Math.max(40, Math.round(canvas.height * scale));
    const tCtx = thumbCanvas.getContext('2d');
    tCtx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
    const thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.8);

    const data = tCtx.getImageData(0, 0, thumbCanvas.width, thumbCanvas.height).data;
    render(false);

    let lumSum = 0, lumSqSum = 0, satSum = 0;
    const totalPixels = data.length / 4;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lumSum += lum;
      lumSqSum += lum * lum;

      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      satSum += sat;
    }

    const avgLum = lumSum / totalPixels;
    const stdContrast = Math.sqrt(Math.max(0, lumSqSum / totalPixels - avgLum * avgLum));
    const avgSat = (satSum / totalPixels) * 100;

    let score = 8.5;
    const notes = [];
    const tips = [];

    if (avgLum < 65) {
      score -= 1.2;
      notes.push('Photo is slightly underexposed/dark');
      tips.push('Increase Brightness to around 115%–125% or lift Midtones in RGB Curves.');
    } else if (avgLum > 205) {
      score -= 1.3;
      notes.push('Highlights are overexposed/blown out');
      tips.push('Lower Brightness to 85%–95% or pull down Highlights in RGB Curves.');
    } else {
      score += 0.4;
      notes.push('Lighting balance is natural and well-exposed');
    }

    if (stdContrast < 35) {
      score -= 0.9;
      notes.push('Dynamic range is somewhat flat');
      tips.push('Boost Contrast to 115%–130% to add visual depth.');
    } else if (stdContrast > 85) {
      score -= 0.7;
      notes.push('Contrast is relatively harsh');
      tips.push('Softly reduce Contrast to 95%–105% for smoother transitions.');
    } else {
      score += 0.4;
      notes.push('Contrast and tonal range are crisp and well-defined');
    }

    if (avgSat > 68 && state.filter !== 'grayscale(1)') {
      score -= 0.8;
      notes.push('Colors appear slightly over-saturated');
      tips.push('Lower Saturation to 88%–95% for more natural color harmony.');
    } else if (avgSat < 15 && state.filter !== 'grayscale(1)' && !state.filter.includes('sepia')) {
      score -= 0.5;
      notes.push('Colors appear somewhat muted');
      tips.push('Slightly increase Saturation or try the Vivid filter.');
    } else {
      score += 0.3;
      notes.push('Color grading and saturation look balanced');
    }

    if (state.blur > 2) {
      score -= 1.0;
      notes.push(`Blur (${state.blur}px) has reduced overall sharpness`);
      tips.push('Keep Blur at 0px or 1px for crisp studio output.');
    }

    if (hasActiveCurves()) score += 0.3;
    if (state.sharpen >= 10 && state.sharpen <= 40) score += 0.3;
    if (state.grain >= 8 && state.grain <= 35) score += 0.2;
    if (state.vignette >= 10 && state.vignette <= 40) score += 0.2;
    if (state.frame !== 'none') score += 0.2;
    if (state.layers.length > 0) score += 0.2;

    score = Math.max(3.5, Math.min(9.9, Number(score.toFixed(1))));

    return {
      thumbUrl,
      score,
      avgLum: Math.round(avgLum),
      stdContrast: Math.round(stdContrast),
      avgSat: Math.round(avgSat),
      notes,
      tips
    };
  }

  function rateCurrentEdit() {
    if (!state.image) {
      appendMessage('Open or upload a photo first, then I will analyze its edits and provide a rating score!');
      return;
    }
    const res = analyzePixels();
    const verdict = res.score >= 8.8 ? 'Studio-Grade Edit! 🔥' : res.score >= 7.5 ? 'Clean & Balanced Edit 👍' : 'Good Base, Needs Polish ✨';
    const tipHtml = res.tips.length
      ? `<br><br><b>Pro Tip:</b> ${res.tips[0]}`
      : '<br><br><b>Verdict:</b> This photo is ready for publishing or sharing!';

    appendMessage(
      `<img class="chat-thumb" src="${res.thumbUrl}" alt="Edited preview">` +
      `<div class="score-badge">⭐ Rating: ${res.score} / 10 — ${verdict}</div><br>` +
      `• ${res.notes.join('<br>• ')}` +
      tipHtml
    );
  }

  function giveImprovementTips() {
    if (!state.image) {
      appendMessage('Open a photo first so I can inspect its pixels and provide specific tips.');
      return;
    }
    const res = analyzePixels();
    if (!res.tips.length) {
      appendMessage('Your edit is already well-balanced! Consider trying subtle <b>RGB Curves</b> or <b>Film Grain (15%)</b> for an editorial film look.');
    } else {
      appendMessage(`<b>Recommended Studio Adjustments:</b><br>• ${res.tips.join('<br>• ')}`);
    }
  }

  $('rateNowBtn').onclick = () => {
    appendMessage('Rate my current edit', 'user');
    setTimeout(rateCurrentEdit, 200);
  };

  $('tipsBtn').onclick = () => {
    appendMessage('How can I improve this edit?', 'user');
    setTimeout(giveImprovementTips, 200);
  };

  $('autoFixBtn').onclick = () => {
    appendMessage('Auto-balance my photo', 'user');
    setTimeout(() => {
      magicAutoEnhance();
      appendMessage('⚡ <b>Auto-Balance applied!</b> Tap <b>"Rate Current Edit"</b> to view your new score.');
    }, 200);
  };

  $('chatForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('chatInput').value.trim();
    if (!q) return;
    appendMessage(q.replace(/</g, '&lt;'), 'user');
    $('chatInput').value = '';

    setTimeout(() => {
      if (!state.image) {
        appendMessage('The studio canvas is empty—upload a photo first, then I can review it.');
        return;
      }
      const lower = q.toLowerCase();
      if (lower.includes('rate') || lower.includes('score') || lower.includes('review') || lower.includes('check')) {
        rateCurrentEdit();
      } else if (lower.includes('tip') || lower.includes('improve') || lower.includes('better') || lower.includes('suggest')) {
        giveImprovementTips();
      } else if (lower.includes('auto') || lower.includes('fix') || lower.includes('enhance')) {
        magicAutoEnhance();
        appendMessage('✨ <b>Auto-Enhance has been applied!</b>');
      } else if (lower.includes('light') || lower.includes('bright') || lower.includes('dark')) {
        const res = analyzePixels();
        appendMessage(`Current brightness intensity: <b>${res.avgLum}/255</b> (Slider: ${state.brightness}%).`);
      } else if (lower.includes('color') || lower.includes('saturation')) {
        const res = analyzePixels();
        appendMessage(`Color saturation level: <b>${res.avgSat}%</b>.`);
      } else {
        rateCurrentEdit();
      }
    }, 220);
  });

  // ==========================================
  // INITIALIZATION & AUTOSAVE RECOVERY
  // ==========================================
  drawCurveUI();
  (async () => {
    try {
      let data = null;
      try {
        data = await dbLoadProject('latestProject');
      } catch (_) {}
      if (!data) {
        const saved = localStorage.getItem('yourEditsProject');
        if (saved) data = JSON.parse(saved);
      }
      if (data) {
        const baseSrc = data.currentImage || data.image;
        const origSrc = data.originalImage || baseSrc;
        if (baseSrc) {
          const img = new Image();
          img.onload = () => {
            const origImg = new Image();
            origImg.onload = () => {
              state.image = img;
              state.source = img;
              state.original = origImg;
              if (data.state) {
                const s = data.state;
                Object.assign(state, {
                  brightness: s.brightness ?? 100,
                  contrast: s.contrast ?? 100,
                  saturation: s.saturation ?? 100,
                  warmth: s.warmth ?? 0,
                  vignette: s.vignette ?? 0,
                  blur: s.blur ?? 0,
                  sharpen: s.sharpen ?? 0,
                  grain: s.grain ?? 0,
                  filter: s.filter ?? 'none',
                  frame: s.frame ?? 'none',
                  rotation: s.rotation ?? 0,
                  flipH: !!s.flipH,
                  flipV: !!s.flipV,
                  gradient: s.gradient ?? 'none',
                  gradientOpacity: s.gradientOpacity ?? 40,
                  gradientBlend: s.gradientBlend ?? 'overlay',
                  symmetry: s.symmetry ?? 'none',
                  curves: s.curves || state.curves,
                  layers: s.layers || [],
                  hasMaskData: !!s.hasMaskData
                });
                const d = dimensions();
                drawCanvas.width = d.w; drawCanvas.height = d.h;
                privacyCanvas.width = d.w; privacyCanvas.height = d.h;
                resetMaskBuffer(d.w, d.h);
                if (s.drawData) {
                  const di = new Image();
                  di.onload = () => { drawCtx.drawImage(di, 0, 0); requestRender(); };
                  di.src = s.drawData;
                }
                if (s.privacyData) {
                  const pi = new Image();
                  pi.onload = () => { privacyCtx.drawImage(pi, 0, 0); requestRender(); };
                  pi.src = s.privacyData;
                }
                if (s.maskData && s.hasMaskData) {
                  const mi = new Image();
                  mi.onload = () => {
                    maskCtx.clearRect(0, 0, d.w, d.h);
                    maskCtx.drawImage(mi, 0, 0);
                    requestRender();
                  };
                  mi.src = s.maskData;
                }
              }
              if (data.fileName) setFileName(data.fileName);
              applyControls();
              render(false);
              pushHistory();
              toast('Restored your previous studio session.');
            };
            origImg.src = origSrc;
          };
          img.src = baseSrc;
        }
      }
    } catch (e) {
      console.warn('Could not restore saved studio project', e);
    }
  })();
})();

// ==========================================
// INTERACTIVE HELP CENTER & CONTEXTUAL TIPS
// ==========================================
(() => {
  'use strict';

  const helpModal = document.getElementById('helpModal');
  const openHelpBtn = document.getElementById('openHelpBtn');
  if (!helpModal || !openHelpBtn) return;

  const closeHelpBtn = document.getElementById('closeHelpBtn');
  const helpDoneBtn = document.getElementById('helpDoneBtn');
  const helpBackBtn = document.getElementById('helpBackBtn');
  const helpPrevTutBtn = document.getElementById('helpPrevTutBtn');
  const helpNextTutBtn = document.getElementById('helpNextTutBtn');
  const helpDetailNav = document.getElementById('helpDetailNav');
  const helpSearchWrap = document.getElementById('helpSearchWrap');
  const helpSearchInput = document.getElementById('helpSearchInput');
  const helpSearchClear = document.getElementById('helpSearchClear');
  const helpHomeView = document.getElementById('helpHomeView');
  const helpDetailView = document.getElementById('helpDetailView');
  const helpCategoryGrid = document.getElementById('helpCategoryGrid');
  const helpFaqList = document.getElementById('helpFaqList');
  const helpModalTitle = document.getElementById('helpModalTitle');
  const helpModalSub = document.getElementById('helpModalSub');

  const tutorials = [
    {
      id: 'getting-started',
      icon: '🚀',
      title: '1. Getting Started',
      summary: 'Learn the 3-panel workspace layout, Undo/Redo, and Before/After compare.',
      demoLabel: 'Workspace Overview',
      demoBadge: 'Canvas + Bottom/Left Rail + Inspector',
      steps: [
        'Use the top bar to Undo/Redo mistakes, open Help, check your AI Edit Score, or Export your finished photo.',
        'Switch between tool categories using the bottom bar on mobile (or left rail on desktop): Adjust, Filters & FX, Crop & Grid, Draw & Blur, Text & Meme, Layers, and Project.',
        'Tap the Compare button above the canvas anytime to toggle between your Original photo and your Edited version.'
      ],
      tip: 'Everything runs 100% locally in your browser—your photos are never uploaded to any external server.'
    },
    {
      id: 'upload-photo',
      icon: '📤',
      title: '2. Upload Photo',
      summary: 'Select an image from your phone/PC, drag-and-drop, or test with a sample.',
      demoLabel: 'Supported Formats',
      demoBadge: 'JPG • PNG • WEBP',
      steps: [
        'Tap "Choose from Device" in the center dropzone or tap the Upload icon in the top bar.',
        'Select any JPG, PNG, or WebP photo from your gallery or files.',
        'Want to practice first? Tap "Try Sample Photo" on the empty canvas to load a studio landscape immediately.'
      ],
      tip: 'Ultra-large photos are automatically optimized up to 2560px so editing stays smooth on mobile devices.'
    },
    {
      id: 'filters',
      icon: '🎨',
      title: '3. Filters & Presets',
      summary: 'Apply 1-click aesthetic color looks like Vivid, B&W, Sepia, Drama, and Cool.',
      demoLabel: 'Filters & FX Tab',
      demoBadge: '9 Studio Presets',
      steps: [
        'Open the "Filters & FX" tab from the tool navigation bar.',
        'Tap any preset swatch (B&W, Sepia, Vivid, Warm, Drama, Fade, Cool) to preview it live on your photo.',
        'Tap "Original" at any time to remove the filter without losing your other edits.'
      ],
      tip: 'Combine a subtle filter with a Gallery White or Cinema Black border frame at the bottom of the Filters tab.'
    },
    {
      id: 'effects',
      icon: '✨',
      title: '4. Effects, Gradients & Symmetry',
      summary: 'Add duotone gradient overlays, mirror reflections, and 1-click Auto-Enhance.',
      demoLabel: 'Creative FX Controls',
      demoBadge: 'Overlay • Screen • Quad Mirror',
      steps: [
        'In "Filters & FX", pick a Gradient Overlay (Sunset, Cyberpunk, Golden, Emerald, Vintage) and adjust Overlay Opacity.',
        'Change the Blend Mode (Overlay, Screen, Multiply, Soft Light) to blend colors naturally with your photo.',
        'Use "Mirror & Symmetry" to create horizontal, vertical, or 4-way kaleidoscope reflections.'
      ],
      tip: 'Need a fast fix? Tap "Auto-Enhance Photo" inside the Adjust tab to automatically balance exposure and contrast.'
    },
    {
      id: 'text-tool',
      icon: '🔤',
      title: '5. Text Tool, Stickers & Watermark',
      summary: 'Add custom text, resize/rotate on canvas, create memes, and stamp watermarks.',
      demoLabel: 'Interactive Layer Handles',
      demoBadge: 'Drag Corner = Resize • Top Dot = Rotate',
      steps: [
        'Open the "Text & Meme" tab, type your caption, choose a Font and Color, and tap "Add Text".',
        'Drag the text directly on the photo to move it (pink guide lines help you snap to exact center).',
        'Drag the purple bottom-right corner handle to resize, or the pink top handle to rotate freely.'
      ],
      tip: 'Toggle "Add Dark Highlight Pill Behind Text" to make captions readable over bright backgrounds.'
    },
    {
      id: 'crop',
      icon: '✂️',
      title: '6. Crop & Collage Grid',
      summary: 'Trim photos using Instagram/YouTube aspect ratios or build multi-photo collages.',
      demoLabel: 'Aspect Ratio Presets',
      demoBadge: '1:1 • 4:5 • 9:16 • 16:9',
      steps: [
        'Go to the "Crop & Grid" tab and choose a preset ratio (1:1 Instagram, 4:5 Portrait, 9:16 Reels/Story, 16:9 YouTube) or Freeform.',
        'Tap "Start Crop", drag across the photo to frame your subject using the Rule-of-Thirds grid, then tap "Apply Crop".',
        'Scroll down in the same tab to combine 2 to 4 photos into a clean Photo Collage.'
      ],
      tip: 'Tap "Cancel Crop" if you change your mind before applying.'
    },
    {
      id: 'rotate',
      icon: '🔄',
      title: '7. Rotate & Flip',
      summary: 'Rotate photos in 90° steps or mirror them horizontally and vertically.',
      demoLabel: 'Transform Controls',
      demoBadge: '↶ 90° Left • ↷ 90° Right • Flip H/V',
      steps: [
        'Open the "Crop & Grid" tab and scroll to "Transform & Orientation".',
        'Tap "Rotate Left" or "Rotate Right" to turn your image in 90-degree increments.',
        'Use "Flip H" (horizontal) to fix mirrored selfies or "Flip V" (vertical) to invert upside-down shots.'
      ],
      tip: 'All your existing text and sticker layers stay aligned when you rotate or flip.'
    },
    {
      id: 'zoom',
      icon: '🔍',
      title: '8. Zoom & Pan',
      summary: 'Inspect fine details using pinch-to-zoom, double-tap, or the top zoom bar.',
      demoLabel: 'Touch & Desktop Gestures',
      demoBadge: 'Pinch • Double-Tap • + / − / Fit',
      steps: [
        'On touchscreens, pinch outward with two fingers to zoom in up to 350%, and drag with two fingers to pan around.',
        'Double-tap anywhere on the photo to quickly toggle between 100% Fit and 180% close-up view.',
        'You can also use the −, +, and Fit buttons in the stage bar above the canvas.'
      ],
      tip: 'Tap "Fit" anytime to reset zoom and center the photo back into view.'
    },
    {
      id: 'adjustments',
      icon: '🎚️',
      title: '9. Adjustments, RGB Curves & Blur',
      summary: 'Fine-tune brightness, contrast, saturation, warmth, sharpness, film grain, and curves.',
      demoLabel: 'Tone & Detail Sliders',
      demoBadge: 'Live Histogram + RGB Curves',
      steps: [
        'Open the "Adjust" tab to control Brightness, Contrast, Saturation, and Warmth.',
        'Use Sharpen (Clarity), Film Grain, Vignette, and Soft Blur for texture and depth.',
        'For pro color grading, drag the Shadows, Midtones, and Highlights handles on the RGB Tone Curve graph.'
      ],
      tip: 'Use the "Draw & Blur" tab if you want to pixelate or blur only a specific face or number plate instead of the whole image.'
    },
    {
      id: 'save-download',
      icon: '💾',
      title: '10. Save & Download',
      summary: 'Export high-resolution JPG, PNG, or WebP files, copy to clipboard, or autosave.',
      demoLabel: 'Export Studio Dialog',
      demoBadge: 'JPG • PNG (Transparent) • WebP',
      steps: [
        'Tap the purple "Export" button in the top-right corner of the editor.',
        'Select your preferred format (JPG for photos, PNG for lossless/transparent overlays, WebP for compact web size) and set Quality.',
        'Customize the file name or resolution if needed, then tap "Download Photo" (or "Copy Image").'
      ],
      tip: 'Your current session also auto-saves locally in your browser so you can resume later.'
    }
  ];

  const faqs = [
    {
      q: 'Why is my downloaded photo blurry or low quality?',
      a: 'Open the Export menu, select JPG or PNG, set the Quality slider to 92%–100%, and ensure Output Resolution is set to "Original Size".'
    },
    {
      q: 'How do I undo a mistake or reset everything?',
      a: 'Tap the Undo arrow in the top bar (or press Ctrl+Z). To revert the entire photo back to how it started, open the "Project" tab and tap "Reset All Edits".'
    },
    {
      q: 'How do I move, resize, or delete text and stickers?',
      a: 'Tap directly on the text or sticker on the canvas to select it. Drag the center to move, drag the bottom-right dot to resize, drag the top pink dot to rotate, or tap "Remove Selected" in the Text & Meme tab.'
    },
    {
      q: 'Are my personal photos uploaded to any server?',
      a: 'No. YOUR EDITS processes every pixel directly inside your browser on your own device. Your photos remain 100% private.'
    },
    {
      q: 'How does the AI Edit Rating Assistant work?',
      a: 'Tap the Chat/Rate icon in the top bar and select "Rate Current Edit". It analyzes your photo’s pixel brightness, dynamic contrast, and color saturation to give a score out of 10 with tailored tips.'
    }
  ];

  const contextualTips = {
    adjust: 'Tip: Adjust Brightness & Contrast first, or tap Auto-Enhance for instant 1-click balancing.',
    filters: 'Tip: Tap any aesthetic filter swatch, then layer a subtle Gradient Overlay or Border Frame below.',
    crop: 'Tip: Pick a social aspect ratio (1:1, 4:5, 9:16), tap Start Crop, and drag across your photo.',
    draw: 'Tip: Switch between Standard, Neon Glow, Eraser, or use Privacy Mosaic to hide sensitive details.',
    overlays: 'Tip: Tap any added text or sticker on the canvas to drag, resize from the corner, or rotate.',
    layers: 'Tip: Reorder, lock, change blend modes, or turn on Mask Brush to hide/reveal edits selectively.',
    project: 'Tip: Your edits auto-save in this browser. Tap Save Project Now before closing for peace of mind.'
  };

  let currentTutorialIndex = -1;

  function renderCategories(filterText = '') {
    const q = filterText.trim().toLowerCase();
    const filteredTuts = tutorials.filter(t =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      t.steps.some(s => s.toLowerCase().includes(q))
    );

    if (!filteredTuts.length) {
      helpCategoryGrid.innerHTML = `<div class="help-empty-search" style="grid-column:1/-1;">No tutorials matched "<b>${filterText.replace(/</g, '&lt;')}</b>". Try searching for <i>crop</i>, <i>filters</i>, <i>text</i>, or <i>export</i>.</div>`;
    } else {
      helpCategoryGrid.innerHTML = filteredTuts.map(t => {
        const origIdx = tutorials.findIndex(item => item.id === t.id);
        return `
          <button type="button" class="help-cat-card" data-tut-idx="${origIdx}">
            <div class="help-cat-ico" aria-hidden="true">${t.icon}</div>
            <div class="help-cat-info">
              <strong>${t.title}</strong>
              <span>${t.summary}</span>
            </div>
          </button>
        `;
      }).join('');
    }

    const filteredFaqs = faqs.filter(f =>
      !q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
    );

    helpFaqList.innerHTML = filteredFaqs.length
      ? filteredFaqs.map((f, i) => `
          <details class="help-faq-item" ${q && i === 0 ? 'open' : ''}>
            <summary>${f.q}</summary>
            <p>${f.a}</p>
          </details>
        `).join('')
      : `<div class="help-empty-search">No matching FAQs found.</div>`;
  }

  function showTutorialDetail(idx) {
    const t = tutorials[idx];
    if (!t) return;
    currentTutorialIndex = idx;

    helpHomeView.hidden = true;
    helpSearchWrap.hidden = true;
    helpDetailView.hidden = false;
    helpBackBtn.hidden = false;
    helpDetailNav.hidden = false;

    helpModalTitle.textContent = t.title;
    helpModalSub.textContent = `Step-by-step guide (${idx + 1} of ${tutorials.length})`;

    helpPrevTutBtn.disabled = idx <= 0;
    helpNextTutBtn.disabled = idx >= tutorials.length - 1;

    helpDetailView.innerHTML = `
      <div class="help-detail-card">
        <div class="help-detail-hero">
          <div class="help-detail-badge" aria-hidden="true">${t.icon}</div>
          <div>
            <h4>${t.title}</h4>
            <p>${t.summary}</p>
          </div>
        </div>
        <div class="help-visual-demo">
          <span>📍 ${t.demoLabel}</span>
          <span class="help-demo-pill">${t.demoBadge}</span>
        </div>
        <ol class="help-steps-list">
          ${t.steps.map(step => `<li>${step}</li>`).join('')}
        </ol>
        <div class="help-pro-note">
          <strong>💡 Pro Tip:</strong> ${t.tip}
        </div>
      </div>
    `;
  }

  function showHelpHome() {
    currentTutorialIndex = -1;
    helpDetailView.hidden = true;
    helpBackBtn.hidden = true;
    helpDetailNav.hidden = true;
    helpSearchWrap.hidden = false;
    helpHomeView.hidden = false;
    helpModalTitle.textContent = 'YOUR EDITS Help Center';
    helpModalSub.textContent = 'Interactive guides, tool walkthroughs & FAQs';
  }

  function openHelpModal() {
    showHelpHome();
    helpSearchInput.value = '';
    helpSearchClear.hidden = true;
    renderCategories('');
    helpModal.hidden = false;
  }

  function closeHelpModal() {
    helpModal.hidden = true;
  }

  openHelpBtn.addEventListener('click', openHelpModal);
  closeHelpBtn.addEventListener('click', closeHelpModal);
  helpDoneBtn.addEventListener('click', closeHelpModal);
  helpBackBtn.addEventListener('click', showHelpHome);

  helpPrevTutBtn.addEventListener('click', () => {
    if (currentTutorialIndex > 0) showTutorialDetail(currentTutorialIndex - 1);
  });

  helpNextTutBtn.addEventListener('click', () => {
    if (currentTutorialIndex < tutorials.length - 1) showTutorialDetail(currentTutorialIndex + 1);
  });

  helpCategoryGrid.addEventListener('click', e => {
    const card = e.target.closest('.help-cat-card');
    if (!card) return;
    const idx = Number(card.dataset.tutIdx);
    if (!Number.isNaN(idx)) showTutorialDetail(idx);
  });

  helpSearchInput.addEventListener('input', e => {
    const val = e.target.value;
    helpSearchClear.hidden = !val;
    renderCategories(val);
  });

  helpSearchClear.addEventListener('click', () => {
    helpSearchInput.value = '';
    helpSearchClear.hidden = true;
    renderCategories('');
    helpSearchInput.focus();
  });

  helpModal.addEventListener('click', e => {
    if (e.target === helpModal) closeHelpModal();
  });

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !helpModal.hidden) {
      closeHelpModal();
    }
  });

  const contextualTipBtn = document.getElementById('contextualTipBtn');
  const contextualTipBanner = document.getElementById('contextualTipBanner');
  const contextualTipText = document.getElementById('contextualTipText');
  const closeContextualTipBtn = document.getElementById('closeContextualTipBtn');

  function syncContextualTip() {
    const activeRail = document.querySelector('.rail-btn.active');
    const tabKey = activeRail ? activeRail.dataset.tab : 'adjust';
    if (contextualTipText && contextualTips[tabKey]) {
      contextualTipText.textContent = contextualTips[tabKey];
    }
  }

  if (contextualTipBtn && contextualTipBanner) {
    contextualTipBtn.addEventListener('click', () => {
      syncContextualTip();
      const willShow = contextualTipBanner.hidden;
      contextualTipBanner.hidden = !willShow;
      contextualTipBtn.classList.toggle('active', willShow);
    });

    if (closeContextualTipBtn) {
      closeContextualTipBtn.addEventListener('click', () => {
        contextualTipBanner.hidden = true;
        contextualTipBtn.classList.remove('active');
      });
    }

    document.querySelectorAll('.rail-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        setTimeout(syncContextualTip, 0);
      });
    });
  }
})();