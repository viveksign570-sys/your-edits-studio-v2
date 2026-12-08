import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdjustIcon,
  AutoToneIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  CollageIcon,
  CompareIcon,
  CropIcon,
  DrawIcon,
  EraserIcon,
  ExportIcon,
  FiltersIcon,
  FitIcon,
  FolderOpenIcon,
  GridIcon,
  GuidesIcon,
  HelpIcon,
  HistogramIcon,
  HomeIcon,
  ImageFrameIcon,
  LayersIcon,
  MoveIcon,
  ProjectIcon,
  RedoIcon,
  ResetIcon,
  ShapesIcon,
  TextIcon,
  UndoIcon,
  UploadIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from './icons/StudioIcons';
import {
  createDefaultDocumentState,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_COLOR_GRADING,
  DEFAULT_CURVES,
  type ActiveGuideLine,
  type AdjustmentsState,
  type BgRemovalConfig,
  type CanvasBgMode,
  type CollageLayoutId,
  type CollageSlot,
  type CollageState,
  type ColorGradingState,
  type CropHandle,
  type CurveChannel,
  type DrawToolKind,
  type EditorDocumentState,
  type EditorTab,
  type HistoryEntry,
  type InteractionMode,
  type Rect,
  type RetouchToolKind,
  type SavedProjectPayload,
  type StudioLayer,
  type VectorShapeKind,
} from '../types/editor';
import {
  clampPanOffset,
  computeConstrainedCropRect,
  computeSmartGuides,
  createDefaultCropRect,
  evaluatePhotoHeuristics,
  hasActiveCurves,
  imageRectToStageRect,
  remapLayersAfterCrop,
  remapLayersAfterFlip,
  remapLayersAfterRotate,
  screenToImage,
  updateCropRectByHandle,
  type PhotoHeuristicResult,
} from '../engine/geometry';
import {
  drawHistogramCanvas,
  getLayerBoundingBox,
  getTransformedDimensions,
  renderStudioCanvas,
} from '../engine/canvasRenderer';
import {
  computeLocalBackgroundMask,
  sampleBorderBackgroundColor,
} from '../engine/backgroundRemover';
import {
  deleteStudioProject,
  loadStudioProject,
  saveStudioProject,
} from '../engine/storage';
import {
  generateStudioSubjectDataUrl,
  generateSunsetLandscapeDataUrl,
} from '../engine/samplePhotos';
import samplePictureImg from '../assets/images/compare_alpine_monograph_1796747323617.jpg';
import sampleSubjectImg from '../assets/images/studio_camera_subject_1796747325272.jpg';
import { AdjustPanel } from './panels/AdjustPanel';
import { FiltersPanel } from './panels/FiltersPanel';
import { CropGridPanel } from './panels/CropGridPanel';
import { DrawBlurPanel } from './panels/DrawBlurPanel';
import { TextMemePanel } from './panels/TextMemePanel';
import { StickersShapesPanel } from './panels/StickersShapesPanel';
import { BgRetouchPanel } from './panels/BgRetouchPanel';
import { CollagePanel } from './panels/CollagePanel';
import { LayersPanel } from './panels/LayersPanel';
import { ProjectPanel } from './panels/ProjectPanel';
import { ExportModal } from './modals/ExportModal';
import { HelpModal } from './modals/HelpModal';
import { PhotoRatingDrawer } from './modals/PhotoRatingDrawer';

interface EditorWorkspaceProps {
  initialTab?: string;
  onNavigateHome: () => void;
}

const MAX_HISTORY = 25;

const TOOL_TABS: Array<{
  id: EditorTab;
  label: string;
  shortLabel: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'adjust', label: 'Adjust', shortLabel: 'Adjust', Icon: AdjustIcon },
  { id: 'filters', label: 'Filters & FX', shortLabel: 'Filters', Icon: FiltersIcon },
  { id: 'crop', label: 'Crop & Grid', shortLabel: 'Crop', Icon: CropIcon },
  { id: 'draw', label: 'Draw & Blur', shortLabel: 'Draw', Icon: DrawIcon },
  { id: 'text', label: 'Text & Meme', shortLabel: 'Text', Icon: TextIcon },
  { id: 'stickers', label: 'Stickers', shortLabel: 'Stickers', Icon: ShapesIcon },
  { id: 'bg', label: 'BG & Retouch', shortLabel: 'BG/Fix', Icon: EraserIcon },
  { id: 'collage', label: 'Collage', shortLabel: 'Collage', Icon: CollageIcon },
  { id: 'layers', label: 'Layers', shortLabel: 'Layers', Icon: LayersIcon },
  { id: 'project', label: 'Project', shortLabel: 'Project', Icon: ProjectIcon },
];

const DEFAULT_BG_CONFIG: BgRemovalConfig = {
  active: false,
  applied: false,
  mode: 'auto-edge',
  targetColor: [27, 59, 92],
  tolerance: 42,
  feather: 4,
  previewBg: 'checker',
  refineAction: 'erase',
  refineBrushSize: 34,
};

function createEmptyCollage(): CollageState {
  return {
    layout: '2v',
    slots: Array.from({ length: 6 }, () => ({ src: null, offsetX: 0, offsetY: 0, scale: 1 })),
    spacing: 14,
    cornerRadius: 4,
    backgroundColor: '#141413',
  };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image data.'));
    img.src = src;
  });
}

function createBlankCanvas(w: number, h: number, fillWhite = false): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  if (fillWhite) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
  }
  return c;
}

function cloneOffscreenCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = createBlankCanvas(src.width, src.height);
  c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}

function isCanvasEmpty(canvas: HTMLCanvasElement | null): boolean {
  if (!canvas || canvas.width === 0 || canvas.height === 0) return true;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return true;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < data.length; i += 16) {
    if (data[i] > 0) return false;
  }
  return true;
}

function cropOffscreenBuffer(
  src: HTMLCanvasElement,
  oldW: number,
  oldH: number,
  crop: Rect,
  fillWhiteDefault = false
): HTMLCanvasElement {
  const out = createBlankCanvas(crop.w, crop.h, fillWhiteDefault);
  if (src.width === 0 || src.height === 0) return out;
  const scaleX = src.width / Math.max(1, oldW);
  const scaleY = src.height / Math.max(1, oldH);
  const ctx = out.getContext('2d')!;
  if (fillWhiteDefault) ctx.clearRect(0, 0, crop.w, crop.h);
  ctx.drawImage(
    src,
    crop.x * scaleX,
    crop.y * scaleY,
    crop.w * scaleX,
    crop.h * scaleY,
    0,
    0,
    crop.w,
    crop.h
  );
  return out;
}

function rotateOffscreenBuffer(src: HTMLCanvasElement, deltaDeg: 90 | 270, fillWhite = false): HTMLCanvasElement {
  const out = createBlankCanvas(src.height, src.width, fillWhite);
  const ctx = out.getContext('2d')!;
  if (fillWhite) ctx.clearRect(0, 0, out.width, out.height);
  ctx.save();
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((deltaDeg * Math.PI) / 180);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  ctx.restore();
  return out;
}

function flipOffscreenBuffer(src: HTMLCanvasElement, axis: 'h' | 'v'): HTMLCanvasElement {
  const out = createBlankCanvas(src.width, src.height);
  const ctx = out.getContext('2d')!;
  ctx.save();
  ctx.translate(axis === 'h' ? src.width : 0, axis === 'v' ? src.height : 0);
  ctx.scale(axis === 'h' ? -1 : 1, axis === 'v' ? -1 : 1);
  ctx.drawImage(src, 0, 0);
  ctx.restore();
  return out;
}

function getCollageSlotRects(
  layout: CollageLayoutId,
  width: number,
  height: number,
  gap: number
): Rect[] {
  const pad = gap;
  const iw = width - pad * 2;
  const ih = height - pad * 2;

  if (layout === '2v') {
    const cw = (iw - gap) / 2;
    return [
      { x: pad, y: pad, w: cw, h: ih },
      { x: pad + cw + gap, y: pad, w: cw, h: ih },
    ];
  }
  if (layout === '2h') {
    const ch = (ih - gap) / 2;
    return [
      { x: pad, y: pad, w: iw, h: ch },
      { x: pad, y: pad + ch + gap, w: iw, h: ch },
    ];
  }
  if (layout === '3featured') {
    const leftW = (iw - gap) * 0.56;
    const rightW = iw - gap - leftW;
    const rightH = (ih - gap) / 2;
    return [
      { x: pad, y: pad, w: leftW, h: ih },
      { x: pad + leftW + gap, y: pad, w: rightW, h: rightH },
      { x: pad + leftW + gap, y: pad + rightH + gap, w: rightW, h: rightH },
    ];
  }
  if (layout === '3cols') {
    const cw = (iw - gap * 2) / 3;
    return [
      { x: pad, y: pad, w: cw, h: ih },
      { x: pad + cw + gap, y: pad, w: cw, h: ih },
      { x: pad + (cw + gap) * 2, y: pad, w: cw, h: ih },
    ];
  }
  if (layout === '4grid') {
    const cw = (iw - gap) / 2;
    const ch = (ih - gap) / 2;
    return [
      { x: pad, y: pad, w: cw, h: ch },
      { x: pad + cw + gap, y: pad, w: cw, h: ch },
      { x: pad, y: pad + ch + gap, w: cw, h: ch },
      { x: pad + cw + gap, y: pad + ch + gap, w: cw, h: ch },
    ];
  }
  // 6grid (3x2)
  const cw = (iw - gap * 2) / 3;
  const ch = (ih - gap) / 2;
  return [
    { x: pad, y: pad, w: cw, h: ch },
    { x: pad + cw + gap, y: pad, w: cw, h: ch },
    { x: pad + (cw + gap) * 2, y: pad, w: cw, h: ch },
    { x: pad, y: pad + ch + gap, w: cw, h: ch },
    { x: pad + cw + gap, y: pad + ch + gap, w: cw, h: ch },
    { x: pad + (cw + gap) * 2, y: pad + ch + gap, w: cw, h: ch },
  ];
}

function drawShapeToContext(
  ctx: CanvasRenderingContext2D,
  tool: DrawToolKind,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  size: number,
  opacity: number
): void {
  ctx.save();
  ctx.globalAlpha = opacity / 100;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (tool === 'line') {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  } else if (tool === 'rect') {
    ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
  } else if (tool === 'circle') {
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const rx = Math.max(2, Math.abs(x2 - x1) / 2);
    const ry = Math.max(2, Math.abs(y2 - y1) / 2);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tool === 'arrow') {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLen = Math.max(16, size * 3.2);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
  }
  ctx.restore();
}

export const EditorWorkspace: React.FC<EditorWorkspaceProps> = ({ initialTab, onNavigateHome }) => {
  const validInitialTab: EditorTab = TOOL_TABS.some((t) => t.id === initialTab)
    ? (initialTab as EditorTab)
    : 'adjust';

  // Core document & media state
  const [doc, setDoc] = useState<EditorDocumentState>(() => createDefaultDocumentState());
  const [hasImage, setHasImage] = useState(false);
  const [imageDims, setImageDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [renderTick, setRenderTick] = useState(0);

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<EditorTab>(validInitialTab);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('move');
  const [canvasBg, setCanvasBg] = useState<CanvasBgMode>('checker');
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Viewport transform (Move Mode & Zoom)
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [actualSizeMode, setActualSizeMode] = useState(false);
  const [isPanning, setIsPanning] = useState(false);

  // Crop Mode state
  const [cropAspect, setCropAspect] = useState<string>('free');
  const [cropRect, setCropRect] = useState<Rect | null>(null);
  const [cropStageRect, setCropStageRect] = useState<Rect | null>(null);

  // Selected layer & Smart Guides
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [activeGuides, setActiveGuides] = useState<ActiveGuideLine[]>([]);
  const [dragPositionLabel, setDragPositionLabel] = useState<string | null>(null);

  // Draw & Blur tool state
  const [drawTool, setDrawTool] = useState<DrawToolKind>('brush');
  const [brushSize, setBrushSize] = useState(18);
  const [brushOpacity, setBrushOpacity] = useState(100);
  const [brushColor, setBrushColor] = useState('#E04F26');
  const [pixelBlockSize, setPixelBlockSize] = useState(14);
  const [shapeDraft, setShapeDraft] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);

  // Retouch & Mask state
  const [retouchTool, setRetouchTool] = useState<RetouchToolKind>('heal');
  const [retouchBrushSize, setRetouchBrushSize] = useState(36);
  const [retouchStrength, setRetouchStrength] = useState(60);
  const [maskAction, setMaskAction] = useState<'hide' | 'reveal'>('hide');
  const [maskEdge, setMaskEdge] = useState<'soft' | 'hard'>('soft');
  const [maskBrushSize, setMaskBrushSize] = useState(48);

  // Background Remover state
  const [bgConfig, setBgConfig] = useState<BgRemovalConfig>(DEFAULT_BG_CONFIG);
  const [bgProcessing, setBgProcessing] = useState(false);
  const [bgRemovedPercent, setBgRemovedPercent] = useState<number | null>(null);
  const [bgError, setBgError] = useState<string | null>(null);

  // Collage state
  const [collage, setCollage] = useState<CollageState>(() => createEmptyCollage());

  // Modals & Drawers
  const [exportOpen, setExportOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [heuristicResult, setHeuristicResult] = useState<PhotoHeuristicResult | null>(null);

  // History & Storage
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [historyLen, setHistoryLen] = useState(0);
  const [saveStatus, setSaveStatus] = useState('Not saved yet');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [hasSavedSession, setHasSavedSession] = useState(false);
  const [savedSessionName, setSavedSessionName] = useState<string>('');

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Refs for images, canvases, history & pointer tracking
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const histogramCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const originalImageRef = useRef<HTMLImageElement | null>(null);
  const baseImageRef = useRef<HTMLImageElement | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(createBlankCanvas(1, 1));
  const privacyCanvasRef = useRef<HTMLCanvasElement>(createBlankCanvas(1, 1));
  const retouchCanvasRef = useRef<HTMLCanvasElement>(createBlankCanvas(1, 1));
  const maskCanvasRef = useRef<HTMLCanvasElement>(createBlankCanvas(1, 1, true));
  const bgAlphaCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgPreviewSnapshotRef = useRef<HTMLCanvasElement | null>(null);

  const historyRef = useRef<HistoryEntry[]>([]);
  const historyIdxRef = useRef<number>(-1);
  const docRef = useRef<EditorDocumentState>(doc);
  docRef.current = doc;

  // Pointer interaction refs
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{
    dist: number;
    zoom: number;
    midX: number;
    midY: number;
    panX: number;
    panY: number;
  } | null>(null);

  const dragActionRef = useRef<
    | null
    | { kind: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
    | { kind: 'layer-move'; layerId: string; offsetX: number; offsetY: number }
    | { kind: 'layer-resize'; layerId: string; startDist: number; origSize: number; origW?: number; origH?: number }
    | { kind: 'layer-rotate'; layerId: string; centerX: number; centerY: number }
    | { kind: 'crop-handle'; handle: CropHandle; startImgPt: { x: number; y: number }; origRect: Rect }
    | { kind: 'crop-create'; startImgPt: { x: number; y: number } }
    | { kind: 'draw-free'; lastX: number; lastY: number }
    | { kind: 'draw-shape'; startX: number; startY: number }
    | { kind: 'retouch'; lastX: number; lastY: number }
    | { kind: 'mask'; lastX: number; lastY: number }
    | { kind: 'bg-refine'; lastX: number; lastY: number }
  >(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3000);
  }, []);

  const bumpRender = useCallback(() => {
    setRenderTick((t) => t + 1);
  }, []);

  // Check if a saved session exists on mount
  useEffect(() => {
    let mounted = true;
    loadStudioProject().then((saved) => {
      if (!mounted || !saved) return;
      if (saved.currentImage || saved.originalImage) {
        setHasSavedSession(true);
        setSavedSessionName(saved.fileName || 'Saved Project');
        if (saved.savedAt) setLastSavedAt(saved.savedAt);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Push snapshot to Undo/Redo stack
  const pushHistory = useCallback((nextDoc?: EditorDocumentState) => {
    const baseImg = baseImageRef.current;
    if (!baseImg) return;
    const docSnap: EditorDocumentState = JSON.parse(JSON.stringify(nextDoc ?? docRef.current));
    const entry: HistoryEntry = {
      doc: docSnap,
      currentImageSrc: baseImg.src,
      drawData: isCanvasEmpty(drawCanvasRef.current) ? null : drawCanvasRef.current.toDataURL('image/png'),
      privacyData: isCanvasEmpty(privacyCanvasRef.current) ? null : privacyCanvasRef.current.toDataURL('image/png'),
      retouchData: isCanvasEmpty(retouchCanvasRef.current) ? null : retouchCanvasRef.current.toDataURL('image/png'),
      maskData: docSnap.hasMaskData ? maskCanvasRef.current.toDataURL('image/png') : null,
      bgAlphaData:
        docSnap.bgRemovalApplied && bgAlphaCanvasRef.current
          ? bgAlphaCanvasRef.current.toDataURL('image/png')
          : null,
    };

    const truncated = historyRef.current.slice(0, historyIdxRef.current + 1);
    truncated.push(entry);
    if (truncated.length > MAX_HISTORY) {
      truncated.shift();
    }
    historyRef.current = truncated;
    historyIdxRef.current = truncated.length - 1;
    setHistoryIdx(historyIdxRef.current);
    setHistoryLen(truncated.length);
  }, []);

  const restoreHistoryEntry = useCallback(async (entry: HistoryEntry) => {
    try {
      const img = await loadImageElement(entry.currentImageSrc);
      baseImageRef.current = img;
      const dims = getTransformedDimensions(img, entry.doc.rotation);
      setImageDims(dims);

      const loadInto = async (dataUrl: string | null, w: number, h: number, fillWhite = false) => {
        const c = createBlankCanvas(w, h, fillWhite);
        if (dataUrl) {
          const bufImg = await loadImageElement(dataUrl);
          const ctx = c.getContext('2d')!;
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(bufImg, 0, 0, w, h);
        }
        return c;
      };

      drawCanvasRef.current = await loadInto(entry.drawData, dims.w, dims.h, false);
      privacyCanvasRef.current = await loadInto(entry.privacyData, dims.w, dims.h, false);
      retouchCanvasRef.current = await loadInto(entry.retouchData, dims.w, dims.h, false);
      maskCanvasRef.current = await loadInto(entry.maskData, dims.w, dims.h, true);
      if (entry.bgAlphaData) {
        bgAlphaCanvasRef.current = await loadInto(entry.bgAlphaData, dims.w, dims.h, false);
      } else {
        bgAlphaCanvasRef.current = null;
      }

      const clonedDoc: EditorDocumentState = JSON.parse(JSON.stringify(entry.doc));
      setDoc(clonedDoc);
      setBgConfig((prev) => ({ ...prev, active: false, applied: clonedDoc.bgRemovalApplied }));
      setHasImage(true);
      setCropRect(null);
      if (interactionMode === 'crop') setInteractionMode('move');
      bumpRender();
    } catch {
      showToast('Could not restore history state.');
    }
  }, [bumpRender, interactionMode, showToast]);

  const handleUndo = useCallback(() => {
    if (historyIdxRef.current <= 0) return;
    historyIdxRef.current -= 1;
    setHistoryIdx(historyIdxRef.current);
    restoreHistoryEntry(historyRef.current[historyIdxRef.current]);
    showToast('Undid last action');
  }, [restoreHistoryEntry, showToast]);

  const handleRedo = useCallback(() => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    historyIdxRef.current += 1;
    setHistoryIdx(historyIdxRef.current);
    restoreHistoryEntry(historyRef.current[historyIdxRef.current]);
    showToast('Redid action');
  }, [restoreHistoryEntry, showToast]);

  // Load new photo into editor
  const loadPhotoFromDataUrl = useCallback(
    async (dataUrl: string, fileName: string) => {
      try {
        const img = await loadImageElement(dataUrl);
        // Normalize massive camera images safely to max 2560px working bitmap for smooth real-time editing
        let workingImg = img;
        const maxSide = 2560;
        if (img.naturalWidth > maxSide || img.naturalHeight > maxSide) {
          const scale = maxSide / Math.max(img.naturalWidth, img.naturalHeight);
          const cw = Math.round(img.naturalWidth * scale);
          const ch = Math.round(img.naturalHeight * scale);
          const c = createBlankCanvas(cw, ch);
          c.getContext('2d')!.drawImage(img, 0, 0, cw, ch);
          workingImg = await loadImageElement(c.toDataURL('image/png'));
        }

        originalImageRef.current = workingImg;
        baseImageRef.current = workingImg;
        const w = workingImg.naturalWidth;
        const h = workingImg.naturalHeight;

        drawCanvasRef.current = createBlankCanvas(w, h);
        privacyCanvasRef.current = createBlankCanvas(w, h);
        retouchCanvasRef.current = createBlankCanvas(w, h);
        maskCanvasRef.current = createBlankCanvas(w, h, true);
        bgAlphaCanvasRef.current = null;
        bgPreviewSnapshotRef.current = null;

        const freshDoc = createDefaultDocumentState(fileName);
        docRef.current = freshDoc;
        setDoc(freshDoc);
        setImageDims({ w, h });
        setHasImage(true);
        setSelectedLayerId(null);
        setCropRect(null);
        setInteractionMode('move');
        setZoom(1);
        setPanX(0);
        setPanY(0);
        setActualSizeMode(false);
        setCompareOriginal(false);
        setBgConfig(DEFAULT_BG_CONFIG);
        setBgRemovedPercent(null);
        setBgError(null);
        setHeuristicResult(null);

        historyRef.current = [];
        historyIdxRef.current = -1;
        pushHistory(freshDoc);
        bumpRender();
        showToast(`Loaded "${fileName}" (${w} × ${h}px)`);
      } catch {
        showToast('Could not read that image file. Please try a valid JPG, PNG, or WebP.');
      }
    },
    [bumpRender, pushHistory, showToast]
  );

  const handleOpenFile = useCallback(
    (file: File | undefined | null) => {
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast('Unsupported file type. Please choose a JPG, PNG, or WebP image.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          loadPhotoFromDataUrl(reader.result, file.name);
        }
      };
      reader.onerror = () => showToast('Failed to read file from device.');
      reader.readAsDataURL(file);
    },
    [loadPhotoFromDataUrl, showToast]
  );

  // Save Project to IndexedDB (+ localStorage fallback)
  const handleSaveProject = useCallback(
    async (silent = false) => {
      const origImg = originalImageRef.current;
      const baseImg = baseImageRef.current;
      if (!origImg || !baseImg) {
        if (!silent) showToast('Open a photo first to save a project.');
        return;
      }
      try {
        const now = Date.now();
        const payload: SavedProjectPayload = {
          version: 2,
          fileName: docRef.current.fileName,
          savedAt: now,
          originalImage: origImg.src,
          currentImage: baseImg.src,
          doc: JSON.parse(JSON.stringify(docRef.current)),
          drawData: isCanvasEmpty(drawCanvasRef.current) ? null : drawCanvasRef.current.toDataURL('image/png'),
          privacyData: isCanvasEmpty(privacyCanvasRef.current) ? null : privacyCanvasRef.current.toDataURL('image/png'),
          retouchData: isCanvasEmpty(retouchCanvasRef.current) ? null : retouchCanvasRef.current.toDataURL('image/png'),
          maskData: docRef.current.hasMaskData ? maskCanvasRef.current.toDataURL('image/png') : null,
          bgAlphaData:
            docRef.current.bgRemovalApplied && bgAlphaCanvasRef.current
              ? bgAlphaCanvasRef.current.toDataURL('image/png')
              : null,
        };
        const backend = await saveStudioProject(payload);
        setLastSavedAt(now);
        setHasSavedSession(true);
        setSavedSessionName(payload.fileName);
        setSaveStatus(backend === 'indexeddb' ? 'Saved locally (IndexedDB)' : 'Saved locally (Browser Storage)');
        if (!silent) showToast('Project saved locally on your device!');
      } catch {
        setSaveStatus('Save failed: image may exceed browser quota');
        if (!silent) showToast('Could not save project. Try a smaller image.');
      }
    },
    [showToast]
  );

  // Debounced autosave whenever doc changes while image is loaded
  useEffect(() => {
    if (!hasImage) return;
    const timer = window.setTimeout(() => {
      handleSaveProject(true);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [doc, hasImage, renderTick, handleSaveProject]);

  // Restore saved project (compatible with both v2 and legacy v1 format)
  const handleRestoreSession = useCallback(async () => {
    try {
      const saved = await loadStudioProject();
      if (!saved) {
        showToast('No saved project found in browser storage.');
        return;
      }
      const origSrc = saved.originalImage || saved.currentImage;
      const curSrc = saved.currentImage || saved.originalImage;
      if (!origSrc || !curSrc) {
        showToast('Saved project has no image data.');
        return;
      }

      const [origImg, curImg] = await Promise.all([loadImageElement(origSrc), loadImageElement(curSrc)]);
      originalImageRef.current = origImg;
      baseImageRef.current = curImg;

      let restoredDoc: EditorDocumentState;
      if (saved.doc) {
        restoredDoc = {
          ...createDefaultDocumentState(saved.fileName || 'Restored Project'),
          ...saved.doc,
          adjustments: { ...DEFAULT_ADJUSTMENTS, ...(saved.doc.adjustments || {}) },
          colorGrading: { ...DEFAULT_COLOR_GRADING, ...(saved.doc.colorGrading || {}) },
          curves: {
            rgb: { ...DEFAULT_CURVES.rgb, ...(saved.doc.curves?.rgb || {}) },
            r: { ...DEFAULT_CURVES.r, ...(saved.doc.curves?.r || {}) },
            g: { ...DEFAULT_CURVES.g, ...(saved.doc.curves?.g || {}) },
            b: { ...DEFAULT_CURVES.b, ...(saved.doc.curves?.b || {}) },
          },
        };
      } else {
        // Legacy project migration from original YOUR EDITS script.js
        const legacy = (saved.state || {}) as Record<string, unknown>;
        restoredDoc = createDefaultDocumentState(saved.fileName || 'Restored Project');
        restoredDoc.adjustments.brightness = Number(legacy.brightness ?? 100);
        restoredDoc.adjustments.contrast = Number(legacy.contrast ?? 100);
        restoredDoc.adjustments.saturation = Number(legacy.saturation ?? 100);
        restoredDoc.adjustments.temperature = Number(legacy.temperature ?? 0);
        restoredDoc.adjustments.exposure = Number(legacy.exposure ?? 0);
        restoredDoc.adjustments.sharpness = Number(legacy.sharpen ?? 0);
        restoredDoc.adjustments.vignette = Number(legacy.vignette ?? 0);
        restoredDoc.adjustments.blur = Number(legacy.blur ?? 0);
        if (typeof legacy.filter === 'string') restoredDoc.filter = legacy.filter;
        if (typeof legacy.rotation === 'number') restoredDoc.rotation = legacy.rotation;
        if (typeof legacy.flipH === 'boolean') restoredDoc.flipH = legacy.flipH;
        if (typeof legacy.flipV === 'boolean') restoredDoc.flipV = legacy.flipV;
      }

      const dims = getTransformedDimensions(curImg, restoredDoc.rotation);
      const loadBuf = async (url: string | null | undefined, fillWhite = false) => {
        const c = createBlankCanvas(dims.w, dims.h, fillWhite);
        if (url) {
          const im = await loadImageElement(url);
          const ctx = c.getContext('2d')!;
          ctx.clearRect(0, 0, dims.w, dims.h);
          ctx.drawImage(im, 0, 0, dims.w, dims.h);
        }
        return c;
      };

      drawCanvasRef.current = await loadBuf(saved.drawData, false);
      privacyCanvasRef.current = await loadBuf(saved.privacyData, false);
      retouchCanvasRef.current = await loadBuf(saved.retouchData, false);
      maskCanvasRef.current = await loadBuf(saved.maskData, true);
      bgAlphaCanvasRef.current = saved.bgAlphaData ? await loadBuf(saved.bgAlphaData, false) : null;

      docRef.current = restoredDoc;
      setDoc(restoredDoc);
      setImageDims(dims);
      setHasImage(true);
      setZoom(1);
      setPanX(0);
      setPanY(0);
      setActualSizeMode(false);
      setInteractionMode('move');
      setBgConfig((p) => ({ ...p, active: false, applied: restoredDoc.bgRemovalApplied }));
      setSaveStatus('Session restored');
      historyRef.current = [];
      historyIdxRef.current = -1;
      pushHistory(restoredDoc);
      bumpRender();
      showToast(`Restored "${restoredDoc.fileName}"`);
    } catch {
      showToast('Failed to restore saved session.');
    }
  }, [bumpRender, pushHistory, showToast]);

  const handleClearProjectConfirmed = useCallback(async () => {
    await deleteStudioProject();
    originalImageRef.current = null;
    baseImageRef.current = null;
    drawCanvasRef.current = createBlankCanvas(1, 1);
    privacyCanvasRef.current = createBlankCanvas(1, 1);
    retouchCanvasRef.current = createBlankCanvas(1, 1);
    maskCanvasRef.current = createBlankCanvas(1, 1, true);
    bgAlphaCanvasRef.current = null;
    historyRef.current = [];
    historyIdxRef.current = -1;
    setHistoryIdx(-1);
    setHistoryLen(0);
    setDoc(createDefaultDocumentState());
    setHasImage(false);
    setHasSavedSession(false);
    setLastSavedAt(null);
    setSaveStatus('Project cleared');
    setCropRect(null);
    setSelectedLayerId(null);
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setInteractionMode('move');
    showToast('Saved project and workspace cleared.');
  }, [showToast]);

  const handleResetAllEdits = useCallback(() => {
    const orig = originalImageRef.current;
    if (!orig) return;
    baseImageRef.current = orig;
    const w = orig.naturalWidth;
    const h = orig.naturalHeight;
    drawCanvasRef.current = createBlankCanvas(w, h);
    privacyCanvasRef.current = createBlankCanvas(w, h);
    retouchCanvasRef.current = createBlankCanvas(w, h);
    maskCanvasRef.current = createBlankCanvas(w, h, true);
    bgAlphaCanvasRef.current = null;
    const fresh = createDefaultDocumentState(docRef.current.fileName);
    docRef.current = fresh;
    setDoc(fresh);
    setImageDims({ w, h });
    setSelectedLayerId(null);
    setCropRect(null);
    setInteractionMode('move');
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setActualSizeMode(false);
    setBgConfig(DEFAULT_BG_CONFIG);
    setBgRemovedPercent(null);
    pushHistory(fresh);
    bumpRender();
    showToast('All edits reset to original photo.');
  }, [bumpRender, pushHistory, showToast]);

  // Main render effect
  useEffect(() => {
    if (!hasImage || !canvasRef.current || !baseImageRef.current || !originalImageRef.current) return;
    const rafId = window.requestAnimationFrame(() => {
      if (!canvasRef.current || !baseImageRef.current || !originalImageRef.current) return;
      renderStudioCanvas({
        targetCanvas: canvasRef.current,
        baseImage: baseImageRef.current,
        originalImage: originalImageRef.current,
        doc,
        drawCanvas: drawCanvasRef.current,
        privacyCanvas: privacyCanvasRef.current,
        retouchCanvas: retouchCanvasRef.current,
        maskCanvas: maskCanvasRef.current,
        bgAlphaCanvas: bgAlphaCanvasRef.current,
        bgRemovalPreview: bgConfig,
        selectedLayerId,
        activeGuides,
        dragPositionLabel,
        showOriginalOnly: compareOriginal,
        forExport: false,
        onStickerImageReady: bumpRender,
      });

      // Draw live shape preview directly on top if user is dragging a draw shape
      if (shapeDraft && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d')!;
        drawShapeToContext(
          ctx,
          drawTool,
          shapeDraft.x1,
          shapeDraft.y1,
          shapeDraft.x2,
          shapeDraft.y2,
          brushColor,
          brushSize,
          brushOpacity
        );
      }

      if (histogramCanvasRef.current && canvasRef.current) {
        drawHistogramCanvas(canvasRef.current, histogramCanvasRef.current);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [
    hasImage,
    doc,
    bgConfig,
    selectedLayerId,
    activeGuides,
    dragPositionLabel,
    compareOriginal,
    renderTick,
    shapeDraft,
    drawTool,
    brushColor,
    brushSize,
    brushOpacity,
    activeTab,
    mobilePanelOpen,
    bumpRender,
  ]);

  // Sync Crop Overlay stage coordinates whenever pan, zoom, cropRect, or stage size changes
  const recomputeCropStageRect = useCallback(() => {
    if (
      interactionMode !== 'crop' ||
      !cropRect ||
      !canvasRef.current ||
      !stageRef.current ||
      imageDims.w <= 0 ||
      imageDims.h <= 0
    ) {
      setCropStageRect(null);
      return;
    }
    const cRect = canvasRef.current.getBoundingClientRect();
    const sRect = stageRef.current.getBoundingClientRect();
    const mapped = imageRectToStageRect(cropRect, imageDims.w, imageDims.h, cRect, sRect);
    setCropStageRect(mapped);
  }, [interactionMode, cropRect, imageDims]);

  useEffect(() => {
    const id = window.requestAnimationFrame(recomputeCropStageRect);
    return () => window.cancelAnimationFrame(id);
  }, [recomputeCropStageRect, zoom, panX, panY, actualSizeMode, renderTick, mobilePanelOpen]);

  useEffect(() => {
    if (!stageRef.current) return;
    const ro = new ResizeObserver(() => recomputeCropStageRect());
    ro.observe(stageRef.current);
    if (canvasRef.current) ro.observe(canvasRef.current);
    window.addEventListener('resize', recomputeCropStageRect);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', recomputeCropStageRect);
    };
  }, [recomputeCropStageRect, hasImage]);

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Delete layer, Escape exit crop, Spacebar compare)
  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveProject(false);
      } else if (e.key === 'Escape') {
        if (interactionMode === 'crop') {
          setCropRect(null);
          setInteractionMode('move');
          showToast('Crop cancelled. Move Mode active.');
        }
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerId) {
        e.preventDefault();
        setDoc((prev) => {
          const next = { ...prev, layers: prev.layers.filter((l) => l.id !== selectedLayerId) };
          docRef.current = next;
          pushHistory(next);
          return next;
        });
        setSelectedLayerId(null);
        showToast('Layer deleted');
      } else if (e.code === 'Space' && hasImage && !exportOpen && !helpOpen) {
        e.preventDefault();
        setCompareOriginal(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setCompareOriginal(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    handleUndo,
    handleRedo,
    handleSaveProject,
    interactionMode,
    selectedLayerId,
    hasImage,
    exportOpen,
    helpOpen,
    pushHistory,
    showToast,
  ]);

  // --- Adjustment & Curve handlers ---
  const handleChangeAdjustment = useCallback(
    <K extends keyof AdjustmentsState>(key: K, value: AdjustmentsState[K], commit = false) => {
      setDoc((prev) => {
        const next = { ...prev, adjustments: { ...prev.adjustments, [key]: value } };
        docRef.current = next;
        if (commit) pushHistory(next);
        return next;
      });
    },
    [pushHistory]
  );

  const handleResetAdjustment = useCallback(
    (key: keyof AdjustmentsState) => {
      handleChangeAdjustment(key, DEFAULT_ADJUSTMENTS[key], true);
    },
    [handleChangeAdjustment]
  );

  const handleResetAllAdjustments = useCallback(() => {
    setDoc((prev) => {
      const next = {
        ...prev,
        adjustments: { ...DEFAULT_ADJUSTMENTS },
        curves: {
          rgb: { ...DEFAULT_CURVES.rgb },
          r: { ...DEFAULT_CURVES.r },
          g: { ...DEFAULT_CURVES.g },
          b: { ...DEFAULT_CURVES.b },
        },
      };
      docRef.current = next;
      pushHistory(next);
      return next;
    });
    showToast('All adjustments & curves reset.');
  }, [pushHistory, showToast]);

  const handleChangeCurve = useCallback(
    (channel: CurveChannel, point: 's' | 'm' | 'h', value: number, commit = false) => {
      setDoc((prev) => {
        const next = {
          ...prev,
          curves: {
            ...prev.curves,
            [channel]: { ...prev.curves[channel], [point]: value },
          },
        };
        docRef.current = next;
        if (commit) pushHistory(next);
        return next;
      });
    },
    [pushHistory]
  );

  const handleResetCurves = useCallback(() => {
    setDoc((prev) => {
      const next = {
        ...prev,
        curves: {
          rgb: { ...DEFAULT_CURVES.rgb },
          r: { ...DEFAULT_CURVES.r },
          g: { ...DEFAULT_CURVES.g },
          b: { ...DEFAULT_CURVES.b },
        },
      };
      docRef.current = next;
      pushHistory(next);
      return next;
    });
    showToast('Tone curves reset.');
  }, [pushHistory, showToast]);

  const handleAutoEnhance = useCallback(() => {
    if (!hasImage) {
      showToast('Open a photo first to apply Auto Enhance.');
      return;
    }
    setDoc((prev) => {
      const next: EditorDocumentState = {
        ...prev,
        adjustments: {
          ...prev.adjustments,
          exposure: 6,
          brightness: 106,
          contrast: 114,
          saturation: 114,
          highlights: -8,
          shadows: 14,
          sharpness: Math.max(prev.adjustments.sharpness, 22),
        },
      };
      docRef.current = next;
      pushHistory(next);
      return next;
    });
    showToast('Auto Enhance applied!');
  }, [hasImage, pushHistory, showToast]);

  // --- Crop, Rotate, Flip & Move handlers ---
  const handleEnterCropMode = useCallback(
    (ratio?: string) => {
      if (!hasImage || imageDims.w <= 0) {
        showToast('Open a photo first to crop.');
        return;
      }
      const targetRatio = ratio ?? cropAspect;
      setCropAspect(targetRatio);
      setInteractionMode('crop');
      setSelectedLayerId(null);
      setCropRect(createDefaultCropRect(imageDims.w, imageDims.h, targetRatio));
      showToast('Crop Mode active: drag handles then click Apply Crop.');
    },
    [hasImage, imageDims, cropAspect, showToast]
  );

  const handleSelectAspectRatio = useCallback(
    (ratio: string) => {
      setCropAspect(ratio);
      if (hasImage && imageDims.w > 0) {
        setInteractionMode('crop');
        setSelectedLayerId(null);
        setCropRect(createDefaultCropRect(imageDims.w, imageDims.h, ratio));
      }
    },
    [hasImage, imageDims]
  );

  const handleCancelCrop = useCallback(() => {
    setCropRect(null);
    setInteractionMode('move');
    showToast('Crop cancelled. Move Mode active.');
  }, [showToast]);

  const handleApplyCrop = useCallback(async () => {
    const baseImg = baseImageRef.current;
    if (!baseImg || !cropRect || cropRect.w < 12 || cropRect.h < 12) return;

    const curDoc = docRef.current;
    const oldDims = getTransformedDimensions(baseImg, curDoc.rotation);

    // 1. Render oriented base image onto temp canvas matching current dims
    const oriented = createBlankCanvas(oldDims.w, oldDims.h);
    const oCtx = oriented.getContext('2d')!;
    oCtx.save();
    oCtx.translate(oldDims.w / 2, oldDims.h / 2);
    oCtx.rotate((curDoc.rotation * Math.PI) / 180);
    oCtx.scale(curDoc.flipH ? -1 : 1, curDoc.flipV ? -1 : 1);
    oCtx.drawImage(
      baseImg,
      -(baseImg.naturalWidth || baseImg.width) / 2,
      -(baseImg.naturalHeight || baseImg.height) / 2
    );
    oCtx.restore();

    // 2. Extract exact cropped rectangle
    const croppedCanvas = createBlankCanvas(cropRect.w, cropRect.h);
    croppedCanvas
      .getContext('2d')!
      .drawImage(oriented, cropRect.x, cropRect.y, cropRect.w, cropRect.h, 0, 0, cropRect.w, cropRect.h);

    const croppedImg = await loadImageElement(croppedCanvas.toDataURL('image/png'));
    baseImageRef.current = croppedImg;

    // 3. Crop all offscreen pixel buffers to stay 100% aligned with the cropped photo
    drawCanvasRef.current = cropOffscreenBuffer(drawCanvasRef.current, oldDims.w, oldDims.h, cropRect, false);
    privacyCanvasRef.current = cropOffscreenBuffer(privacyCanvasRef.current, oldDims.w, oldDims.h, cropRect, false);
    retouchCanvasRef.current = cropOffscreenBuffer(retouchCanvasRef.current, oldDims.w, oldDims.h, cropRect, false);
    maskCanvasRef.current = cropOffscreenBuffer(maskCanvasRef.current, oldDims.w, oldDims.h, cropRect, true);
    if (bgAlphaCanvasRef.current) {
      bgAlphaCanvasRef.current = cropOffscreenBuffer(bgAlphaCanvasRef.current, oldDims.w, oldDims.h, cropRect, false);
    }

    // 4. Remap all overlay layers into cropped coordinate space
    const remappedLayers = remapLayersAfterCrop(curDoc.layers, oldDims.w, oldDims.h, cropRect);

    const nextDoc: EditorDocumentState = {
      ...curDoc,
      rotation: 0,
      flipH: false,
      flipV: false,
      layers: remappedLayers,
    };
    docRef.current = nextDoc;
    setDoc(nextDoc);
    setImageDims({ w: cropRect.w, h: cropRect.h });

    // 5. CRITICAL: Exit Crop Mode -> activate Move Mode & reset pan/zoom cleanly
    setCropRect(null);
    setCropStageRect(null);
    setInteractionMode('move');
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setActualSizeMode(false);

    pushHistory(nextDoc);
    bumpRender();
    showToast(`Cropped to ${cropRect.w} × ${cropRect.h}px. Move Mode active (drag to move).`);
  }, [cropRect, pushHistory, bumpRender, showToast]);

  const handleRotate = useCallback(
    (deltaDeg: 90 | 270) => {
      if (!hasImage || !baseImageRef.current) return;
      drawCanvasRef.current = rotateOffscreenBuffer(drawCanvasRef.current, deltaDeg, false);
      privacyCanvasRef.current = rotateOffscreenBuffer(privacyCanvasRef.current, deltaDeg, false);
      retouchCanvasRef.current = rotateOffscreenBuffer(retouchCanvasRef.current, deltaDeg, false);
      maskCanvasRef.current = rotateOffscreenBuffer(maskCanvasRef.current, deltaDeg, true);
      if (bgAlphaCanvasRef.current) {
        bgAlphaCanvasRef.current = rotateOffscreenBuffer(bgAlphaCanvasRef.current, deltaDeg, false);
      }

      setDoc((prev) => {
        const nextRot = (prev.rotation + deltaDeg) % 360;
        const dims = getTransformedDimensions(baseImageRef.current!, nextRot);
        setImageDims(dims);
        const next: EditorDocumentState = {
          ...prev,
          rotation: nextRot,
          layers: remapLayersAfterRotate(prev.layers, deltaDeg),
        };
        docRef.current = next;
        pushHistory(next);
        return next;
      });
      setCropRect(null);
      bumpRender();
    },
    [hasImage, pushHistory, bumpRender]
  );

  const handleFlip = useCallback(
    (axis: 'h' | 'v') => {
      if (!hasImage) return;
      drawCanvasRef.current = flipOffscreenBuffer(drawCanvasRef.current, axis);
      privacyCanvasRef.current = flipOffscreenBuffer(privacyCanvasRef.current, axis);
      retouchCanvasRef.current = flipOffscreenBuffer(retouchCanvasRef.current, axis);
      maskCanvasRef.current = flipOffscreenBuffer(maskCanvasRef.current, axis);
      if (bgAlphaCanvasRef.current) {
        bgAlphaCanvasRef.current = flipOffscreenBuffer(bgAlphaCanvasRef.current, axis);
      }
      setDoc((prev) => {
        const next: EditorDocumentState = {
          ...prev,
          flipH: axis === 'h' ? !prev.flipH : prev.flipH,
          flipV: axis === 'v' ? !prev.flipV : prev.flipV,
          layers: remapLayersAfterFlip(prev.layers, axis),
        };
        docRef.current = next;
        pushHistory(next);
        return next;
      });
      bumpRender();
    },
    [hasImage, pushHistory, bumpRender]
  );

  const handleResetPosition = useCallback(() => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setActualSizeMode(false);
    showToast('Canvas position & zoom reset to Fit.');
  }, [showToast]);

  // --- Layer CRUD handlers ---
  const selectedLayer = useMemo(
    () => doc.layers.find((l) => l.id === selectedLayerId) || null,
    [doc.layers, selectedLayerId]
  );

  const addLayer = useCallback(
    (layer: StudioLayer) => {
      if (!hasImage) {
        showToast('Open a photo first to add overlays.');
        return;
      }
      setDoc((prev) => {
        const next = { ...prev, layers: [...prev.layers, layer] };
        docRef.current = next;
        pushHistory(next);
        return next;
      });
      setSelectedLayerId(layer.id);
      setInteractionMode('move');
    },
    [hasImage, pushHistory, showToast]
  );

  const handleUpdateLayer = useCallback(
    (id: string, patch: Partial<StudioLayer>, commit = false) => {
      setDoc((prev) => {
        const next = {
          ...prev,
          layers: prev.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        };
        docRef.current = next;
        if (commit) pushHistory(next);
        return next;
      });
    },
    [pushHistory]
  );

  const handleUpdateSelectedLayer = useCallback(
    (patch: Partial<StudioLayer>, commit = false) => {
      if (!selectedLayerId) return;
      handleUpdateLayer(selectedLayerId, patch, commit);
    },
    [selectedLayerId, handleUpdateLayer]
  );

  const handleDeleteLayer = useCallback(
    (id: string) => {
      setDoc((prev) => {
        const next = { ...prev, layers: prev.layers.filter((l) => l.id !== id) };
        docRef.current = next;
        pushHistory(next);
        return next;
      });
      if (selectedLayerId === id) setSelectedLayerId(null);
      showToast('Layer deleted');
    },
    [selectedLayerId, pushHistory, showToast]
  );

  const handleMoveLayerOrder = useCallback(
    (id: string, direction: 'up' | 'down') => {
      setDoc((prev) => {
        const idx = prev.layers.findIndex((l) => l.id === id);
        if (idx === -1) return prev;
        const target = direction === 'up' ? idx + 1 : idx - 1;
        if (target < 0 || target >= prev.layers.length) return prev;
        const copy = [...prev.layers];
        const [item] = copy.splice(idx, 1);
        copy.splice(target, 0, item);
        const next = { ...prev, layers: copy };
        docRef.current = next;
        pushHistory(next);
        return next;
      });
    },
    [pushHistory]
  );

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      setDoc((prev) => {
        const orig = prev.layers.find((l) => l.id === id);
        if (!orig) return prev;
        const dup: StudioLayer = {
          ...orig,
          id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: `${orig.name} Copy`,
          x: Math.min(0.92, orig.x + 0.04),
          y: Math.min(0.92, orig.y + 0.04),
        };
        const next = { ...prev, layers: [...prev.layers, dup] };
        docRef.current = next;
        setSelectedLayerId(dup.id);
        pushHistory(next);
        return next;
      });
      showToast('Layer duplicated');
    },
    [pushHistory, showToast]
  );

  const handleAlignLayer = useCallback(
    (id: string, alignment: 'left' | 'center-x' | 'right' | 'top' | 'center-y' | 'bottom') => {
      const patch: Partial<StudioLayer> = {};
      if (alignment === 'left') patch.x = 0.14;
      if (alignment === 'center-x') patch.x = 0.5;
      if (alignment === 'right') patch.x = 0.86;
      if (alignment === 'top') patch.y = 0.12;
      if (alignment === 'center-y') patch.y = 0.5;
      if (alignment === 'bottom') patch.y = 0.88;
      handleUpdateLayer(id, patch, true);
    },
    [handleUpdateLayer]
  );

  const handleToggleGroupVisibility = useCallback(
    (groupName: string) => {
      setDoc((prev) => {
        const members = prev.layers.filter((l) => l.groupName === groupName);
        const anyVisible = members.some((m) => m.visible);
        const next = {
          ...prev,
          layers: prev.layers.map((l) =>
            l.groupName === groupName ? { ...l, visible: !anyVisible } : l
          ),
        };
        docRef.current = next;
        pushHistory(next);
        return next;
      });
    },
    [pushHistory]
  );

  // --- Background Remover handlers ---
  const buildUnmaskedBaseCanvas = useCallback((): HTMLCanvasElement | null => {
    const baseImg = baseImageRef.current;
    if (!baseImg) return null;
    const curDoc = docRef.current;
    const dims = getTransformedDimensions(baseImg, curDoc.rotation);
    const c = createBlankCanvas(dims.w, dims.h);
    const ctx = c.getContext('2d')!;
    ctx.save();
    ctx.translate(dims.w / 2, dims.h / 2);
    ctx.rotate((curDoc.rotation * Math.PI) / 180);
    ctx.scale(curDoc.flipH ? -1 : 1, curDoc.flipV ? -1 : 1);
    ctx.drawImage(
      baseImg,
      -(baseImg.naturalWidth || baseImg.width) / 2,
      -(baseImg.naturalHeight || baseImg.height) / 2
    );
    ctx.restore();
    return c;
  }, []);

  const runBgComputation = useCallback(
    (cfg: BgRemovalConfig) => {
      const srcCanvas = buildUnmaskedBaseCanvas();
      if (!srcCanvas) {
        setBgError('Open an image first to remove its background.');
        return;
      }
      setBgProcessing(true);
      setBgError(null);
      window.setTimeout(() => {
        try {
          const targetColor =
            cfg.mode === 'auto-edge' ? sampleBorderBackgroundColor(srcCanvas) : cfg.targetColor;
          const result = computeLocalBackgroundMask(srcCanvas, {
            mode: cfg.mode,
            targetColor,
            tolerance: cfg.tolerance,
            feather: cfg.feather,
          });
          bgAlphaCanvasRef.current = result.alphaCanvas;
          setBgRemovedPercent(result.removedPercent);
          setBgConfig((prev) => ({
            ...prev,
            ...cfg,
            active: true,
            targetColor,
          }));
          bumpRender();
        } catch {
          setBgError('Background processing failed on this image.');
        } finally {
          setBgProcessing(false);
        }
      }, 20);
    },
    [buildUnmaskedBaseCanvas, bumpRender]
  );

  const handleRunAutoBgPreview = useCallback(() => {
    if (!hasImage) {
      showToast('Open an image first (try the Studio Subject sample!).');
      return;
    }
    if (!bgConfig.active) {
      bgPreviewSnapshotRef.current = bgAlphaCanvasRef.current
        ? cloneOffscreenCanvas(bgAlphaCanvasRef.current)
        : null;
    }
    const nextCfg: BgRemovalConfig = { ...bgConfig, active: true, mode: 'auto-edge' };
    setBgConfig(nextCfg);
    setInteractionMode('move');
    runBgComputation(nextCfg);
  }, [hasImage, bgConfig, runBgComputation, showToast]);

  const handleUpdateBgConfig = useCallback(
    (patch: Partial<BgRemovalConfig>) => {
      setBgConfig((prev) => {
        const next = { ...prev, ...patch };
        if (
          next.active &&
          (patch.tolerance !== undefined || patch.feather !== undefined || patch.mode !== undefined)
        ) {
          runBgComputation(next);
        }
        return next;
      });
    },
    [runBgComputation]
  );

  const handleStartColorPickBg = useCallback(() => {
    if (!hasImage) {
      showToast('Open an image first to pick a background color.');
      return;
    }
    if (!bgConfig.active) {
      bgPreviewSnapshotRef.current = bgAlphaCanvasRef.current
        ? cloneOffscreenCanvas(bgAlphaCanvasRef.current)
        : null;
    }
    setBgConfig((prev) => ({ ...prev, active: true, mode: 'color-pick' }));
    setInteractionMode('bg-pick');
    showToast('Click any background area on the photo to key out that color.');
  }, [hasImage, bgConfig.active, showToast]);

  const handleToggleBgRefineBrush = useCallback(
    (action: 'erase' | 'restore') => {
      if (!bgAlphaCanvasRef.current) {
        showToast('Run Auto Remove BG or Pick Color first to create a cutout mask.');
        return;
      }
      setBgConfig((prev) => ({ ...prev, refineAction: action }));
      setInteractionMode((curr) => (curr === 'bg-refine' && bgConfig.refineAction === action ? 'move' : 'bg-refine'));
    },
    [bgConfig.refineAction, showToast]
  );

  const handleApplyBgRemoval = useCallback(() => {
    if (!bgAlphaCanvasRef.current) return;
    bgPreviewSnapshotRef.current = null;
    setBgConfig((prev) => ({ ...prev, active: false, applied: true }));
    setInteractionMode('move');
    setDoc((prev) => {
      const next = { ...prev, bgRemovalApplied: true };
      docRef.current = next;
      pushHistory(next);
      return next;
    });
    bumpRender();
    showToast('Transparent background applied! Export as PNG or WebP to preserve transparency.');
  }, [pushHistory, bumpRender, showToast]);

  const handleCancelBgPreview = useCallback(() => {
    bgAlphaCanvasRef.current = bgPreviewSnapshotRef.current;
    bgPreviewSnapshotRef.current = null;
    setBgConfig((prev) => ({ ...prev, active: false }));
    setInteractionMode('move');
    bumpRender();
    showToast('Background preview cancelled.');
  }, [bumpRender, showToast]);

  const handleRestoreOriginalBg = useCallback(() => {
    bgAlphaCanvasRef.current = null;
    bgPreviewSnapshotRef.current = null;
    setBgConfig((prev) => ({ ...prev, active: false, applied: false }));
    setBgRemovedPercent(null);
    setInteractionMode('move');
    setDoc((prev) => {
      const next = { ...prev, bgRemovalApplied: false };
      docRef.current = next;
      pushHistory(next);
      return next;
    });
    bumpRender();
    showToast('Original background restored.');
  }, [pushHistory, bumpRender, showToast]);

  // --- Collage rendering helper ---
  const renderCollageToCanvas = useCallback(async (): Promise<HTMLCanvasElement> => {
    const W = 1600;
    const H = 1200;
    const out = createBlankCanvas(W, H);
    const ctx = out.getContext('2d')!;
    ctx.fillStyle = collage.backgroundColor;
    ctx.fillRect(0, 0, W, H);

    const rects = getCollageSlotRects(collage.layout, W, H, collage.spacing);
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      const slot = collage.slots[i];
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, collage.cornerRadius);
      ctx.clip();

      if (slot?.src) {
        const img = await loadImageElement(slot.src);
        const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const boxAspect = r.w / Math.max(1, r.h);
        let drawW = r.w;
        let drawH = r.h;
        if (imgAspect > boxAspect) {
          drawH = r.h * slot.scale;
          drawW = drawH * imgAspect;
        } else {
          drawW = r.w * slot.scale;
          drawH = drawW / imgAspect;
        }
        const panRangeX = Math.max(0, (drawW - r.w) / 2);
        const panRangeY = Math.max(0, (drawH - r.h) / 2);
        const dx = r.x + (r.w - drawW) / 2 + slot.offsetX * panRangeX;
        const dy = r.y + (r.h - drawH) / 2 + slot.offsetY * panRangeY;
        ctx.drawImage(img, dx, dy, drawW, drawH);
      } else {
        ctx.fillStyle = '#151B38';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = '#64748B';
        ctx.font = '600 28px Sora, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Slot ${i + 1}`, r.x + r.w / 2, r.y + r.h / 2);
      }
      ctx.restore();
    }
    return out;
  }, [collage]);

  // --- Photo Exposure & Tone Check (Local Heuristic) ---
  const handleAnalyzePhoto = useCallback(() => {
    if (!hasImage || !canvasRef.current) {
      showToast('Open a photo first to run Tone Check.');
      return;
    }
    const src = canvasRef.current;
    const sw = 180;
    const sh = Math.max(60, Math.round((src.height / Math.max(1, src.width)) * sw));
    const tmp = createBlankCanvas(sw, sh);
    const tCtx = tmp.getContext('2d', { willReadFrequently: true })!;
    tCtx.drawImage(src, 0, 0, sw, sh);
    const rgba = tCtx.getImageData(0, 0, sw, sh).data;
    const result = evaluatePhotoHeuristics(rgba, {
      blur: docRef.current.adjustments.blur,
      filter: docRef.current.filter,
      hasCurves: hasActiveCurves(docRef.current.curves),
      sharpen: docRef.current.adjustments.sharpness,
    });
    setHeuristicResult(result);
    setRatingOpen(true);
  }, [hasImage, showToast]);

  // --- Stamp helpers for Draw, Privacy Blur/Pixelate, Retouch, Mask, BG Refine ---
  const stampPrivacyBrush = useCallback(
    (imgX: number, imgY: number) => {
      if (!canvasRef.current) return;
      const pCtx = privacyCanvasRef.current.getContext('2d')!;
      const r = Math.max(10, brushSize * 1.4);
      const sx = Math.max(0, Math.floor(imgX - r));
      const sy = Math.max(0, Math.floor(imgY - r));
      const sw = Math.min(imageDims.w - sx, Math.ceil(r * 2));
      const sh = Math.min(imageDims.h - sy, Math.ceil(r * 2));
      if (sw < 4 || sh < 4) return;

      const patch = createBlankCanvas(sw, sh);
      const patchCtx = patch.getContext('2d')!;

      if (drawTool === 'pixelate') {
        const block = Math.max(6, pixelBlockSize);
        const smallW = Math.max(2, Math.round(sw / block));
        const smallH = Math.max(2, Math.round(sh / block));
        const tiny = createBlankCanvas(smallW, smallH);
        tiny.getContext('2d')!.drawImage(canvasRef.current, sx, sy, sw, sh, 0, 0, smallW, smallH);
        patchCtx.imageSmoothingEnabled = false;
        patchCtx.drawImage(tiny, 0, 0, smallW, smallH, 0, 0, sw, sh);
      } else {
        const blurPx = drawTool === 'privacy-blur' ? Math.max(14, pixelBlockSize * 1.1) : Math.max(5, brushSize * 0.35);
        patchCtx.filter = `blur(${blurPx}px)`;
        patchCtx.drawImage(canvasRef.current, sx, sy, sw, sh, 0, 0, sw, sh);
      }

      pCtx.save();
      pCtx.beginPath();
      pCtx.arc(imgX, imgY, r, 0, Math.PI * 2);
      pCtx.clip();
      pCtx.drawImage(patch, sx, sy);
      pCtx.restore();
    },
    [brushSize, drawTool, pixelBlockSize, imageDims]
  );

  const stampRetouchBrush = useCallback(
    (imgX: number, imgY: number) => {
      if (!canvasRef.current) return;
      const rCtx = retouchCanvasRef.current.getContext('2d')!;
      const r = Math.max(8, retouchBrushSize);
      const strength = retouchStrength / 100;

      if (retouchTool === 'dodge' || retouchTool === 'burn') {
        const grad = rCtx.createRadialGradient(imgX, imgY, r * 0.1, imgX, imgY, r);
        const col = retouchTool === 'dodge' ? `rgba(255,255,255,${0.18 * strength})` : `rgba(8,11,24,${0.22 * strength})`;
        grad.addColorStop(0, col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        rCtx.save();
        rCtx.fillStyle = grad;
        rCtx.beginPath();
        rCtx.arc(imgX, imgY, r, 0, Math.PI * 2);
        rCtx.fill();
        rCtx.restore();
        return;
      }

      const offset = retouchTool === 'heal' ? Math.round(r * 1.15) : 0;
      const srcX = Math.max(0, Math.min(imageDims.w - r * 2, Math.floor(imgX - r + offset)));
      const srcY = Math.max(0, Math.min(imageDims.h - r * 2, Math.floor(imgY - r - offset * 0.5)));
      const d = Math.max(8, Math.round(r * 2));

      const patch = createBlankCanvas(d, d);
      const pCtx = patch.getContext('2d')!;
      if (retouchTool === 'soften') {
        pCtx.filter = `blur(${Math.max(2, r * 0.18)}px)`;
      } else if (retouchTool === 'sharpen') {
        pCtx.filter = `contrast(${100 + Math.round(strength * 35)}%)`;
      } else {
        pCtx.filter = 'blur(1.5px)';
      }
      pCtx.drawImage(canvasRef.current, srcX, srcY, d, d, 0, 0, d, d);

      // Soft circular feather mask
      pCtx.filter = 'none';
      pCtx.globalCompositeOperation = 'destination-in';
      const feather = pCtx.createRadialGradient(d / 2, d / 2, d * 0.15, d / 2, d / 2, d / 2);
      feather.addColorStop(0, `rgba(255,255,255,${Math.min(0.85, 0.35 + strength * 0.5)})`);
      feather.addColorStop(1, 'rgba(255,255,255,0)');
      pCtx.fillStyle = feather;
      pCtx.fillRect(0, 0, d, d);

      rCtx.drawImage(patch, imgX - r, imgY - r);
    },
    [retouchBrushSize, retouchStrength, retouchTool, imageDims]
  );

  const stampMaskBrush = useCallback(
    (imgX: number, imgY: number, target: 'layer-mask' | 'bg-refine') => {
      const targetCanvas = target === 'layer-mask' ? maskCanvasRef.current : bgAlphaCanvasRef.current;
      if (!targetCanvas) return;
      const ctx = targetCanvas.getContext('2d')!;
      const isErase = target === 'layer-mask' ? maskAction === 'hide' : bgConfig.refineAction === 'erase';
      const radius = target === 'layer-mask' ? maskBrushSize : bgConfig.refineBrushSize;
      const soft = target === 'layer-mask' ? maskEdge === 'soft' : true;

      ctx.save();
      ctx.globalCompositeOperation = isErase ? 'destination-out' : 'source-over';
      if (soft) {
        const g = ctx.createRadialGradient(imgX, imgY, radius * 0.2, imgX, imgY, radius);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = '#ffffff';
      }
      ctx.beginPath();
      ctx.arc(imgX, imgY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (target === 'layer-mask' && !docRef.current.hasMaskData) {
        setDoc((prev) => ({ ...prev, hasMaskData: true }));
      }
    },
    [maskAction, maskEdge, maskBrushSize, bgConfig.refineAction, bgConfig.refineBrushSize]
  );

  // --- Pointer & Multi-Touch Canvas Interaction ---
  const getImgCoords = useCallback(
    (clientX: number, clientY: number) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const rect = canvasRef.current.getBoundingClientRect();
      return screenToImage(clientX, clientY, rect, imageDims.w, imageDims.h);
    },
    [imageDims]
  );

  const hitTestLayers = useCallback(
    (imgX: number, imgY: number) => {
      if (!canvasRef.current) return null;
      const ctx = canvasRef.current.getContext('2d')!;
      const w = imageDims.w;
      const h = imageDims.h;
      const handleR = Math.max(18, w * 0.025);

      // 1. Check active selected layer handles first
      if (selectedLayerId) {
        const sel = docRef.current.layers.find((l) => l.id === selectedLayerId && l.visible && !l.locked);
        if (sel && sel.type !== 'meme' && sel.type !== 'watermark') {
          const { ox, oy, boxW, boxH } = getLayerBoundingBox(ctx, sel, w, h, 1);
          const rotRad = -((sel.rotation || 0) * Math.PI) / 180;
          const dx = imgX - ox;
          const dy = imgY - oy;
          const lx = dx * Math.cos(rotRad) - dy * Math.sin(rotRad);
          const ly = dx * Math.sin(rotRad) + dy * Math.cos(rotRad);

          const rotStemY = -boxH / 2 - Math.max(8, w * 0.011) * 2.4;
          if (Math.hypot(lx, ly - rotStemY) <= handleR) {
            return { hit: 'rotate' as const, layer: sel, ox, oy };
          }
          if (Math.hypot(lx - boxW / 2, ly - boxH / 2) <= handleR) {
            return { hit: 'resize' as const, layer: sel, ox, oy };
          }
        }
      }

      // 2. Check layer bodies top-to-bottom
      for (let i = docRef.current.layers.length - 1; i >= 0; i--) {
        const layer = docRef.current.layers[i];
        if (!layer.visible || layer.locked || layer.type === 'meme' || layer.type === 'watermark') continue;
        const { ox, oy, boxW, boxH } = getLayerBoundingBox(ctx, layer, w, h, 1);
        const rotRad = -((layer.rotation || 0) * Math.PI) / 180;
        const dx = imgX - ox;
        const dy = imgY - oy;
        const lx = dx * Math.cos(rotRad) - dy * Math.sin(rotRad);
        const ly = dx * Math.sin(rotRad) + dy * Math.cos(rotRad);
        if (Math.abs(lx) <= boxW / 2 + 12 && Math.abs(ly) <= boxH / 2 + 12) {
          return { hit: 'body' as const, layer, ox, oy };
        }
      }
      return null;
    },
    [imageDims, selectedLayerId]
  );

  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!hasImage || !canvasRef.current) return;
      // Ignore clicks on floating buttons inside stage
      if ((e.target as HTMLElement).closest('[data-stage-ui="true"]')) return;

      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable (e.g. synthetic events or non-active pointer)
      }

      // Two-finger pinch-to-zoom + pan on touch screens
      if (activePointersRef.current.size === 2) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartRef.current = {
          dist: Math.max(10, dist),
          zoom,
          midX: (pts[0].x + pts[1].x) / 2,
          midY: (pts[0].y + pts[1].y) / 2,
          panX,
          panY,
        };
        dragActionRef.current = null;
        return;
      }

      const imgPt = getImgCoords(e.clientX, e.clientY);

      if (interactionMode === 'bg-pick') {
        const srcCanvas = buildUnmaskedBaseCanvas();
        if (srcCanvas) {
          const px = Math.max(0, Math.min(srcCanvas.width - 1, Math.round(imgPt.x)));
          const py = Math.max(0, Math.min(srcCanvas.height - 1, Math.round(imgPt.y)));
          const data = srcCanvas.getContext('2d', { willReadFrequently: true })!.getImageData(px, py, 1, 1).data;
          const picked: [number, number, number] = [data[0], data[1], data[2]];
          const nextCfg: BgRemovalConfig = { ...bgConfig, active: true, mode: 'color-pick', targetColor: picked };
          setBgConfig(nextCfg);
          setInteractionMode('move');
          runBgComputation(nextCfg);
          showToast(`Sampled RGB(${picked.join(', ')}). Updating preview.`);
        }
        return;
      }

      if (interactionMode === 'bg-refine') {
        stampMaskBrush(imgPt.x, imgPt.y, 'bg-refine');
        dragActionRef.current = { kind: 'bg-refine', lastX: imgPt.x, lastY: imgPt.y };
        bumpRender();
        return;
      }

      if (interactionMode === 'mask') {
        stampMaskBrush(imgPt.x, imgPt.y, 'layer-mask');
        dragActionRef.current = { kind: 'mask', lastX: imgPt.x, lastY: imgPt.y };
        bumpRender();
        return;
      }

      if (interactionMode === 'retouch') {
        stampRetouchBrush(imgPt.x, imgPt.y);
        dragActionRef.current = { kind: 'retouch', lastX: imgPt.x, lastY: imgPt.y };
        bumpRender();
        return;
      }

      if (interactionMode === 'draw') {
        if (drawTool === 'line' || drawTool === 'rect' || drawTool === 'circle' || drawTool === 'arrow') {
          dragActionRef.current = { kind: 'draw-shape', startX: imgPt.x, startY: imgPt.y };
          setShapeDraft({ x1: imgPt.x, y1: imgPt.y, x2: imgPt.x, y2: imgPt.y });
        } else if (drawTool === 'blur' || drawTool === 'pixelate' || drawTool === 'privacy-blur') {
          stampPrivacyBrush(imgPt.x, imgPt.y);
          dragActionRef.current = { kind: 'draw-free', lastX: imgPt.x, lastY: imgPt.y };
          bumpRender();
        } else {
          // Freehand brush, neon, highlighter, eraser
          const dCtx = drawCanvasRef.current.getContext('2d')!;
          dCtx.save();
          dCtx.globalCompositeOperation = drawTool === 'eraser' ? 'destination-out' : 'source-over';
          dCtx.globalAlpha = drawTool === 'highlighter' ? Math.min(0.45, brushOpacity / 100) : brushOpacity / 100;
          dCtx.fillStyle = brushColor;
          if (drawTool === 'neon') {
            dCtx.shadowColor = brushColor;
            dCtx.shadowBlur = brushSize * 0.9;
          }
          dCtx.beginPath();
          dCtx.arc(imgPt.x, imgPt.y, brushSize / 2, 0, Math.PI * 2);
          dCtx.fill();
          dCtx.restore();
          dragActionRef.current = { kind: 'draw-free', lastX: imgPt.x, lastY: imgPt.y };
          bumpRender();
        }
        return;
      }

      if (interactionMode === 'crop') {
        // Start drawing a brand-new crop box if user drags outside existing handles
        dragActionRef.current = { kind: 'crop-create', startImgPt: imgPt };
        return;
      }

      // MOVE MODE: hit-test selected layer handles -> layer body -> free canvas pan
      const layerHit = hitTestLayers(imgPt.x, imgPt.y);
      if (layerHit) {
        setSelectedLayerId(layerHit.layer.id);
        if (layerHit.hit === 'rotate') {
          dragActionRef.current = {
            kind: 'layer-rotate',
            layerId: layerHit.layer.id,
            centerX: layerHit.ox,
            centerY: layerHit.oy,
          };
        } else if (layerHit.hit === 'resize') {
          const dist = Math.max(10, Math.hypot(imgPt.x - layerHit.ox, imgPt.y - layerHit.oy));
          dragActionRef.current = {
            kind: 'layer-resize',
            layerId: layerHit.layer.id,
            startDist: dist,
            origSize: layerHit.layer.size,
            origW: layerHit.layer.widthPx,
            origH: layerHit.layer.heightPx,
          };
        } else {
          dragActionRef.current = {
            kind: 'layer-move',
            layerId: layerHit.layer.id,
            offsetX: imgPt.x - layerHit.ox,
            offsetY: imgPt.y - layerHit.oy,
          };
        }
        return;
      }

      // Clicked empty canvas area in Move Mode -> deselect layer & start smooth canvas pan!
      setSelectedLayerId(null);
      setIsPanning(true);
      dragActionRef.current = {
        kind: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: panX,
        origPanY: panY,
      };
    },
    [
      hasImage,
      zoom,
      panX,
      panY,
      getImgCoords,
      interactionMode,
      buildUnmaskedBaseCanvas,
      bgConfig,
      runBgComputation,
      showToast,
      stampMaskBrush,
      stampRetouchBrush,
      drawTool,
      stampPrivacyBrush,
      brushOpacity,
      brushColor,
      brushSize,
      hitTestLayers,
      bumpRender,
    ]
  );

  const handleCropHandlePointerDown = useCallback(
    (e: React.PointerEvent, handle: CropHandle) => {
      e.stopPropagation();
      if (!cropRect || !stageRef.current) return;
      try {
        stageRef.current.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      const startImgPt = getImgCoords(e.clientX, e.clientY);
      dragActionRef.current = {
        kind: 'crop-handle',
        handle,
        startImgPt,
        origRect: { ...cropRect },
      };
    },
    [cropRect, getImgCoords]
  );

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointersRef.current.has(e.pointerId)) {
        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Handle 2-finger pinch zoom & pan
      if (activePointersRef.current.size === 2 && pinchStartRef.current && stageRef.current && canvasRef.current) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const nextZoom = Math.max(0.25, Math.min(4, pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist)));
        const rawPanX = pinchStartRef.current.panX + (midX - pinchStartRef.current.midX);
        const rawPanY = pinchStartRef.current.panY + (midY - pinchStartRef.current.midY);
        const sRect = stageRef.current.getBoundingClientRect();
        const cRect = canvasRef.current.getBoundingClientRect();
        const clamped = clampPanOffset(rawPanX, rawPanY, sRect.width, sRect.height, cRect.width, cRect.height);
        setZoom(Number(nextZoom.toFixed(2)));
        setPanX(clamped.x);
        setPanY(clamped.y);
        return;
      }

      const act = dragActionRef.current;
      if (!act) return;

      if (act.kind === 'pan' && stageRef.current && canvasRef.current) {
        const rawX = act.origPanX + (e.clientX - act.startX);
        const rawY = act.origPanY + (e.clientY - act.startY);
        const sRect = stageRef.current.getBoundingClientRect();
        const cRect = canvasRef.current.getBoundingClientRect();
        const clamped = clampPanOffset(rawX, rawY, sRect.width, sRect.height, cRect.width, cRect.height);
        setPanX(clamped.x);
        setPanY(clamped.y);
        return;
      }

      const imgPt = getImgCoords(e.clientX, e.clientY);

      if (act.kind === 'crop-handle') {
        const dx = imgPt.x - act.startImgPt.x;
        const dy = imgPt.y - act.startImgPt.y;
        const updated = updateCropRectByHandle(
          act.origRect,
          act.handle,
          dx,
          dy,
          imageDims.w,
          imageDims.h,
          cropAspect
        );
        setCropRect(updated);
        return;
      }

      if (act.kind === 'crop-create') {
        const created = computeConstrainedCropRect(
          act.startImgPt,
          imgPt,
          imageDims.w,
          imageDims.h,
          cropAspect
        );
        setCropRect(created);
        return;
      }

      if (act.kind === 'layer-move') {
        const rawX = (imgPt.x - act.offsetX) / Math.max(1, imageDims.w);
        const rawY = (imgPt.y - act.offsetY) / Math.max(1, imageDims.h);
        const snapped = computeSmartGuides(rawX, rawY, act.layerId, docRef.current.layers, {
          guidesEnabled: docRef.current.smartGuides.enabled,
          snapToGrid: docRef.current.smartGuides.snapToGrid,
          gridSize: docRef.current.grid.size,
        });
        setActiveGuides(snapped.guides);
        const pxX = Math.round(snapped.x * imageDims.w);
        const pxY = Math.round(snapped.y * imageDims.h);
        const snapTag = snapped.guides.length > 0 && snapped.guides[0].label ? ` • ${snapped.guides[0].label}` : '';
        setDragPositionLabel(`X: ${pxX}px  Y: ${pxY}px${snapTag}`);
        handleUpdateLayer(act.layerId, { x: snapped.x, y: snapped.y }, false);
        return;
      }

      if (act.kind === 'layer-resize') {
        const layer = docRef.current.layers.find((l) => l.id === act.layerId);
        if (!layer) return;
        const ox = layer.x * imageDims.w;
        const oy = layer.y * imageDims.h;
        const dist = Math.max(12, Math.hypot(imgPt.x - ox, imgPt.y - oy));
        const factor = dist / act.startDist;
        const patch: Partial<StudioLayer> = {
          size: Math.max(16, Math.min(520, Math.round(act.origSize * factor))),
        };
        if (act.origW) patch.widthPx = Math.max(24, Math.min(1600, Math.round(act.origW * factor)));
        if (act.origH) patch.heightPx = Math.max(24, Math.min(1600, Math.round(act.origH * factor)));
        setDragPositionLabel(`Scale: ${Math.round(factor * 100)}%`);
        handleUpdateLayer(act.layerId, patch, false);
        return;
      }

      if (act.kind === 'layer-rotate') {
        const angleRad = Math.atan2(imgPt.y - act.centerY, imgPt.x - act.centerX);
        let deg = Math.round((angleRad * 180) / Math.PI + 90);
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        setDragPositionLabel(`Angle: ${deg}°`);
        handleUpdateLayer(act.layerId, { rotation: deg }, false);
        return;
      }

      if (act.kind === 'draw-shape') {
        setShapeDraft({ x1: act.startX, y1: act.startY, x2: imgPt.x, y2: imgPt.y });
        return;
      }

      if (act.kind === 'draw-free') {
        if (drawTool === 'blur' || drawTool === 'pixelate' || drawTool === 'privacy-blur') {
          stampPrivacyBrush(imgPt.x, imgPt.y);
        } else {
          const dCtx = drawCanvasRef.current.getContext('2d')!;
          dCtx.save();
          dCtx.globalCompositeOperation = drawTool === 'eraser' ? 'destination-out' : 'source-over';
          dCtx.globalAlpha = drawTool === 'highlighter' ? Math.min(0.45, brushOpacity / 100) : brushOpacity / 100;
          dCtx.strokeStyle = brushColor;
          dCtx.lineWidth = brushSize;
          dCtx.lineCap = 'round';
          dCtx.lineJoin = 'round';
          if (drawTool === 'neon') {
            dCtx.shadowColor = brushColor;
            dCtx.shadowBlur = brushSize * 0.9;
          }
          dCtx.beginPath();
          dCtx.moveTo(act.lastX, act.lastY);
          dCtx.lineTo(imgPt.x, imgPt.y);
          dCtx.stroke();
          dCtx.restore();
        }
        act.lastX = imgPt.x;
        act.lastY = imgPt.y;
        bumpRender();
        return;
      }

      if (act.kind === 'retouch') {
        stampRetouchBrush(imgPt.x, imgPt.y);
        act.lastX = imgPt.x;
        act.lastY = imgPt.y;
        bumpRender();
        return;
      }

      if (act.kind === 'mask') {
        stampMaskBrush(imgPt.x, imgPt.y, 'layer-mask');
        act.lastX = imgPt.x;
        act.lastY = imgPt.y;
        bumpRender();
        return;
      }

      if (act.kind === 'bg-refine') {
        stampMaskBrush(imgPt.x, imgPt.y, 'bg-refine');
        act.lastX = imgPt.x;
        act.lastY = imgPt.y;
        bumpRender();
      }
    },
    [
      getImgCoords,
      imageDims,
      cropAspect,
      handleUpdateLayer,
      drawTool,
      stampPrivacyBrush,
      brushOpacity,
      brushColor,
      brushSize,
      stampRetouchBrush,
      stampMaskBrush,
      bumpRender,
    ]
  );

  const handleStagePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      activePointersRef.current.delete(e.pointerId);
      if (activePointersRef.current.size < 2) {
        pinchStartRef.current = null;
      }

      const act = dragActionRef.current;
      dragActionRef.current = null;
      setIsPanning(false);
      setActiveGuides([]);
      setDragPositionLabel(null);

      if (!act) return;

      if (act.kind === 'draw-shape' && shapeDraft) {
        const dCtx = drawCanvasRef.current.getContext('2d')!;
        drawShapeToContext(
          dCtx,
          drawTool,
          shapeDraft.x1,
          shapeDraft.y1,
          shapeDraft.x2,
          shapeDraft.y2,
          brushColor,
          brushSize,
          brushOpacity
        );
        setShapeDraft(null);
        pushHistory();
        bumpRender();
      } else if (
        act.kind === 'layer-move' ||
        act.kind === 'layer-resize' ||
        act.kind === 'layer-rotate' ||
        act.kind === 'draw-free' ||
        act.kind === 'retouch' ||
        act.kind === 'mask'
      ) {
        pushHistory();
      }
    },
    [shapeDraft, drawTool, brushColor, brushSize, brushOpacity, pushHistory, bumpRender]
  );

  // Mouse wheel zoom inside stage (Ctrl+wheel or wheel on Move mode)
  const handleStageWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (!hasImage) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.12 : -0.12;
        setZoom((z) => Number(Math.max(0.25, Math.min(4, z + delta)).toFixed(2)));
      }
    },
    [hasImage]
  );

  // Export canvas builder (matches exact canvas output at user's chosen resolution!)
  const renderExportCanvas = useCallback(
    ({ width, height, transparent }: { width: number; height: number; transparent: boolean }) => {
      const out = createBlankCanvas(width, height);
      if (!baseImageRef.current || !originalImageRef.current) return out;
      const baseDims = getTransformedDimensions(baseImageRef.current, docRef.current.rotation);
      const scale = width / Math.max(1, baseDims.w);

      // Render at scale onto temp canvas, then fit cleanly to exact requested width x height
      const rendered = createBlankCanvas(width, height);
      renderStudioCanvas({
        targetCanvas: rendered,
        baseImage: baseImageRef.current,
        originalImage: originalImageRef.current,
        doc: docRef.current,
        drawCanvas: drawCanvasRef.current,
        privacyCanvas: privacyCanvasRef.current,
        retouchCanvas: retouchCanvasRef.current,
        maskCanvas: maskCanvasRef.current,
        bgAlphaCanvas: bgAlphaCanvasRef.current,
        bgRemovalPreview: { ...bgConfig, active: false },
        selectedLayerId: null,
        activeGuides: [],
        dragPositionLabel: null,
        showOriginalOnly: false,
        forExport: true,
        transparentExport: transparent,
        outputScale: scale,
      });

      const oCtx = out.getContext('2d')!;
      if (!transparent) {
        oCtx.fillStyle = '#141413';
        oCtx.fillRect(0, 0, width, height);
      }
      oCtx.drawImage(rendered, 0, 0, width, height);
      return out;
    },
    [bgConfig]
  );

  // Switch tab & auto-set helpful mode
  const handleSelectTab = useCallback(
    (tab: EditorTab) => {
      setActiveTab(tab);
      setMobilePanelOpen(true);
      if (tab === 'draw') {
        setInteractionMode('draw');
      } else if (tab !== 'crop' && interactionMode === 'crop') {
        setCropRect(null);
        setInteractionMode('move');
      } else if (tab !== 'bg' && tab !== 'layers' && interactionMode !== 'move') {
        setInteractionMode('move');
      }
    },
    [interactionMode]
  );

  // Canvas background class
  const stageBgClass =
    canvasBg === 'checker'
      ? 'canvas-bg-checker'
      : canvasBg === 'obsidian'
      ? 'canvas-bg-obsidian'
      : canvasBg === 'light'
      ? 'canvas-bg-light'
      : 'canvas-bg-dark';

  const stageCursorClass =
    interactionMode === 'move'
      ? isPanning
        ? 'cursor-grabbing'
        : 'cursor-grab'
      : interactionMode === 'crop' || interactionMode === 'draw' || interactionMode === 'retouch' || interactionMode === 'mask' || interactionMode === 'bg-refine' || interactionMode === 'bg-pick'
      ? 'cursor-crosshair'
      : 'cursor-default';

  const renderInspectorPanel = () => {
    switch (activeTab) {
      case 'adjust':
        return (
          <AdjustPanel
            adjustments={doc.adjustments}
            curves={doc.curves}
            histogramCanvasRef={histogramCanvasRef}
            onChangeAdjustment={handleChangeAdjustment}
            onResetAdjustment={handleResetAdjustment}
            onResetAllAdjustments={handleResetAllAdjustments}
            onChangeCurve={handleChangeCurve}
            onResetCurves={handleResetCurves}
            onAutoEnhance={handleAutoEnhance}
          />
        );
      case 'filters':
        return (
          <FiltersPanel
            filter={doc.filter}
            filterIntensity={doc.filterIntensity}
            gradient={doc.gradient}
            gradientOpacity={doc.gradientOpacity}
            gradientBlend={doc.gradientBlend}
            symmetry={doc.symmetry}
            frame={doc.frame}
            frameWidth={doc.frameWidth}
            onSelectFilter={(id) => {
              setDoc((prev) => {
                const next = { ...prev, filter: id };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
            }}
            onChangeFilterIntensity={(val, commit) => {
              setDoc((prev) => {
                const next = { ...prev, filterIntensity: val };
                docRef.current = next;
                if (commit) pushHistory(next);
                return next;
              });
            }}
            onSelectGradient={(id) => {
              setDoc((prev) => {
                const next = { ...prev, gradient: id };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
            }}
            onChangeGradientOpacity={(val, commit) => {
              setDoc((prev) => {
                const next = { ...prev, gradientOpacity: val };
                docRef.current = next;
                if (commit) pushHistory(next);
                return next;
              });
            }}
            onChangeGradientBlend={(blend) => {
              setDoc((prev) => {
                const next = { ...prev, gradientBlend: blend };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
            }}
            onSelectSymmetry={(sym) => {
              setDoc((prev) => {
                const next = { ...prev, symmetry: sym };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
            }}
            onFlipH={() => handleFlip('h')}
            onFlipV={() => handleFlip('v')}
            onChangeFrame={(frame) => {
              setDoc((prev) => {
                const next = { ...prev, frame };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
            }}
            onChangeFrameWidth={(val, commit) => {
              setDoc((prev) => {
                const next = { ...prev, frameWidth: val };
                docRef.current = next;
                if (commit) pushHistory(next);
                return next;
              });
            }}
          />
        );
      case 'crop':
        return (
          <CropGridPanel
            interactionMode={interactionMode}
            aspectRatio={cropAspect}
            grid={doc.grid}
            onEnterCropMode={handleEnterCropMode}
            onSelectAspectRatio={handleSelectAspectRatio}
            onApplyCrop={handleApplyCrop}
            onCancelCrop={handleCancelCrop}
            onSwitchToMoveMode={() => {
              setCropRect(null);
              setInteractionMode('move');
              showToast('Move Mode active: drag image freely or pinch to zoom.');
            }}
            onResetPosition={handleResetPosition}
            onRotateLeft={() => handleRotate(270)}
            onRotateRight={() => handleRotate(90)}
            onFlipH={() => handleFlip('h')}
            onFlipV={() => handleFlip('v')}
            onUpdateGrid={(patch) => {
              setDoc((prev) => {
                const next = { ...prev, grid: { ...prev.grid, ...patch } };
                docRef.current = next;
                return next;
              });
            }}
          />
        );
      case 'draw':
        return (
          <DrawBlurPanel
            drawTool={drawTool}
            brushSize={brushSize}
            brushOpacity={brushOpacity}
            brushColor={brushColor}
            pixelBlockSize={pixelBlockSize}
            onSelectDrawTool={(tool) => {
              setDrawTool(tool);
              setInteractionMode('draw');
            }}
            onChangeBrushSize={setBrushSize}
            onChangeBrushOpacity={setBrushOpacity}
            onChangeBrushColor={setBrushColor}
            onChangePixelBlockSize={setPixelBlockSize}
            onClearDrawings={() => {
              drawCanvasRef.current = createBlankCanvas(imageDims.w || 1, imageDims.h || 1);
              pushHistory();
              bumpRender();
              showToast('Drawings cleared.');
            }}
            onClearPrivacy={() => {
              privacyCanvasRef.current = createBlankCanvas(imageDims.w || 1, imageDims.h || 1);
              pushHistory();
              bumpRender();
              showToast('Blur & privacy strokes cleared.');
            }}
          />
        );
      case 'text':
        return (
          <TextMemePanel
            selectedLayer={selectedLayer}
            onAddTextLayer={(cfg) => {
              const pxSize = Math.max(20, Math.round(((imageDims.w || 1200) * cfg.sizePct) / 100));
              addLayer({
                id: `text-${Date.now()}`,
                type: 'text',
                name: cfg.text.slice(0, 18) || 'Text Layer',
                visible: true,
                locked: false,
                opacity: cfg.opacity,
                blendMode: 'source-over',
                x: 0.5,
                y: 0.5,
                rotation: cfg.rotation,
                size: pxSize,
                text: cfg.text,
                fontFamily: cfg.fontFamily,
                fontName: cfg.fontName,
                color: cfg.color,
                bold: cfg.bold,
                italic: cfg.italic,
                underline: cfg.underline,
                align: cfg.align,
                letterSpacing: cfg.letterSpacing,
                lineHeight: cfg.lineHeight,
                shadowBlur: cfg.shadowBlur,
                outlineColor: cfg.outlineColor,
                outlineWidth: cfg.outlineWidth,
                bgPill: cfg.bgPill,
                bgColor: cfg.bgColor,
              });
              showToast(`Added "${cfg.fontName}" text layer`);
            }}
            onUpdateSelectedLayer={handleUpdateSelectedLayer}
            onDeleteSelectedLayer={() => {
              if (selectedLayerId) handleDeleteLayer(selectedLayerId);
            }}
            onAddEmojiLayers={(emojis) => {
              if (!hasImage) {
                showToast('Open a photo first to place emojis.');
                return;
              }
              const baseSize = Math.max(54, Math.round((imageDims.w || 1200) * 0.085));
              const newLayers: StudioLayer[] = emojis.map((em, idx) => ({
                id: `emoji-${Date.now()}-${idx}`,
                type: 'emoji',
                name: `Emoji ${em}`,
                visible: true,
                locked: false,
                opacity: 1,
                blendMode: 'source-over',
                x: Math.min(0.86, Math.max(0.14, 0.5 + (idx - (emojis.length - 1) / 2) * 0.09)),
                y: 0.5,
                rotation: 0,
                size: baseSize,
                text: em,
              }));
              setDoc((prev) => {
                const next = { ...prev, layers: [...prev.layers, ...newLayers] };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
              setSelectedLayerId(newLayers[newLayers.length - 1].id);
              setInteractionMode('move');
              showToast(`Added ${emojis.length} emoji layer${emojis.length > 1 ? 's' : ''}. Drag to position.`);
            }}
            onAddWatermark={(text, pos, opacity) => {
              addLayer({
                id: `wm-${Date.now()}`,
                type: 'watermark',
                name: `Watermark (${pos})`,
                visible: true,
                locked: false,
                opacity,
                blendMode: 'source-over',
                x: 0.5,
                y: 0.5,
                rotation: 0,
                size: 28,
                text,
                watermarkPosition: pos,
              });
              showToast('Watermark added!');
            }}
            onApplyMeme={(top, bottom, template) => {
              if (!hasImage) {
                showToast('Open a photo first to create a meme.');
                return;
              }
              setDoc((prev) => {
                const withoutMeme = prev.layers.filter((l) => l.type !== 'meme');
                const memeLayer: StudioLayer = {
                  id: `meme-${Date.now()}`,
                  type: 'meme',
                  name: `Meme (${template})`,
                  visible: true,
                  locked: false,
                  opacity: 1,
                  blendMode: 'source-over',
                  x: 0.5,
                  y: 0.5,
                  rotation: 0,
                  size: 64,
                  memeTop: top,
                  memeBottom: bottom,
                  memeTemplate: template,
                };
                const next = { ...prev, layers: [...withoutMeme, memeLayer] };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
              showToast('Meme captions applied!');
            }}
            onClearMeme={() => {
              setDoc((prev) => {
                const next = { ...prev, layers: prev.layers.filter((l) => l.type !== 'meme') };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
              showToast('Meme overlay cleared.');
            }}
            onToast={showToast}
          />
        );
      case 'stickers':
        return (
          <StickersShapesPanel
            selectedLayer={selectedLayer}
            onAddSticker={(emoji) => {
              addLayer({
                id: `stk-${Date.now()}`,
                type: 'sticker',
                name: `Sticker ${emoji}`,
                visible: true,
                locked: false,
                opacity: 1,
                blendMode: 'source-over',
                x: 0.5,
                y: 0.5,
                rotation: 0,
                size: Math.max(60, Math.round((imageDims.w || 1200) * 0.095)),
                text: emoji,
              });
              showToast(`Added sticker ${emoji}`);
            }}
            onAddShape={(cfg: {
              kind: VectorShapeKind;
              fillColor: string;
              strokeColor: string;
              strokeWidth: number;
              filled: boolean;
            }) => {
              const side = Math.max(120, Math.round((imageDims.w || 1200) * 0.22));
              addLayer({
                id: `shape-${Date.now()}`,
                type: 'shape',
                name: `Shape (${cfg.kind})`,
                visible: true,
                locked: false,
                opacity: 1,
                blendMode: 'source-over',
                x: 0.5,
                y: 0.5,
                rotation: 0,
                size: Math.round(side / 2),
                shapeKind: cfg.kind,
                widthPx: cfg.kind === 'line' || cfg.kind === 'arrow' ? Math.round(side * 1.4) : side,
                heightPx: cfg.kind === 'line' ? Math.round(side * 0.35) : side,
                fillColor: cfg.fillColor,
                strokeColor: cfg.strokeColor,
                strokeWidth: cfg.strokeWidth,
                filled: cfg.filled,
              });
              showToast(`Added ${cfg.kind} shape`);
            }}
            onAddCustomImageSticker={(file) => {
              if (!file.type.startsWith('image/')) {
                showToast('Please select a valid image file for your custom sticker.');
                return;
              }
              const reader = new FileReader();
              reader.onload = async () => {
                if (typeof reader.result !== 'string') return;
                try {
                  const im = await loadImageElement(reader.result);
                  const aspect = im.naturalWidth / Math.max(1, im.naturalHeight);
                  addLayer({
                    id: `img-stk-${Date.now()}`,
                    type: 'image',
                    name: file.name.slice(0, 18) || 'Image Sticker',
                    visible: true,
                    locked: false,
                    opacity: 1,
                    blendMode: 'source-over',
                    x: 0.5,
                    y: 0.5,
                    rotation: 0,
                    size: Math.max(90, Math.round((imageDims.w || 1200) * 0.14)),
                    imageSrc: reader.result,
                    aspect,
                  });
                  showToast('Custom image sticker added!');
                } catch {
                  showToast('Could not load custom sticker image.');
                }
              };
              reader.readAsDataURL(file);
            }}
            onUpdateSelectedLayer={handleUpdateSelectedLayer}
          />
        );
      case 'bg':
        return (
          <BgRetouchPanel
            bgConfig={bgConfig}
            bgProcessing={bgProcessing}
            bgRemovedPercent={bgRemovedPercent}
            bgError={bgError}
            interactionMode={interactionMode}
            retouchTool={retouchTool}
            retouchBrushSize={retouchBrushSize}
            retouchStrength={retouchStrength}
            colorGrading={doc.colorGrading}
            onUpdateBgConfig={handleUpdateBgConfig}
            onRunAutoBgPreview={handleRunAutoBgPreview}
            onStartColorPickBg={handleStartColorPickBg}
            onToggleBgRefineBrush={handleToggleBgRefineBrush}
            onApplyBgRemoval={handleApplyBgRemoval}
            onCancelBgPreview={handleCancelBgPreview}
            onRestoreOriginalBg={handleRestoreOriginalBg}
            onSelectRetouchTool={(tool) => {
              setRetouchTool(tool);
              setInteractionMode('retouch');
              showToast(`Retouch "${tool}" brush active. Paint on the photo.`);
            }}
            onChangeRetouchSize={setRetouchBrushSize}
            onChangeRetouchStrength={setRetouchStrength}
            onClearRetouch={() => {
              retouchCanvasRef.current = createBlankCanvas(imageDims.w || 1, imageDims.h || 1);
              pushHistory();
              bumpRender();
              showToast('Retouch strokes cleared.');
            }}
            onChangeColorGrading={<K extends keyof ColorGradingState>(key: K, val: ColorGradingState[K], commit?: boolean) => {
              setDoc((prev) => {
                const next = { ...prev, colorGrading: { ...prev.colorGrading, [key]: val } };
                docRef.current = next;
                if (commit) pushHistory(next);
                return next;
              });
            }}
            onResetColorGrading={() => {
              setDoc((prev) => {
                const next = { ...prev, colorGrading: { ...DEFAULT_COLOR_GRADING } };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
              showToast('Color grading reset.');
            }}
          />
        );
      case 'collage':
        return (
          <CollagePanel
            collage={collage}
            onChangeCollage={(patch) => setCollage((prev) => ({ ...prev, ...patch }))}
            onSetSlotImage={(slotIndex, file) => {
              if (!file.type.startsWith('image/')) {
                showToast('Please select a valid image file for this collage slot.');
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result !== 'string') return;
                setCollage((prev) => {
                  const slots = prev.slots.map((s, idx) =>
                    idx === slotIndex ? { ...s, src: reader.result as string, offsetX: 0, offsetY: 0, scale: 1 } : s
                  );
                  return { ...prev, slots };
                });
                showToast(`Loaded photo into Slot ${slotIndex + 1}`);
              };
              reader.readAsDataURL(file);
            }}
            onUpdateSlotTransform={(slotIndex, patch: Partial<CollageSlot>) => {
              setCollage((prev) => ({
                ...prev,
                slots: prev.slots.map((s, idx) => (idx === slotIndex ? { ...s, ...patch } : s)),
              }));
            }}
            onLoadCurrentPhotoIntoSlot={(slotIndex) => {
              if (!canvasRef.current || !hasImage) {
                showToast('Open a photo in the editor first.');
                return;
              }
              const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.92);
              setCollage((prev) => ({
                ...prev,
                slots: prev.slots.map((s, idx) =>
                  idx === slotIndex ? { ...s, src: dataUrl, offsetX: 0, offsetY: 0, scale: 1 } : s
                ),
              }));
              showToast(`Copied active photo into Slot ${slotIndex + 1}`);
            }}
            onApplyCollageToCanvas={async () => {
              const out = await renderCollageToCanvas();
              await loadPhotoFromDataUrl(out.toDataURL('image/png'), `collage-${collage.layout}.png`);
              setActiveTab('adjust');
            }}
            onExportCollageDirect={async () => {
              const out = await renderCollageToCanvas();
              const link = document.createElement('a');
              link.download = `your-edits-collage-${collage.layout}.png`;
              link.href = out.toDataURL('image/png');
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              showToast('Collage PNG downloaded!');
            }}
          />
        );
      case 'layers':
        return (
          <LayersPanel
            layers={doc.layers}
            selectedLayerId={selectedLayerId}
            smartGuides={doc.smartGuides}
            interactionMode={interactionMode}
            maskAction={maskAction}
            maskEdge={maskEdge}
            maskBrushSize={maskBrushSize}
            onSelectLayer={(id) => {
              setSelectedLayerId(id);
              setInteractionMode('move');
            }}
            onUpdateLayer={handleUpdateLayer}
            onMoveLayer={handleMoveLayerOrder}
            onDuplicateLayer={handleDuplicateLayer}
            onDeleteLayer={handleDeleteLayer}
            onAssignGroup={(id, groupName) => {
              handleUpdateLayer(id, { groupName: groupName || undefined }, true);
              showToast(groupName ? `Assigned to group "${groupName}"` : 'Removed from group');
            }}
            onToggleGroupVisibility={handleToggleGroupVisibility}
            onAlignLayer={handleAlignLayer}
            onUpdateSmartGuides={(patch) => {
              setDoc((prev) => {
                const next = { ...prev, smartGuides: { ...prev.smartGuides, ...patch } };
                docRef.current = next;
                return next;
              });
            }}
            onToggleMaskMode={() => {
              setInteractionMode((m) => (m === 'mask' ? 'move' : 'mask'));
            }}
            onChangeMaskAction={setMaskAction}
            onChangeMaskEdge={setMaskEdge}
            onChangeMaskBrushSize={setMaskBrushSize}
            onInvertMask={() => {
              const mCtx = maskCanvasRef.current.getContext('2d', { willReadFrequently: true })!;
              const imgData = mCtx.getImageData(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
              const d = imgData.data;
              for (let i = 0; i < d.length; i += 4) {
                d[i] = 255;
                d[i + 1] = 255;
                d[i + 2] = 255;
                d[i + 3] = 255 - d[i + 3];
              }
              mCtx.putImageData(imgData, 0, 0);
              setDoc((prev) => {
                const next = { ...prev, hasMaskData: true };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
              bumpRender();
              showToast('Layer mask inverted.');
            }}
            onResetMask={() => {
              maskCanvasRef.current = createBlankCanvas(imageDims.w || 1, imageDims.h || 1, true);
              setDoc((prev) => {
                const next = { ...prev, hasMaskData: false };
                docRef.current = next;
                pushHistory(next);
                return next;
              });
              bumpRender();
              showToast('Layer mask cleared.');
            }}
          />
        );
      case 'project':
        return (
          <ProjectPanel
            fileName={doc.fileName}
            saveStatus={saveStatus}
            lastSavedAt={lastSavedAt}
            hasSavedSession={hasSavedSession}
            canvasBg={canvasBg}
            onChangeFileName={(name) => setDoc((prev) => ({ ...prev, fileName: name }))}
            onSaveProject={() => handleSaveProject(false)}
            onRestoreSession={handleRestoreSession}
            onResetAllEdits={handleResetAllEdits}
            onClearProjectConfirmed={handleClearProjectConfirmed}
            onChangeCanvasBg={setCanvasBg}
          />
        );
    }
  };

  const loadSamplePhoto = useCallback(
    async (assetUrl: string, fallbackFactory: () => string, fileName: string) => {
      try {
        const img = await loadImageElement(assetUrl);
        const c = createBlankCanvas(img.naturalWidth || img.width, img.naturalHeight || img.height);
        c.getContext('2d')!.drawImage(img, 0, 0);
        await loadPhotoFromDataUrl(c.toDataURL('image/jpeg', 0.92), fileName);
      } catch {
        await loadPhotoFromDataUrl(fallbackFactory(), fileName);
      }
    },
    [loadPhotoFromDataUrl]
  );

  const activeTabMeta = TOOL_TABS.find((t) => t.id === activeTab) || TOOL_TABS[0];

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#141413] text-[#EAE6DF]">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleOpenFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* ================= EDITOR TOP BAR ================= */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-1.5 border-b border-[#2C2C29] bg-[#141413] px-2 sm:gap-2 sm:px-4">
        {/* Left: Logo + Home */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex min-h-[40px] items-center gap-2 rounded-[2px] px-1 py-1 text-left transition-colors hover:bg-[#1C1C1A] sm:px-2"
            title="Back to YOUR EDITS Homepage"
            aria-label="YOUR EDITS Home"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[#C8A96A] bg-[#1C1C1A] font-mono-tabular text-[11px] font-semibold tracking-wider text-[#EAE6DF]">
              YE
            </span>
            <span className="font-display hidden truncate text-sm font-bold tracking-tight text-[#EAE6DF] sm:inline">
              YOUR <span className="text-[#C8A96A]">EDITS</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            className="hidden min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF] sm:inline-flex"
            aria-label="Home"
          >
            <HomeIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span className="hidden md:inline">Home</span>
          </button>
        </div>

        {/* Center: Undo / Redo / Auto Enhance / Compare Original */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIdx <= 0}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF] disabled:cursor-not-allowed disabled:opacity-35"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <UndoIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIdx >= historyLen - 1 || historyLen === 0}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF] disabled:cursor-not-allowed disabled:opacity-35"
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            <RedoIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleAutoEnhance}
            disabled={!hasImage}
            className="hidden min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A] disabled:opacity-35 sm:inline-flex"
            title="Auto Enhance"
          >
            <AutoToneIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span className="hidden xl:inline">Auto Enhance</span>
          </button>

          <button
            type="button"
            onClick={() => setCompareOriginal((c) => !c)}
            disabled={!hasImage}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border px-2.5 text-xs font-medium transition-colors disabled:opacity-35 ${
              compareOriginal
                ? 'border-[#E04F26] bg-[#E04F26]/20 text-[#EAE6DF]'
                : 'border-[#2C2C29] bg-[#1C1C1A] text-[#D8D3CA] hover:border-[#C8A96A]'
            }`}
            title="Compare Original (Hold Spacebar)"
          >
            <CompareIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span className="hidden lg:inline">{compareOriginal ? 'Original' : 'Compare'}</span>
          </button>

          <button
            type="button"
            onClick={handleAnalyzePhoto}
            disabled={!hasImage}
            className="hidden min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF] disabled:opacity-35 md:inline-flex"
            title="Photo Exposure & Tone Check"
          >
            <HistogramIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span className="hidden xl:inline">Tone Check</span>
          </button>
        </div>

        {/* Right: Open, Save, Help, Export */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
            title="Open Image"
          >
            <FolderOpenIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span className="hidden sm:inline">Open</span>
          </button>

          <button
            type="button"
            onClick={() => handleSaveProject(false)}
            disabled={!hasImage}
            className="hidden min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A] disabled:opacity-35 md:inline-flex"
            title="Save Project Locally (Ctrl+S)"
          >
            <ProjectIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span className="hidden xl:inline">Save</span>
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
            title="Help & Tutorials"
            aria-label="Help"
          >
            <HelpIcon className="h-4 w-4 text-[#C8A96A]" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (!hasImage) {
                showToast('Open an image first before exporting.');
                return;
              }
              setExportOpen(true);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] bg-[#E04F26] px-3.5 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E]"
          >
            <ExportIcon className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>
        </div>
      </header>

      {/* ================= MAIN STUDIO BODY ================= */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Left Tool Rail */}
        <aside
          aria-label="Editing Tool Categories"
          className="studio-scroll hidden w-[82px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-[#2C2C29] bg-[#141413] py-2 lg:flex"
        >
          {TOOL_TABS.map(({ id, shortLabel, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectTab(id)}
                title={label}
                className={`relative flex w-[68px] flex-col items-center justify-center gap-1.5 rounded-[2px] border px-1 py-2.5 font-mono-tabular text-[10px] tracking-[0.04em] transition-colors ${
                  active
                    ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                    : 'border-transparent text-[#9E9B94] hover:border-[#2C2C29] hover:bg-[#1C1C1A] hover:text-[#EAE6DF]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#E04F26]' : 'text-[#9E9B94]'}`} />
                <span className="truncate">{shortLabel}</span>
              </button>
            );
          })}
        </aside>

        {/* Center Canvas Workspace */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[#10100F]">
          {/* Workspace Sub-Toolbar: Mode Switch, Dimensions, Zoom, Fit, 100%, Reset Position */}
          <div className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2C29] bg-[#1C1C1A] px-3 py-1.5 text-xs">
            {/* Mode Switcher */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCropRect(null);
                  setInteractionMode('move');
                }}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] border px-2.5 text-[11px] font-medium transition-colors ${
                  interactionMode === 'move'
                    ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:text-[#EAE6DF]'
                }`}
                title="Move Mode: drag canvas freely or reposition layers"
              >
                <MoveIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
                <span>Move</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('crop');
                  handleEnterCropMode();
                }}
                disabled={!hasImage}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-35 ${
                  interactionMode === 'crop'
                    ? 'border-[#E04F26] bg-[#E04F26]/20 text-[#EAE6DF]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:text-[#EAE6DF]'
                }`}
                title="Crop Mode: drag 8 handles to crop image"
              >
                <CropIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
                <span>Crop</span>
              </button>

              {interactionMode !== 'move' && interactionMode !== 'crop' && (
                <span className="hidden items-center gap-1.5 rounded-[2px] border border-[#C8A96A]/60 bg-[#141413] px-2 py-1 font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#C8A96A] sm:inline-flex">
                  Active: {interactionMode.replace('-', ' ')}
                </span>
              )}

              {hasImage && (
                <span className="hidden rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2 py-1 font-mono-tabular text-[11px] text-[#9E9B94] md:inline">
                  {imageDims.w} × {imageDims.h} px
                </span>
              )}
            </div>

            {/* Zoom & Alignment Quick Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Number(Math.max(0.25, z - 0.15).toFixed(2)))}
                disabled={!hasImage}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#141413] text-[#D8D3CA] transition-colors hover:border-[#C8A96A] disabled:opacity-35"
                title="Zoom Out"
                aria-label="Zoom Out"
              >
                <ZoomOutIcon className="h-3.5 w-3.5" />
              </button>

              <span className="min-w-[48px] text-center font-mono-tabular text-[11px] text-[#C8A96A]">
                {Math.round(zoom * 100)}%
              </span>

              <button
                type="button"
                onClick={() => setZoom((z) => Number(Math.min(4, z + 0.15).toFixed(2)))}
                disabled={!hasImage}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#141413] text-[#D8D3CA] transition-colors hover:border-[#C8A96A] disabled:opacity-35"
                title="Zoom In"
                aria-label="Zoom In"
              >
                <ZoomInIcon className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleResetPosition}
                disabled={!hasImage}
                className={`hidden min-h-[32px] items-center gap-1 rounded-[2px] border px-2 text-[11px] font-medium transition-colors disabled:opacity-35 sm:inline-flex ${
                  !actualSizeMode && zoom === 1 && panX === 0 && panY === 0
                    ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:text-[#EAE6DF]'
                }`}
                title="Fit to Screen & Reset Position"
              >
                <FitIcon className="h-3 w-3" />
                <span>Fit</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActualSizeMode(true);
                  setZoom(1);
                  setPanX(0);
                  setPanY(0);
                  showToast('Actual Size (1:1 pixels). Drag to pan.');
                }}
                disabled={!hasImage}
                className={`hidden min-h-[32px] items-center rounded-[2px] border px-2 font-mono-tabular text-[11px] transition-colors disabled:opacity-35 md:inline-flex ${
                  actualSizeMode
                    ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:text-[#EAE6DF]'
                }`}
                title="Actual Size (100% pixel scale)"
              >
                100%
              </button>

              <button
                type="button"
                onClick={handleResetPosition}
                disabled={!hasImage || (panX === 0 && panY === 0 && zoom === 1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#141413] text-[#D8D3CA] transition-colors hover:border-[#C8A96A] disabled:opacity-35"
                title="Reset Position"
                aria-label="Reset Position"
              >
                <ResetIcon className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setDoc((prev) => ({ ...prev, grid: { ...prev.grid, enabled: !prev.grid.enabled } }))}
                disabled={!hasImage}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-[2px] border transition-colors disabled:opacity-35 ${
                  doc.grid.enabled
                    ? 'border-[#C8A96A] bg-[#242421] text-[#C8A96A]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:text-[#EAE6DF]'
                }`}
                title="Toggle Grid Overlay"
                aria-label="Toggle Grid Overlay"
              >
                <GridIcon className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setDoc((prev) => ({
                    ...prev,
                    smartGuides: { ...prev.smartGuides, enabled: !prev.smartGuides.enabled },
                  }))
                }
                disabled={!hasImage}
                className={`hidden h-8 w-8 items-center justify-center rounded-[2px] border transition-colors disabled:opacity-35 sm:inline-flex ${
                  doc.smartGuides.enabled
                    ? 'border-[#C8A96A] bg-[#242421] text-[#C8A96A]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:text-[#EAE6DF]'
                }`}
                title="Toggle Smart Guides"
                aria-label="Toggle Smart Guides"
              >
                <GuidesIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Stage Area */}
          <div
            ref={stageRef}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            onWheel={handleStageWheel}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFile(false);
              handleOpenFile(e.dataTransfer.files?.[0]);
            }}
            className={`relative flex flex-1 touch-none items-center justify-center overflow-hidden p-4 select-none sm:p-6 ${stageBgClass} ${
              hasImage ? stageCursorClass : ''
            }`}
          >
            {/* Drag-and-Drop Overlay */}
            {isDraggingFile && (
              <div className="pointer-events-none absolute inset-4 z-40 flex items-center justify-center rounded-[2px] border-2 border-dashed border-[#C8A96A] bg-[#141413]/95">
                <div className="text-center">
                  <UploadIcon className="mx-auto mb-3 h-9 w-9 text-[#C8A96A]" />
                  <p className="font-display text-lg font-bold text-[#EAE6DF]">
                    Drop photo to open in YOUR EDITS
                  </p>
                  <p className="mt-1 font-mono-tabular text-[11px] text-[#9E9B94]">
                    JPG, PNG, or WebP · processed locally in your browser
                  </p>
                </div>
              </div>
            )}

            {/* Empty State Upload Dropzone */}
            {!hasImage ? (
              <div className="mx-auto flex w-full max-w-xl flex-col items-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] p-6 text-center sm:p-10">
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#141413]">
                  <ImageFrameIcon className="h-6 w-6 text-[#C8A96A]" />
                </div>
                <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#C8A96A]">
                  DARKROOM WORKSPACE · LOCAL ENGINE
                </p>
                <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#EAE6DF] sm:text-3xl">
                  Open a Photo to Start Editing
                </h1>
                <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#9E9B94] sm:text-sm">
                  Drag and drop any JPG, PNG, or WebP image here, upload from your device, or try a
                  built-in studio sample. All edits stay 100% private on your device.
                </p>

                <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[2px] bg-[#E04F26] px-6 text-sm font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E]"
                  >
                    <UploadIcon className="h-4 w-4" />
                    <span>Upload Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      loadSamplePhoto(
                        samplePictureImg,
                        generateSunsetLandscapeDataUrl,
                        'sample-picture.jpg'
                      )
                    }
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-5 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
                  >
                    <ImageFrameIcon className="h-4 w-4 text-[#C8A96A]" />
                    <span>Sample Picture</span>
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      loadSamplePhoto(
                        sampleSubjectImg,
                        generateStudioSubjectDataUrl,
                        'studio-camera-subject.jpg'
                      )
                    }
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-4 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
                  >
                    <EraserIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
                    <span>Try Subject Sample (BG Remover)</span>
                  </button>

                  {hasSavedSession && (
                    <button
                      type="button"
                      onClick={handleRestoreSession}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[2px] border border-[#C8A96A]/60 bg-[#242421] px-4 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
                    >
                      <ResetIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
                      <span>Restore &ldquo;{savedSessionName}&rdquo;</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Main Studio Canvas */}
                <canvas
                  ref={canvasRef}
                  style={{
                    transform: `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`,
                    transformOrigin: 'center center',
                    width: actualSizeMode ? `${imageDims.w}px` : undefined,
                    height: actualSizeMode ? `${imageDims.h}px` : undefined,
                  }}
                  className={`border border-[#2C2C29] will-change-transform ${
                    actualSizeMode ? 'max-w-none max-h-none' : 'max-h-full max-w-full object-contain'
                  }`}
                />

                {/* Compare Original Badge */}
                {compareOriginal && (
                  <div
                    data-stage-ui="true"
                    className="pointer-events-none absolute top-4 left-4 z-30 rounded-[2px] border border-[#C8A96A] bg-[#141413] px-3 py-1 font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#EAE6DF]"
                  >
                    ORIGINAL PREVIEW
                  </div>
                )}

                {/* Interactive 8-Handle Crop Box Overlay */}
                {interactionMode === 'crop' && cropRect && cropStageRect && (
                  <div
                    className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
                    aria-label="Interactive Crop Selection"
                  >
                    <div
                      onPointerDown={(e) => handleCropHandlePointerDown(e, 'move')}
                      style={{
                        left: `${cropStageRect.x}px`,
                        top: `${cropStageRect.y}px`,
                        width: `${Math.max(12, cropStageRect.w)}px`,
                        height: `${Math.max(12, cropStageRect.h)}px`,
                        boxShadow: '0 0 0 9999px rgba(10, 10, 9, 0.72)',
                      }}
                      className="pointer-events-auto absolute cursor-move border-2 border-[#C8A96A]"
                    >
                      {/* Rule of Thirds Hairlines */}
                      <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                        {Array.from({ length: 9 }).map((_, idx) => (
                          <div key={idx} className="border border-[#EAE6DF]/25" />
                        ))}
                      </div>

                      {/* Crop dimensions tag */}
                      <div className="pointer-events-none absolute -top-7 left-0 rounded-[2px] border border-[#C8A96A] bg-[#141413] px-2 py-0.5 font-mono-tabular text-[11px] whitespace-nowrap text-[#EAE6DF]">
                        {cropRect.w} × {cropRect.h} px
                      </div>

                      {/* 8 Architectural Square Resize Handles */}
                      {(
                        [
                          { h: 'nw' as CropHandle, cls: '-top-2 -left-2 cursor-nwse-resize' },
                          { h: 'n' as CropHandle, cls: '-top-2 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                          { h: 'ne' as CropHandle, cls: '-top-2 -right-2 cursor-nesw-resize' },
                          { h: 'e' as CropHandle, cls: 'top-1/2 -right-2 -translate-y-1/2 cursor-ew-resize' },
                          { h: 'se' as CropHandle, cls: '-bottom-2 -right-2 cursor-nwse-resize' },
                          { h: 's' as CropHandle, cls: '-bottom-2 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                          { h: 'sw' as CropHandle, cls: '-bottom-2 -left-2 cursor-nesw-resize' },
                          { h: 'w' as CropHandle, cls: 'top-1/2 -left-2 -translate-y-1/2 cursor-ew-resize' },
                        ] as const
                      ).map(({ h, cls }) => (
                        <button
                          key={h}
                          type="button"
                          aria-label={`Resize crop ${h}`}
                          onPointerDown={(e) => handleCropHandlePointerDown(e, h)}
                          className={`absolute h-3.5 w-3.5 rounded-[1px] border border-[#141413] bg-[#C8A96A] ${cls}`}
                        />
                      ))}
                    </div>

                    {/* Floating Apply / Cancel Bar */}
                    <div
                      data-stage-ui="true"
                      className="pointer-events-auto absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-1.5"
                    >
                      <button
                        type="button"
                        onClick={handleApplyCrop}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] bg-[#E04F26] px-4 text-xs font-medium text-[#EAE6DF] transition-colors hover:bg-[#C8431E]"
                      >
                        <CheckIcon className="h-4 w-4" />
                        <span>Apply Crop</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelCrop}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-3.5 text-xs font-medium text-[#D8D3CA] transition-colors hover:text-[#EAE6DF]"
                      >
                        <CloseIcon className="h-4 w-4" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </main>

        {/* Desktop Right Inspector Panel */}
        <aside
          aria-label="Tool Controls Inspector"
          className="hidden w-[340px] shrink-0 flex-col border-l border-[#2C2C29] bg-[#1C1C1A] lg:flex"
        >
          <div className="flex items-center justify-between border-b border-[#2C2C29] bg-[#141413] px-4 py-3">
            <div className="flex items-center gap-2">
              <activeTabMeta.Icon className="h-4 w-4 text-[#C8A96A]" />
              <h2 className="font-display text-sm font-bold text-[#EAE6DF]">{activeTabMeta.label}</h2>
            </div>
            <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#7A7872]">
              {interactionMode}
            </span>
          </div>
          <div className="studio-scroll flex-1 overflow-y-auto p-4">{renderInspectorPanel()}</div>
        </aside>
      </div>

      {/* ================= MOBILE / TABLET COLLAPSIBLE INSPECTOR SHEET ================= */}
      <div className="shrink-0 border-t border-[#2C2C29] bg-[#1C1C1A] pb-[env(safe-area-inset-bottom)] lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePanelOpen((o) => !o)}
          className="flex min-h-[48px] w-full items-center justify-between border-b border-[#2C2C29] bg-[#141413] px-4 text-xs font-medium text-[#EAE6DF]"
        >
          <span className="flex items-center gap-2">
            <activeTabMeta.Icon className="h-4 w-4 text-[#C8A96A]" />
            <span>{activeTabMeta.label} Controls</span>
          </span>
          <span className="flex items-center gap-1 font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#C8A96A]">
            {mobilePanelOpen ? 'Hide' : 'Open'}
            {mobilePanelOpen ? <ChevronDownIcon className="h-4 w-4" /> : <ChevronUpIcon className="h-4 w-4" />}
          </span>
        </button>

        {mobilePanelOpen && (
          <div className="studio-scroll max-h-[42vh] overflow-y-auto p-4">{renderInspectorPanel()}</div>
        )}

        {/* Mobile Bottom Scrollable Tool Bar (>=48px touch targets) */}
        <nav
          aria-label="Mobile Tool Navigation"
          className="flex items-center gap-1 overflow-x-auto border-t border-[#2C2C29] bg-[#141413] px-2 py-1.5"
        >
          {TOOL_TABS.map(({ id, shortLabel, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectTab(id)}
                className={`flex min-h-[48px] min-w-[62px] shrink-0 flex-col items-center justify-center gap-1 rounded-[2px] border px-2 font-mono-tabular text-[10px] transition-colors ${
                  active
                    ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                    : 'border-transparent text-[#9E9B94] hover:text-[#EAE6DF]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#E04F26]' : ''}`} />
                <span>{shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* ================= MODALS & DRAWERS ================= */}
      <ExportModal
        open={exportOpen}
        defaultFileName={doc.fileName}
        sourceWidth={imageDims.w}
        sourceHeight={imageDims.h}
        renderExportCanvas={renderExportCanvas}
        onClose={() => setExportOpen(false)}
        onToast={showToast}
      />

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <PhotoRatingDrawer
        open={ratingOpen}
        result={heuristicResult}
        hasImage={hasImage}
        onClose={() => setRatingOpen(false)}
        onAnalyzeNow={handleAnalyzePhoto}
        onApplyAutoEnhance={() => {
          handleAutoEnhance();
          window.setTimeout(handleAnalyzePhoto, 80);
        }}
      />

      {/* ================= TOAST NOTIFICATION ================= */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-[106px] left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-[2px] border border-[#C8A96A] bg-[#141413] px-4 py-2 text-center font-mono-tabular text-xs text-[#EAE6DF]"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
};
