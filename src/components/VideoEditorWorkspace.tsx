import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdjustIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CropIcon,
  DrawIcon,
  ExportIcon,
  FiltersIcon,
  FolderOpenIcon,
  HomeIcon,
  ImageFrameIcon,
  ScissorsIcon,
  ShapesIcon,
  TextIcon,
  UploadIcon,
  VideoIcon,
  VolumeIcon,
} from './icons/StudioIcons';
import {
  AI_AVATAR_BADGES,
  applyChromaKeyCutout,
  buildVideoCssFilter,
  computeKenBurnsTransform,
  computeWaveformPeaksFromChannelData,
  DEFAULT_VIDEO_GRADE,
  formatTimecode,
  generateDeterministicWaveform,
  getTotalTimelineDuration,
  hitTestMosaicBox,
  hitTestOverlay,
  insertFreezeFrame,
  resolveTimelinePlayback,
  splitSegmentsAt,
  VIDEO_FX_PRESETS,
} from '../engine/videoEngine';
import type {
  CanvasFxEffect,
  MosaicBox,
  SubtitleCue,
  VideoAspectId,
  VideoBgBorderConfig,
  VideoCutoutConfig,
  VideoDrawStroke,
  VideoExportQuality,
  VideoGradeState,
  VideoMaskType,
  VideoMusicTrack,
  VideoOverlayItem,
  VideoSegment,
  VideoTabId,
} from '../types/video';
import { MultiTrackTimeline } from './video/MultiTrackTimeline';
import { VideoInspectorPanels } from './video/VideoInspectorPanels';

interface VideoEditorWorkspaceProps {
  onNavigateHome: () => void;
  onSwitchToPhoto: () => void;
}

const VIDEO_TABS: Array<{
  id: VideoTabId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'trim', label: 'Trim', Icon: ScissorsIcon },
  { id: 'fx', label: 'FX / AI', Icon: FiltersIcon },
  { id: 'color', label: 'Color', Icon: AdjustIcon },
  { id: 'audio', label: 'Audio', Icon: VolumeIcon },
  { id: 'text', label: 'Text', Icon: TextIcon },
  { id: 'stickers', label: 'Stickers', Icon: ShapesIcon },
  { id: 'frame', label: 'Frame', Icon: CropIcon },
  { id: 'draw', label: 'Draw', Icon: DrawIcon },
];

const DEFAULT_CUTOUT: VideoCutoutConfig = {
  enabled: false,
  keyColor: '#141A24',
  tolerance: 52,
  bgMode: 'checker',
  replacementColor: '#1C1C1A',
};

const DEFAULT_BG_BORDER: VideoBgBorderConfig = {
  mode: 'black',
  color: '#1C1C1A',
  padding: 0,
  borderWidth: 6,
  borderColor: '#C8A96A',
};

const DEFAULT_MOSAIC: MosaicBox = {
  enabled: false,
  x: 0.5,
  y: 0.5,
  w: 0.24,
  h: 0.22,
  blockSize: 16,
};

function applyCanvasFxOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fx: CanvasFxEffect | undefined,
  timeSec: number
) {
  if (!fx || fx === 'none') return;

  ctx.save();
  if (fx === 'vignette') {
    const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.26, w / 2, h / 2, Math.max(w, h) * 0.68);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (fx === 'scanlines') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1.5);
    }
  } else if (fx === 'grain') {
    ctx.fillStyle = 'rgba(234, 230, 223, 0.08)';
    const seed = Math.floor(timeSec * 24);
    for (let i = 0; i < 240; i++) {
      const rx = ((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1;
      const ry = ((Math.sin(i * 93.9898 + seed * 19.123) * 24634.6345) % 1 + 1) % 1;
      ctx.fillRect(rx * w, ry * h, 2, 2);
    }
  } else if (fx === 'glitch') {
    const bandCount = 5;
    for (let i = 0; i < bandCount; i++) {
      const y = ((((Math.sin(timeSec * 9 + i * 3.1) + 1) / 2) * 0.85) + 0.05) * h;
      const bh = 8 + (i % 3) * 10;
      const shift = Math.sin(timeSec * 22 + i * 5) * 18;
      ctx.drawImage(ctx.canvas, 0, y, w, bh, shift, y, w, bh);
    }
    ctx.fillStyle = 'rgba(224, 79, 38, 0.12)';
    ctx.fillRect(0, ((timeSec * 140) % h), w, 6);
  } else if (fx === 'vhs') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    for (let y = 0; y < h; y += 5) {
      ctx.fillRect(0, y, w, 2);
    }
    const trackingY = ((timeSec * 90) % h);
    ctx.fillStyle = 'rgba(234, 230, 223, 0.16)';
    ctx.fillRect(0, trackingY, w, 18);
    ctx.fillStyle = '#EAE6DF';
    ctx.font = `600 ${Math.max(14, Math.round(h * 0.03))}px "IBM Plex Mono", monospace`;
    ctx.fillText(`PLAY ▶  ${formatTimecode(timeSec)}`, 22, 34);
  } else if (fx === 'rgb-split') {
    ctx.globalAlpha = 0.25;
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(ctx.canvas, 6, 0);
    ctx.fillStyle = 'rgba(224, 79, 38, 0.16)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(75, 160, 220, 0.14)';
    ctx.fillRect(0, 0, w, h);
  } else if (fx === 'duotone-gold') {
    ctx.globalCompositeOperation = 'color';
    ctx.fillStyle = '#C8A96A';
    ctx.fillRect(0, 0, w, h);
  } else if (fx === 'duotone-crimson') {
    ctx.globalCompositeOperation = 'color';
    ctx.fillStyle = '#E04F26';
    ctx.fillRect(0, 0, w, h);
  } else if (fx === 'halftone') {
    ctx.fillStyle = 'rgba(20, 20, 19, 0.24)';
    const step = Math.max(10, Math.round(Math.min(w, h) / 60));
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (fx === 'pixelate') {
    const scale = 0.08;
    const sw = Math.max(16, Math.round(w * scale));
    const sh = Math.max(16, Math.round(h * scale));
    const tmp = document.createElement('canvas');
    tmp.width = sw;
    tmp.height = sh;
    const tctx = tmp.getContext('2d');
    if (tctx) {
      tctx.drawImage(ctx.canvas, 0, 0, sw, sh);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, sw, sh, 0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
    }
  } else if (fx === 'letterbox') {
    const barH = Math.round(h * 0.13);
    ctx.fillStyle = '#0A0A09';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
  } else if (fx === 'warm-glow') {
    const g = ctx.createRadialGradient(w * 0.72, h * 0.28, 10, w * 0.72, h * 0.28, Math.max(w, h) * 0.65);
    g.addColorStop(0, 'rgba(242, 169, 80, 0.28)');
    g.addColorStop(1, 'rgba(242, 169, 80, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (fx === 'frost') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(160, 210, 235, 0.18)');
    g.addColorStop(1, 'rgba(20, 42, 60, 0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (fx === 'strobe') {
    const pulse = (Math.sin(timeSec * 14) + 1) * 0.12;
    ctx.fillStyle = `rgba(234, 230, 223, ${pulse.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  } else if (fx === 'prism') {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(224, 79, 38, 0.18)');
    g.addColorStop(0.5, 'rgba(200, 169, 106, 0.08)');
    g.addColorStop(1, 'rgba(92, 142, 168, 0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (fx === 'frame-border') {
    const inset = Math.round(Math.min(w, h) * 0.04);
    ctx.strokeStyle = '#C8A96A';
    ctx.lineWidth = Math.max(2, Math.round(Math.min(w, h) * 0.004));
    ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  }
  ctx.restore();
}

export const VideoEditorWorkspace: React.FC<VideoEditorWorkspaceProps> = ({
  onNavigateHome,
  onSwitchToPhoto,
}) => {
  const [activeTab, setActiveTab] = useState<VideoTabId>('trim');
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  // Source video state
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isSampleReel, setIsSampleReel] = useState(false);
  const [fileName, setFileName] = useState('untitled-reel');
  const [videoDims, setVideoDims] = useState({ w: 1280, h: 720 });

  // Multi-track timeline & playback state
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [segments, setSegments] = useState<VideoSegment[]>([]);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [reversePlayback, setReversePlayback] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>(() => generateDeterministicWaveform(56));
  const [coverDataUrl, setCoverDataUrl] = useState<string | null>(null);
  const [exportQuality, setExportQuality] = useState<VideoExportQuality>('high');

  // Music track state
  const [musicTrack, setMusicTrack] = useState<VideoMusicTrack | null>(null);

  // TTS Voiceover state
  const [ttsText, setTtsText] = useState('');
  const [ttsRate, setTtsRate] = useState(1);
  const [ttsPitch, setTtsPitch] = useState(1);
  const [ttsVoices, setTtsVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [ttsSelectedVoice, setTtsSelectedVoice] = useState('');
  const [ttsSpeaking, setTtsSpeaking] = useState(false);
  const [ttsAutoSpeak, setTtsAutoSpeak] = useState(false);

  // Visual FX, AI Edit, Color & Cutout state
  const [grade, setGrade] = useState<VideoGradeState>(DEFAULT_VIDEO_GRADE);
  const [aiEnhanced, setAiEnhanced] = useState(false);
  const [cutout, setCutout] = useState<VideoCutoutConfig>(DEFAULT_CUTOUT);

  // Frame, Story, BG/Border, Ken Burns & Mask state
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [aspect, setAspect] = useState<VideoAspectId>('original');
  const [bgBorder, setBgBorder] = useState<VideoBgBorderConfig>(DEFAULT_BG_BORDER);
  const [kenBurnsEnabled, setKenBurnsEnabled] = useState(false);
  const [maskType, setMaskType] = useState<VideoMaskType>('none');

  // Text, Subtitles, Stickers, AI Avatars & Overlays state
  const [overlayTitle, setOverlayTitle] = useState('');
  const [overlaySub, setOverlaySub] = useState('');
  const [titlePosition, setTitlePosition] = useState<'top' | 'center' | 'bottom'>('bottom');
  const [titleColor, setTitleColor] = useState('#EAE6DF');
  const [subtitles, setSubtitles] = useState<SubtitleCue[]>([]);
  const [overlays, setOverlays] = useState<VideoOverlayItem[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);

  // Mosaic censor blur & Freehand drawing state
  const [mosaic, setMosaic] = useState<MosaicBox>(DEFAULT_MOSAIC);
  const [drawMode, setDrawMode] = useState(false);
  const [drawColor, setDrawColor] = useState('#E04F26');
  const [drawSize, setDrawSize] = useState(6);
  const [drawStrokes, setDrawStrokes] = useState<VideoDrawStroke[]>([]);

  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const overlayImgInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cutoutBufferRef = useRef<HTMLCanvasElement | null>(null);
  const overlayImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const virtualClockRef = useRef<number>(0);
  const lastFrameTsRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);

  // Pointer drag state for canvas (freehand draw / drag overlay / drag mosaic box)
  const dragModeRef = useRef<
    | { type: 'none' }
    | { type: 'draw'; strokeId: string }
    | { type: 'overlay'; id: string }
    | { type: 'mosaic' }
  >({ type: 'none' });

  const hasVideo = Boolean(videoUrl) || isSampleReel;

  const totalDuration = useMemo(
    () => getTotalTimelineDuration(segments, Math.max(0.1, trimEnd - trimStart || duration)),
    [segments, trimStart, trimEnd, duration]
  );

  const activeFxPreset = useMemo(
    () => VIDEO_FX_PRESETS.find((p) => p.id === grade.filterId),
    [grade.filterId]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  // Load browser SpeechSynthesis voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const raw = window.speechSynthesis.getVoices();
      const seen = new Set<string>();
      const list = raw.filter((v) => {
        const dedupeKey = `${v.voiceURI || ''}::${v.name}::${v.lang}`;
        if (seen.has(dedupeKey)) return false;
        seen.add(dedupeKey);
        return true;
      });
      setTtsVoices(list);
      if (list.length > 0) {
        const firstId = list[0].voiceURI || `${list[0].name}::${list[0].lang}::0`;
        setTtsSelectedVoice((prev) => prev || firstId);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  // Cleanup object URLs
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    return () => {
      if (musicTrack?.url) URL.revokeObjectURL(musicTrack.url);
    };
  }, [musicTrack]);

  // Decode audio peaks from uploaded file using Web Audio API
  const decodePeaksFromFile = useCallback(async (file: File): Promise<number[]> => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return generateDeterministicWaveform(56, file.size % 97);
      const ctx = new AudioCtx();
      const buf = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(buf.slice(0));
      const channel = decoded.getChannelData(0);
      const peaks = computeWaveformPeaksFromChannelData(channel, 56);
      ctx.close().catch(() => undefined);
      return peaks;
    } catch {
      return generateDeterministicWaveform(56, file.size % 97);
    }
  }, []);

  const handleOpenVideoFile = useCallback(
    (file?: File) => {
      if (!file) return;
      if (!file.type.startsWith('video/')) {
        showToast('Please select a valid MP4, WebM, or MOV video file.');
        return;
      }
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      const nextUrl = URL.createObjectURL(file);
      setIsSampleReel(false);
      setVideoUrl(nextUrl);
      setFileName(file.name.replace(/\.[^.]+$/, '') || 'studio-clip');
      setGrade(DEFAULT_VIDEO_GRADE);
      setAiEnhanced(false);
      setCutout(DEFAULT_CUTOUT);
      setRotation(0);
      setFlipH(false);
      setAspect('original');
      setBgBorder(DEFAULT_BG_BORDER);
      setKenBurnsEnabled(false);
      setMaskType('none');
      setReversePlayback(false);
      setCoverDataUrl(null);
      setIsPlaying(false);
      virtualClockRef.current = 0;
      decodePeaksFromFile(file).then(setWaveformPeaks);
      showToast(`Loaded ${file.name}`);
    },
    [videoUrl, showToast, decodePeaksFromFile]
  );

  const handleLoadSampleReel = useCallback(() => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(null);
    setIsSampleReel(true);
    setFileName('darkroom-sample-reel');
    setVideoDims({ w: 1280, h: 720 });
    setDuration(10);
    setTrimStart(0);
    setTrimEnd(10);
    setSegments([{ id: 'main-0', start: 0, end: 10, label: 'Main Reel' }]);
    setSelectedSegmentId('main-0');
    setCurrentTime(0);
    virtualClockRef.current = 0;
    setWaveformPeaks(generateDeterministicWaveform(56, 21));
    setGrade(DEFAULT_VIDEO_GRADE);
    setAiEnhanced(false);
    setCutout(DEFAULT_CUTOUT);
    setRotation(0);
    setFlipH(false);
    setAspect('original');
    setBgBorder(DEFAULT_BG_BORDER);
    setKenBurnsEnabled(false);
    setMaskType('none');
    setReversePlayback(false);
    setCoverDataUrl(null);
    setIsPlaying(true);
    showToast('Loaded Sample Video Reel');
  }, [videoUrl, showToast]);

  const handleUploadMusic = useCallback(
    async (file?: File) => {
      if (!file) return;
      if (!file.type.startsWith('audio/')) {
        showToast('Please select a valid .mp3 or .wav audio file.');
        return;
      }
      if (musicTrack?.url) URL.revokeObjectURL(musicTrack.url);
      const url = URL.createObjectURL(file);
      const peaks = await decodePeaksFromFile(file);
      setMusicTrack({
        name: file.name,
        url,
        volume: 0.75,
        muted: false,
        duration: totalDuration || 10,
        peaks,
      });
      setWaveformPeaks(peaks);
      showToast(`Added music track: ${file.name}`);
    },
    [musicTrack, decodePeaksFromFile, totalDuration, showToast]
  );

  const handleUploadOverlayImage = useCallback(
    (file?: File) => {
      if (!file || !file.type.startsWith('image/')) {
        showToast('Please select a PNG, JPG, or WebP overlay image.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const src = String(reader.result || '');
        const img = new Image();
        img.onload = () => {
          const id = `ov-img-${Date.now().toString(36)}`;
          overlayImagesRef.current.set(id, img);
          const item: VideoOverlayItem = {
            id,
            kind: 'image',
            content: src,
            label: file.name.replace(/\.[^.]+$/, '').slice(0, 14) || 'Overlay',
            x: 0.5,
            y: 0.45,
            scale: 1,
            rotation: 0,
            start: 0,
            end: Math.max(2, totalDuration || 10),
          };
          setOverlays((prev) => [...prev, item]);
          setSelectedOverlayId(id);
          showToast('Added image overlay — drag on canvas to move');
        };
        img.src = src;
      };
      reader.readAsDataURL(file);
    },
    [totalDuration, showToast]
  );

  // Draw procedural sample reel frame onto any 2D context
  const drawSampleReelScene = useCallback(
    (ctx: CanvasRenderingContext2D, drawW: number, drawH: number, t: number) => {
      const grad = ctx.createLinearGradient(-drawW / 2, -drawH / 2, -drawW / 2, drawH / 2);
      const shift = Math.sin(t * 0.6) * 0.08;
      grad.addColorStop(0, '#141A24');
      grad.addColorStop(0.5 + shift, '#3C2F28');
      grad.addColorStop(0.76, '#D96B27');
      grad.addColorStop(1, '#141413');
      ctx.fillStyle = grad;
      ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);

      const sunX = -drawW * 0.28 + (t / 10) * drawW * 0.56;
      const sunY = -drawH * 0.05 + Math.sin((t / 10) * Math.PI) * -drawH * 0.14;
      ctx.fillStyle = '#F2C17D';
      ctx.beginPath();
      ctx.arc(sunX, sunY, Math.min(drawW, drawH) * 0.085, 0, Math.PI * 2);
      ctx.fill();

      const parallax = (t / 10) * drawW * 0.08;
      ctx.fillStyle = '#1E232B';
      ctx.beginPath();
      ctx.moveTo(-drawW / 2, drawH / 2);
      ctx.lineTo(-drawW / 2, drawH * 0.06);
      ctx.lineTo(-drawW * 0.2 - parallax * 0.5, -drawH * 0.1);
      ctx.lineTo(drawW * 0.08 - parallax * 0.5, drawH * 0.08);
      ctx.lineTo(drawW * 0.34 - parallax * 0.5, -drawH * 0.14);
      ctx.lineTo(drawW / 2, drawH * 0.04);
      ctx.lineTo(drawW / 2, drawH / 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#141413';
      ctx.fillRect(-drawW / 2, drawH * 0.18, drawW, drawH * 0.34);
      ctx.strokeStyle = '#C8A96A';
      ctx.lineWidth = Math.max(2, drawW * 0.0022);
      ctx.beginPath();
      ctx.moveTo(-drawW / 2, drawH * 0.24);
      ctx.lineTo(drawW / 2, drawH * 0.24);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(234, 230, 223, 0.32)';
      ctx.lineWidth = 1.5;
      const inset = Math.min(drawW, drawH) * 0.06;
      ctx.strokeRect(-drawW / 2 + inset, -drawH / 2 + inset, drawW - inset * 2, drawH - inset * 2);

      ctx.fillStyle = 'rgba(234, 230, 223, 0.78)';
      ctx.font = `500 ${Math.round(Math.min(drawW, drawH) * 0.024)}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`SAMPLE REEL 01 · ${formatTimecode(t)}`, -drawW / 2 + inset + 16, -drawH / 2 + inset + 14);
    },
    []
  );

  // Full multi-track Canvas composition pipeline
  const renderFrame = useCallback(
    (virtualTimeSec: number, sourceTimeSec: number, isFrozen: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const baseW = videoDims.w || 1280;
      const baseH = videoDims.h || 720;
      let outW = rotation === 90 || rotation === 270 ? baseH : baseW;
      let outH = rotation === 90 || rotation === 270 ? baseW : baseH;

      if (aspect === '16:9') {
        outW = 1280;
        outH = 720;
      } else if (aspect === '9:16') {
        outW = 720;
        outH = 1280;
      } else if (aspect === '1:1') {
        outW = 900;
        outH = 900;
      } else if (aspect === '4:5') {
        outW = 800;
        outH = 1000;
      }

      if (canvas.width !== outW || canvas.height !== outH) {
        canvas.width = outW;
        canvas.height = outH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cssFilter = buildVideoCssFilter(grade, activeFxPreset, aiEnhanced);
      const progress01 = totalDuration > 0 ? virtualTimeSec / totalDuration : 0;
      const kb = computeKenBurnsTransform(progress01, kenBurnsEnabled);

      const drawMediaSource = (targetCtx: CanvasRenderingContext2D, w: number, h: number) => {
        if (isSampleReel) {
          drawSampleReelScene(targetCtx, w, h, sourceTimeSec);
        } else if (videoRef.current && videoRef.current.readyState >= 2) {
          const vid = videoRef.current;
          const vw = vid.videoWidth || baseW;
          const vh = vid.videoHeight || baseH;
          const scale = Math.max(w / vw, h / vh);
          const sw = vw * scale;
          const sh = vh * scale;
          targetCtx.drawImage(vid, -sw / 2, -sh / 2, sw, sh);
        }
      };

      // 1. Background Fill (Solid / Blurred Video BG / Cutout Checkerboard)
      ctx.save();
      if (cutout.enabled && cutout.bgMode === 'checker') {
        const sq = 20;
        for (let y = 0; y < outH; y += sq) {
          for (let x = 0; x < outW; x += sq) {
            ctx.fillStyle = (Math.floor(x / sq) + Math.floor(y / sq)) % 2 === 0 ? '#242421' : '#181816';
            ctx.fillRect(x, y, sq, sq);
          }
        }
      } else if (cutout.enabled && cutout.bgMode === 'color') {
        ctx.fillStyle = cutout.replacementColor;
        ctx.fillRect(0, 0, outW, outH);
      } else if (bgBorder.mode === 'blur') {
        ctx.filter = 'blur(26px) brightness(0.68)';
        ctx.translate(outW / 2, outH / 2);
        ctx.scale(1.12, 1.12);
        drawMediaSource(ctx, outW, outH);
      } else if (bgBorder.mode === 'color') {
        ctx.fillStyle = bgBorder.color;
        ctx.fillRect(0, 0, outW, outH);
      } else {
        ctx.fillStyle = '#0D0D0C';
        ctx.fillRect(0, 0, outW, outH);
      }
      ctx.restore();

      // 2. Inset & Geometric Mask Clip
      const padRatio = bgBorder.mode === 'black' ? 0 : bgBorder.padding / 100;
      const frameX = Math.round(outW * padRatio);
      const frameY = Math.round(outH * padRatio);
      const frameW = Math.max(64, outW - frameX * 2);
      const frameH = Math.max(64, outH - frameY * 2);

      ctx.save();
      if (maskType !== 'none') {
        ctx.beginPath();
        if (maskType === 'circle') {
          ctx.arc(outW / 2, outH / 2, Math.min(frameW, frameH) * 0.44, 0, Math.PI * 2);
        } else if (maskType === 'rectangle') {
          const rx = frameX + frameW * 0.08;
          const ry = frameY + frameH * 0.08;
          ctx.rect(rx, ry, frameW * 0.84, frameH * 0.84);
        } else if (maskType === 'split-h') {
          ctx.rect(frameX, frameY, frameW, frameH * 0.52);
        } else if (maskType === 'split-v') {
          ctx.rect(frameX, frameY, frameW * 0.52, frameH);
        } else if (maskType === 'cinema-bars') {
          ctx.rect(0, outH * 0.14, outW, outH * 0.72);
        }
        ctx.clip();
      } else if (padRatio > 0) {
        ctx.beginPath();
        ctx.rect(frameX, frameY, frameW, frameH);
        ctx.clip();
      }

      // 3. Draw Video Frame (with optional Chroma-Key Cutout buffer)
      if (cutout.enabled) {
        if (!cutoutBufferRef.current) {
          cutoutBufferRef.current = document.createElement('canvas');
        }
        const buf = cutoutBufferRef.current;
        const bw = Math.min(640, frameW);
        const bh = Math.max(120, Math.round((bw / frameW) * frameH));
        if (buf.width !== bw || buf.height !== bh) {
          buf.width = bw;
          buf.height = bh;
        }
        const bctx = buf.getContext('2d', { willReadFrequently: true });
        if (bctx) {
          bctx.clearRect(0, 0, bw, bh);
          bctx.save();
          bctx.filter = cssFilter;
          bctx.translate(bw / 2 + kb.panX * bw, bh / 2 + kb.panY * bh);
          bctx.scale((flipH ? -1 : 1) * kb.scale, kb.scale);
          if (rotation) bctx.rotate((rotation * Math.PI) / 180);
          const dw = rotation === 90 || rotation === 270 ? bh : bw;
          const dh = rotation === 90 || rotation === 270 ? bw : bh;
          drawMediaSource(bctx, dw, dh);
          bctx.restore();
          const imgData = bctx.getImageData(0, 0, bw, bh);
          applyChromaKeyCutout(imgData.data, cutout.keyColor, cutout.tolerance);
          bctx.putImageData(imgData, 0, 0);
          ctx.drawImage(buf, frameX, frameY, frameW, frameH);
        }
      } else {
        ctx.save();
        ctx.filter = cssFilter;
        ctx.translate(frameX + frameW / 2 + kb.panX * frameW, frameY + frameH / 2 + kb.panY * frameH);
        ctx.scale((flipH ? -1 : 1) * kb.scale, kb.scale);
        if (rotation) ctx.rotate((rotation * Math.PI) / 180);
        const dw = rotation === 90 || rotation === 270 ? frameH : frameW;
        const dh = rotation === 90 || rotation === 270 ? frameW : frameH;
        drawMediaSource(ctx, dw, dh);
        ctx.restore();
      }

      ctx.restore();

      // Optional Studio Border around padded frame
      if (bgBorder.mode === 'border' && padRatio > 0) {
        ctx.save();
        ctx.strokeStyle = bgBorder.borderColor;
        ctx.lineWidth = Math.max(2, bgBorder.borderWidth);
        ctx.strokeRect(frameX, frameY, frameW, frameH);
        ctx.restore();
      }

      // 4. Real-Time Canvas FX pass (Glitch, VHS, Scanlines, Grain, Vignette, Duotone, etc.)
      applyCanvasFxOverlay(ctx, outW, outH, activeFxPreset?.canvasFx, virtualTimeSec);

      // 5. Draggable Mosaic / Censor Blur Box
      if (mosaic.enabled) {
        const mw = Math.max(24, Math.round(mosaic.w * outW));
        const mh = Math.max(24, Math.round(mosaic.h * outH));
        const mx = Math.max(0, Math.min(outW - mw, Math.round(mosaic.x * outW - mw / 2)));
        const my = Math.max(0, Math.min(outH - mh, Math.round(mosaic.y * outH - mh / 2)));
        const block = Math.max(6, mosaic.blockSize);
        const smallW = Math.max(2, Math.round(mw / block));
        const smallH = Math.max(2, Math.round(mh / block));

        const tmp = document.createElement('canvas');
        tmp.width = smallW;
        tmp.height = smallH;
        const tctx = tmp.getContext('2d');
        if (tctx) {
          tctx.drawImage(canvas, mx, my, mw, mh, 0, 0, smallW, smallH);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(tmp, 0, 0, smallW, smallH, mx, my, mw, mh);
          ctx.imageSmoothingEnabled = true;
          ctx.strokeStyle = 'rgba(200, 169, 106, 0.85)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.strokeRect(mx, my, mw, mh);
          ctx.restore();
        }
      }

      // 6. Freehand Draw Strokes
      if (drawStrokes.length > 0) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const stroke of drawStrokes) {
          if (stroke.points.length < 2) continue;
          ctx.strokeStyle = stroke.color;
          ctx.lineWidth = stroke.size * (Math.min(outW, outH) / 720);
          ctx.beginPath();
          ctx.moveTo(stroke.points[0].x * outW, stroke.points[0].y * outH);
          for (let i = 1; i < stroke.points.length; i++) {
            ctx.lineTo(stroke.points[i].x * outW, stroke.points[i].y * outH);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // 7. Stickers, AI Avatars & Custom Image Overlays
      for (const item of overlays) {
        if (virtualTimeSec < item.start || virtualTimeSec > item.end) continue;
        ctx.save();
        const cx = item.x * outW;
        const cy = item.y * outH;
        ctx.translate(cx, cy);
        ctx.rotate((item.rotation * Math.PI) / 180);
        ctx.scale(item.scale, item.scale);

        if (item.kind === 'emoji') {
          const size = Math.round(Math.min(outW, outH) * 0.11);
          ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.content, 0, 0);
        } else if (item.kind === 'avatar') {
          const bw = Math.round(Math.min(outW, outH) * 0.32);
          const bh = Math.round(bw * 0.34);
          ctx.fillStyle = 'rgba(20, 20, 19, 0.9)';
          ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
          ctx.strokeStyle = item.accent || '#C8A96A';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);

          ctx.font = `${Math.round(bh * 0.56)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.content, -bw / 2 + 12, 0);

          ctx.fillStyle = '#EAE6DF';
          ctx.font = `700 ${Math.round(bh * 0.27)}px "Bricolage Grotesque", sans-serif`;
          ctx.fillText(item.label, -bw / 2 + bh * 0.95, -bh * 0.14);

          ctx.fillStyle = item.accent || '#C8A96A';
          ctx.font = `500 ${Math.round(bh * 0.19)}px "IBM Plex Mono", monospace`;
          ctx.fillText(item.subtitle || 'AI AVATAR', -bw / 2 + bh * 0.95, bh * 0.19);
        } else if (item.kind === 'image') {
          const img = overlayImagesRef.current.get(item.id);
          if (img && img.complete) {
            const targetW = Math.min(outW, outH) * 0.26;
            const aspectRatio = img.naturalHeight / Math.max(1, img.naturalWidth);
            const targetH = targetW * aspectRatio;
            ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
          }
        }

        if (item.id === selectedOverlayId) {
          ctx.strokeStyle = '#E04F26';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          if (item.kind === 'avatar') {
            const bw = Math.round(Math.min(outW, outH) * 0.32) + 8;
            const bh = Math.round(Math.min(outW, outH) * 0.32 * 0.34) + 8;
            ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
          } else {
            const box = Math.round(Math.min(outW, outH) * 0.14);
            ctx.strokeRect(-box / 2, -box / 2, box, box);
          }
        }
        ctx.restore();
      }

      // 8. Timed Subtitle Cues
      const activeCues = subtitles.filter(
        (cue) => virtualTimeSec >= cue.start && virtualTimeSec <= cue.end && cue.text.trim()
      );
      if (activeCues.length > 0) {
        ctx.save();
        const fontSize = Math.round(Math.min(outW, outH) * 0.04);
        ctx.font = `600 ${fontSize}px "DM Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        activeCues.forEach((cue, i) => {
          const yPos =
            cue.position === 'top'
              ? outH * 0.14 + i * fontSize * 1.4
              : cue.position === 'center'
                ? outH * 0.5 + i * fontSize * 1.4
                : outH * 0.88 - i * fontSize * 1.4;
          const metrics = ctx.measureText(cue.text.trim());
          const padX = 18;
          const padY = 10;
          if (cue.bgBox) {
            ctx.fillStyle = 'rgba(20, 20, 19, 0.84)';
            ctx.fillRect(
              outW / 2 - metrics.width / 2 - padX,
              yPos - fontSize / 2 - padY / 2,
              metrics.width + padX * 2,
              fontSize + padY
            );
          }
          ctx.fillStyle = cue.color || '#EAE6DF';
          ctx.fillText(cue.text.trim(), outW / 2, yPos);
        });
        ctx.restore();
      }

      // 9. Headline & Subtitle Slate Overlay
      if (overlayTitle.trim() || overlaySub.trim()) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const titleSize = Math.round(Math.min(outW, outH) * 0.06);
        const subSize = Math.round(Math.min(outW, outH) * 0.025);
        const yPos =
          titlePosition === 'top'
            ? outH * 0.16
            : titlePosition === 'center'
              ? outH * 0.5
              : outH * 0.78;

        if (overlayTitle.trim()) {
          ctx.font = `700 ${titleSize}px "Bricolage Grotesque", sans-serif`;
          ctx.fillStyle = 'rgba(20, 20, 19, 0.72)';
          ctx.fillText(overlayTitle.trim(), outW / 2 + 2, yPos + 2);
          ctx.fillStyle = titleColor;
          ctx.fillText(overlayTitle.trim(), outW / 2, yPos);
        }

        if (overlaySub.trim()) {
          ctx.font = `500 ${subSize}px "IBM Plex Mono", monospace`;
          ctx.fillStyle = '#C8A96A';
          ctx.fillText(overlaySub.trim(), outW / 2, yPos + titleSize * 0.72);
        }
        ctx.restore();
      }

      // Subtle Freeze badge inside preview when holding a frozen frame
      if (isFrozen) {
        ctx.save();
        ctx.fillStyle = 'rgba(20, 20, 19, 0.86)';
        ctx.fillRect(16, 16, 118, 28);
        ctx.strokeStyle = '#C8A96A';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(16, 16, 118, 28);
        ctx.fillStyle = '#C8A96A';
        ctx.font = '600 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('FREEZE HOLD', 28, 30);
        ctx.restore();
      }
    },
    [
      videoDims,
      rotation,
      aspect,
      grade,
      activeFxPreset,
      aiEnhanced,
      totalDuration,
      kenBurnsEnabled,
      isSampleReel,
      drawSampleReelScene,
      cutout,
      bgBorder,
      maskType,
      flipH,
      mosaic,
      drawStrokes,
      overlays,
      selectedOverlayId,
      subtitles,
      overlayTitle,
      overlaySub,
      titlePosition,
      titleColor,
    ]
  );

  // Sync HTMLVideoElement & Music HTMLAudioElement volume/mute/rate
  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.playbackRate = playbackRate;
      vid.muted = muted || reversePlayback;
      vid.volume = volume;
    }
  }, [playbackRate, muted, volume, videoUrl, reversePlayback]);

  useEffect(() => {
    const audio = musicAudioRef.current;
    if (!audio || !musicTrack) return;
    audio.volume = musicTrack.muted ? 0 : musicTrack.volume;
    audio.muted = musicTrack.muted;
  }, [musicTrack]);

  // Main real-time playback & multi-track rAF loop
  useEffect(() => {
    if (!hasVideo) return;

    let active = true;
    lastFrameTsRef.current = performance.now();

    const tick = (now: number) => {
      if (!active) return;
      const dt = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
      lastFrameTsRef.current = now;

      if (isPlaying) {
        let next = virtualClockRef.current + dt * playbackRate;
        if (next >= totalDuration) {
          next = 0;
        }
        virtualClockRef.current = next;

        if (now - lastUiSyncRef.current > 50) {
          lastUiSyncRef.current = now;
          setCurrentTime(next);
        }
      }

      const resolved = resolveTimelinePlayback(
        virtualClockRef.current,
        segments,
        reversePlayback,
        trimStart,
        trimEnd || duration
      );

      // Keep uploaded HTMLVideoElement aligned with resolved source time
      if (!isSampleReel && videoRef.current) {
        const vid = videoRef.current;
        if (resolved.isFrozen || reversePlayback || !isPlaying) {
          if (!vid.paused) vid.pause();
          if (Math.abs(vid.currentTime - resolved.sourceTime) > 0.04) {
            vid.currentTime = Math.max(0, Math.min(vid.duration || duration, resolved.sourceTime));
          }
        } else {
          if (vid.paused) {
            vid.play().catch(() => undefined);
          }
          if (Math.abs(vid.currentTime - resolved.sourceTime) > 0.32) {
            vid.currentTime = resolved.sourceTime;
          }
        }
      }

      // Sync optional music track audio element
      if (musicAudioRef.current && musicTrack) {
        const aud = musicAudioRef.current;
        if (isPlaying) {
          if (aud.paused) aud.play().catch(() => undefined);
          const targetAudioTime = virtualClockRef.current % Math.max(1, aud.duration || totalDuration);
          if (Math.abs(aud.currentTime - targetAudioTime) > 0.4) {
            aud.currentTime = targetAudioTime;
          }
        } else if (!aud.paused) {
          aud.pause();
        }
      }

      renderFrame(virtualClockRef.current, resolved.sourceTime, resolved.isFrozen);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [
    hasVideo,
    isSampleReel,
    isPlaying,
    playbackRate,
    totalDuration,
    segments,
    reversePlayback,
    trimStart,
    trimEnd,
    duration,
    musicTrack,
    renderFrame,
  ]);

  // Browser-native TTS handlers
  const handleSpeakTts = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Browser Text-to-Speech is not supported on this device.');
      return;
    }
    const text = ttsText.trim();
    if (!text) {
      showToast('Type a voiceover script first.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = ttsRate;
    utter.pitch = ttsPitch;
    const chosen = ttsVoices.find(
      (v, idx) => (v.voiceURI || `${v.name}::${v.lang}::${idx}`) === ttsSelectedVoice
    );
    if (chosen) utter.voice = chosen;
    utter.onstart = () => setTtsSpeaking(true);
    utter.onend = () => setTtsSpeaking(false);
    utter.onerror = () => setTtsSpeaking(false);
    window.speechSynthesis.speak(utter);
    showToast('Playing browser voiceover...');
  }, [ttsText, ttsRate, ttsPitch, ttsVoices, ttsSelectedVoice, showToast]);

  const handleStopTts = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setTtsSpeaking(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (!hasVideo) return;
    setIsPlaying((prev) => {
      const next = !prev;
      if (next && ttsAutoSpeak && ttsText.trim()) {
        handleSpeakTts();
      } else if (!next) {
        handleStopTts();
      }
      return next;
    });
  }, [hasVideo, ttsAutoSpeak, ttsText, handleSpeakTts, handleStopTts]);

  const seekTo = useCallback(
    (timeSec: number) => {
      const clamped = Math.max(0, Math.min(totalDuration || 0, timeSec));
      virtualClockRef.current = clamped;
      setCurrentTime(clamped);
      const resolved = resolveTimelinePlayback(
        clamped,
        segments,
        reversePlayback,
        trimStart,
        trimEnd || duration
      );
      if (!isSampleReel && videoRef.current) {
        videoRef.current.currentTime = resolved.sourceTime;
      }
      renderFrame(clamped, resolved.sourceTime, resolved.isFrozen);
    },
    [totalDuration, segments, reversePlayback, trimStart, trimEnd, duration, isSampleReel, renderFrame]
  );

  // Canvas pointer handlers (Freehand Draw, Drag Overlays, Drag Mosaic Censor Box)
  const getNormalizedCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!hasVideo) return;
    const pt = getNormalizedCanvasPoint(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    if (drawMode) {
      const strokeId = `stroke-${Date.now().toString(36)}`;
      dragModeRef.current = { type: 'draw', strokeId };
      setDrawStrokes((prev) => [
        ...prev,
        { id: strokeId, color: drawColor, size: drawSize, points: [pt] },
      ]);
      return;
    }

    const hitOv = hitTestOverlay(overlays, pt.x, pt.y, virtualClockRef.current);
    if (hitOv) {
      setSelectedOverlayId(hitOv.id);
      dragModeRef.current = { type: 'overlay', id: hitOv.id };
      return;
    }

    if (hitTestMosaicBox(mosaic, pt.x, pt.y)) {
      dragModeRef.current = { type: 'mosaic' };
      return;
    }

    setSelectedOverlayId(null);
    dragModeRef.current = { type: 'none' };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const mode = dragModeRef.current;
    if (mode.type === 'none') return;
    const pt = getNormalizedCanvasPoint(e);

    if (mode.type === 'draw') {
      setDrawStrokes((prev) =>
        prev.map((s) => (s.id === mode.strokeId ? { ...s, points: [...s.points, pt] } : s))
      );
    } else if (mode.type === 'overlay') {
      setOverlays((prev) =>
        prev.map((o) => (o.id === mode.id ? { ...o, x: pt.x, y: pt.y } : o))
      );
    } else if (mode.type === 'mosaic') {
      setMosaic((prev) => ({ ...prev, x: pt.x, y: pt.y }));
    }
  };

  const handleCanvasPointerUp = () => {
    dragModeRef.current = { type: 'none' };
  };

  // Multi-track timeline actions
  const handleSplitAtPlayhead = useCallback(() => {
    const next = splitSegmentsAt(segments, virtualClockRef.current);
    if (next.length === segments.length) {
      showToast('Move playhead away from clip edges to split.');
      return;
    }
    setSegments(next);
    showToast(`Split clip at ${formatTimecode(virtualClockRef.current)}`);
  }, [segments, showToast]);

  const handleInsertFreeze = useCallback(
    (seconds: number) => {
      const next = insertFreezeFrame(segments, virtualClockRef.current, seconds);
      setSegments(next);
      showToast(`Inserted ${seconds.toFixed(1)}s Freeze Frame`);
    },
    [segments, showToast]
  );

  const handleDeleteSegment = useCallback(
    (id: string) => {
      if (segments.length <= 1) return;
      setSegments((prev) => prev.filter((s) => s.id !== id));
      showToast('Removed timeline segment');
    },
    [segments.length, showToast]
  );

  const handleCaptureCover = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasVideo) return;
    setCoverDataUrl(canvas.toDataURL('image/jpeg', 0.8));
    showToast(`Cover frame set at ${formatTimecode(virtualClockRef.current)}`);
  }, [hasVideo, showToast]);

  const handleExportFramePng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasVideo) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}-frame.png`;
    a.click();
    showToast('Saved current frame as PNG');
  }, [hasVideo, fileName, showToast]);

  const handleExportWebM = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasVideo) return;
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      handleExportFramePng();
      return;
    }

    setIsExporting(true);
    showToast(`Rendering ${exportQuality.toUpperCase()} WebM video...`);

    try {
      seekTo(0);
      setIsPlaying(true);

      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const bitrate =
        exportQuality === 'ultra' ? 8_000_000 : exportQuality === 'high' ? 4_500_000 : 2_200_000;
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise<void>((resolve) => {
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const downloadUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = downloadUrl;
          a.download = `${fileName}-${exportQuality}.webm`;
          a.click();
          window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);
          resolve();
        };
      });

      recorder.start();
      const recordMs = Math.min(15000, Math.max(800, Math.round((totalDuration / playbackRate) * 1000)));
      window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, recordMs);

      await donePromise;
      showToast('Exported edited WebM video!');
    } catch {
      showToast('WebM export unavailable here. Saved PNG frame instead.');
      handleExportFramePng();
    } finally {
      setIsExporting(false);
    }
  }, [hasVideo, exportQuality, totalDuration, playbackRate, fileName, seekTo, showToast, handleExportFramePng]);

  const handleResetEdits = useCallback(() => {
    setGrade(DEFAULT_VIDEO_GRADE);
    setAiEnhanced(false);
    setCutout(DEFAULT_CUTOUT);
    setRotation(0);
    setFlipH(false);
    setAspect('original');
    setBgBorder(DEFAULT_BG_BORDER);
    setKenBurnsEnabled(false);
    setMaskType('none');
    setOverlayTitle('');
    setOverlaySub('');
    setSubtitles([]);
    setOverlays([]);
    setSelectedOverlayId(null);
    setMosaic(DEFAULT_MOSAIC);
    setDrawMode(false);
    setDrawStrokes([]);
    setPlaybackRate(1);
    setReversePlayback(false);
    setTrimStart(0);
    setTrimEnd(duration);
    if (duration > 0) {
      setSegments([{ id: 'main-reset', start: 0, end: duration, label: 'Main Clip' }]);
    }
    showToast('Reset all video studio edits');
  }, [duration, showToast]);

  const activeTabMeta = VIDEO_TABS.find((t) => t.id === activeTab) || VIDEO_TABS[0];

  const inspectorProps = {
    activeTab,
    hasVideo,
    isSampleReel,
    duration,
    totalDuration,
    currentTime,
    trimStart,
    trimEnd,
    playbackRate,
    reversePlayback,
    muted,
    volume,
    segments,
    coverDataUrl,
    exportQuality,
    grade,
    aiEnhanced,
    cutout,
    musicTrack,
    ttsText,
    ttsRate,
    ttsPitch,
    ttsVoices,
    ttsSelectedVoice,
    ttsSpeaking,
    ttsAutoSpeak,
    overlayTitle,
    overlaySub,
    titlePosition,
    titleColor,
    subtitles,
    overlays,
    selectedOverlayId,
    aspect,
    bgBorder,
    kenBurnsEnabled,
    maskType,
    rotation,
    flipH,
    mosaic,
    drawMode,
    drawColor,
    drawSize,
    drawStrokes,
    onSetTrimStart: (v: number) => {
      setTrimStart(v);
      setSegments([{ id: 'main-trim', start: v, end: Math.max(v + 0.5, trimEnd), label: 'Trimmed Clip' }]);
      seekTo(0);
    },
    onSetTrimEnd: (v: number) => {
      setTrimEnd(v);
      setSegments([{ id: 'main-trim', start: trimStart, end: Math.max(trimStart + 0.5, v), label: 'Trimmed Clip' }]);
      if (currentTime > v - trimStart) seekTo(0);
    },
    onSetPlaybackRate: setPlaybackRate,
    onToggleReverse: () => {
      setReversePlayback((r) => {
        showToast(!r ? 'Reverse playback enabled' : 'Forward playback restored');
        return !r;
      });
    },
    onSplitAtPlayhead: handleSplitAtPlayhead,
    onInsertFreeze: handleInsertFreeze,
    onDeleteSegment: handleDeleteSegment,
    onCaptureCover: handleCaptureCover,
    onSetExportQuality: setExportQuality,
    onSetVolume: setVolume,
    onSetMuted: setMuted,
    onUpdateGrade: setGrade,
    onToggleAiEnhanced: () => {
      setAiEnhanced((prev) => {
        showToast(!prev ? 'Applied AI Edit auto-enhance' : 'Disabled AI Edit preset');
        return !prev;
      });
    },
    onUpdateCutout: (patch: Partial<VideoCutoutConfig>) => setCutout((c) => ({ ...c, ...patch })),
    onTriggerMusicUpload: () => musicInputRef.current?.click(),
    onUpdateMusicVolume: (v: number) =>
      setMusicTrack((m) => (m ? { ...m, volume: v, muted: v === 0 ? true : false } : null)),
    onToggleMusicMute: () =>
      setMusicTrack((m) => (m ? { ...m, muted: !m.muted } : null)),
    onRemoveMusic: () => {
      if (musicTrack?.url) URL.revokeObjectURL(musicTrack.url);
      setMusicTrack(null);
      showToast('Removed music track');
    },
    onSetTtsText: setTtsText,
    onSetTtsRate: setTtsRate,
    onSetTtsPitch: setTtsPitch,
    onSetTtsSelectedVoice: setTtsSelectedVoice,
    onToggleTtsAutoSpeak: () => setTtsAutoSpeak((v) => !v),
    onSpeakTts: handleSpeakTts,
    onStopTts: handleStopTts,
    onSetOverlayTitle: setOverlayTitle,
    onSetOverlaySub: setOverlaySub,
    onSetTitlePosition: setTitlePosition,
    onSetTitleColor: setTitleColor,
    onAddSubtitleCue: (text?: string) => {
      const start = Number(virtualClockRef.current.toFixed(1));
      const end = Number(Math.min(totalDuration || 10, start + 2.5).toFixed(1));
      const cue: SubtitleCue = {
        id: `sub-${Date.now().toString(36)}`,
        text: text || 'Caption line',
        start,
        end: Math.max(start + 0.5, end),
        position: 'bottom',
        color: '#EAE6DF',
        bgBox: true,
      };
      setSubtitles((prev) => [...prev, cue]);
      showToast('Added timed subtitle cue');
    },
    onGenerateAutoCaptions: () => {
      const dur = Math.max(3, totalDuration || 10);
      const step = dur / 3;
      setSubtitles([
        { id: `auto-1-${Date.now()}`, text: 'Welcome to YOUR EDITS Studio', start: 0, end: Number(step.toFixed(1)), position: 'bottom', color: '#EAE6DF', bgBox: true },
        { id: `auto-2-${Date.now()}`, text: '100% Local Multi-Track Editing', start: Number(step.toFixed(1)), end: Number((step * 2).toFixed(1)), position: 'bottom', color: '#EAE6DF', bgBox: true },
        { id: `auto-3-${Date.now()}`, text: 'Export Direct in Full Quality', start: Number((step * 2).toFixed(1)), end: Number(dur.toFixed(1)), position: 'bottom', color: '#C8A96A', bgBox: true },
      ]);
      showToast('Generated timed Auto Captions track');
    },
    onUpdateSubtitleCue: (id: string, patch: Partial<SubtitleCue>) =>
      setSubtitles((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c))),
    onDeleteSubtitleCue: (id: string) =>
      setSubtitles((prev) => prev.filter((c) => c.id !== id)),
    onAddEmojiSticker: (emoji: string, label: string) => {
      const id = `st-${Date.now().toString(36)}`;
      setOverlays((prev) => [
        ...prev,
        {
          id,
          kind: 'emoji',
          content: emoji,
          label,
          x: 0.5,
          y: 0.45,
          scale: 1,
          rotation: 0,
          start: 0,
          end: Math.max(2, totalDuration || 10),
        },
      ]);
      setSelectedOverlayId(id);
      setDrawMode(false);
      showToast(`Added ${label} sticker — drag on canvas`);
    },
    onAddAiAvatar: (av: (typeof AI_AVATAR_BADGES)[number]) => {
      const id = `av-${Date.now().toString(36)}`;
      setOverlays((prev) => [
        ...prev,
        {
          id,
          kind: 'avatar',
          content: av.emoji,
          label: av.label,
          subtitle: av.role,
          accent: av.accent,
          x: 0.28,
          y: 0.82,
          scale: 1,
          rotation: 0,
          start: 0,
          end: Math.max(2, totalDuration || 10),
        },
      ]);
      setSelectedOverlayId(id);
      setDrawMode(false);
      showToast(`Added ${av.label} avatar badge`);
    },
    onTriggerOverlayImageUpload: () => overlayImgInputRef.current?.click(),
    onSelectOverlay: setSelectedOverlayId,
    onUpdateOverlay: (id: string, patch: Partial<VideoOverlayItem>) =>
      setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o))),
    onDeleteOverlay: (id: string) => {
      setOverlays((prev) => prev.filter((o) => o.id !== id));
      setSelectedOverlayId((prev) => (prev === id ? null : prev));
    },
    onApplyStoryMode: () => {
      setAspect('9:16');
      setBgBorder((b) => ({ ...b, mode: 'blur', padding: 10 }));
      showToast('Applied 9:16 Story Mode with blurred BG');
    },
    onSetAspect: setAspect,
    onUpdateBgBorder: (patch: Partial<VideoBgBorderConfig>) =>
      setBgBorder((b) => ({ ...b, ...patch })),
    onToggleKenBurns: () => {
      setKenBurnsEnabled((k) => {
        showToast(!k ? 'Ken Burns smooth zoom enabled' : 'Ken Burns zoom disabled');
        return !k;
      });
    },
    onSetMaskType: setMaskType,
    onRotate90: () => setRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270)),
    onToggleFlipH: () => setFlipH((f) => !f),
    onUpdateMosaic: (patch: Partial<MosaicBox>) => {
      setMosaic((m) => ({ ...m, ...patch }));
      if (patch.enabled) setDrawMode(false);
    },
    onToggleDrawMode: () => {
      setDrawMode((d) => {
        if (!d) setSelectedOverlayId(null);
        showToast(!d ? 'Freehand Draw ON — sketch directly on video' : 'Freehand Draw OFF');
        return !d;
      });
    },
    onSetDrawColor: setDrawColor,
    onSetDrawSize: setDrawSize,
    onUndoDrawStroke: () => setDrawStrokes((prev) => prev.slice(0, -1)),
    onClearDrawStrokes: () => setDrawStrokes([]),
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#141413] text-[#EAE6DF]">
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          handleOpenVideoFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={musicInputRef}
        type="file"
        accept="audio/*,.mp3,.wav"
        className="hidden"
        onChange={(e) => {
          handleUploadMusic(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={overlayImgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleUploadOverlayImage(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Hidden source video element */}
      {videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          playsInline
          preload="auto"
          className="hidden"
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            const d = Number.isFinite(vid.duration) ? vid.duration : 0;
            setDuration(d);
            setTrimStart(0);
            setTrimEnd(d);
            setSegments([{ id: 'main-0', start: 0, end: Math.max(0.5, d), label: 'Main Clip' }]);
            setSelectedSegmentId('main-0');
            setCurrentTime(0);
            virtualClockRef.current = 0;
            setVideoDims({ w: vid.videoWidth || 1280, h: vid.videoHeight || 720 });
          }}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      {/* Hidden music audio element */}
      {musicTrack && <audio ref={musicAudioRef} src={musicTrack.url} loop className="hidden" />}

      {/* ================= TOP BAR ================= */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-1.5 border-b border-[#2C2C29] bg-[#141413] px-2 sm:gap-2 sm:px-4">
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex min-h-[40px] items-center gap-2 rounded-[2px] px-1 py-1 text-left transition-colors hover:bg-[#1C1C1A] sm:px-2"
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
          >
            <HomeIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span className="hidden md:inline">Home</span>
          </button>

          <button
            type="button"
            onClick={onSwitchToPhoto}
            aria-label="Switch to Photo Studio"
            title="Switch to Photo Studio"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
          >
            <ImageFrameIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span className="hidden sm:inline">Photo Studio</span>
          </button>
        </div>

        <div className="font-mono-tabular hidden items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#C8A96A] lg:flex">
          <VideoIcon className="h-3.5 w-3.5" />
          <span>MULTI-TRACK VIDEO STUDIO</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Open Video"
            title="Open Video"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
          >
            <FolderOpenIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span className="hidden sm:inline">Open Video</span>
          </button>

          <button
            type="button"
            disabled={!hasVideo}
            onClick={handleExportFramePng}
            className="hidden min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF] disabled:opacity-40 md:inline-flex"
          >
            <span>Save Frame</span>
          </button>

          <button
            type="button"
            disabled={!hasVideo || isExporting}
            onClick={handleExportWebM}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] bg-[#E04F26] px-3 text-xs font-semibold text-[#141413] transition-colors hover:bg-[#C8431E] disabled:opacity-40 sm:px-4"
          >
            <ExportIcon className="h-3.5 w-3.5" />
            <span>{isExporting ? 'Exporting...' : 'Export'}</span>
          </button>
        </div>
      </header>

      {/* ================= WORKSPACE BODY ================= */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Left Tool Rail */}
        <aside
          aria-label="Video Editing Tool Categories"
          className="hidden w-[76px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-[#2C2C29] bg-[#141413] px-1.5 py-2.5 lg:flex"
        >
          {VIDEO_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex w-full flex-col items-center gap-1 rounded-[2px] border px-1 py-2 text-[10px] font-medium transition-colors ${
                  active
                    ? 'border-[#C8A96A] bg-[#1C1C1A] text-[#EAE6DF]'
                    : 'border-transparent text-[#9E9B94] hover:border-[#2C2C29] hover:bg-[#1C1C1A] hover:text-[#EAE6DF]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#E04F26]' : ''}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </aside>

        {/* Center Video Monitor & Multi-Track Timeline */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[#10100F]">
          {toast && (
            <div
              role="status"
              className="font-mono-tabular pointer-events-none absolute left-1/2 top-3 z-30 -translate-x-1/2 rounded-[2px] border border-[#C8A96A] bg-[#141413] px-4 py-2 text-xs text-[#EAE6DF]"
            >
              {toast}
            </div>
          )}

          {/* Stage */}
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-5">
            {!hasVideo ? (
              <div className="mx-auto flex w-full max-w-xl flex-col items-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] p-6 text-center sm:p-10">
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#141413]">
                  <VideoIcon className="h-6 w-6 text-[#C8A96A]" />
                </div>
                <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#C8A96A]">
                  MULTI-TRACK VIDEO DARKROOM · 100% LOCAL
                </p>
                <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#EAE6DF] sm:text-3xl">
                  Open a Video to Start Editing
                </h1>
                <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#9E9B94] sm:text-sm">
                  Upload any MP4, WebM, or MOV clip from your device, or load the built-in sample reel to test multi-track editing, 35+ FX, TTS, stickers, masks, and WebM export.
                </p>

                <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[2px] bg-[#E04F26] px-6 text-sm font-semibold text-[#141413] transition-colors hover:bg-[#C8431E]"
                  >
                    <UploadIcon className="h-4 w-4" />
                    <span>Upload Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadSampleReel}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-5 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
                  >
                    <VideoIcon className="h-4 w-4 text-[#C8A96A]" />
                    <span>Sample Video</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <canvas
                  ref={canvasRef}
                  data-testid="video-studio-canvas"
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  className={`max-h-full max-w-full border border-[#2C2C29] bg-[#0D0D0C] object-contain touch-none ${
                    drawMode ? 'cursor-crosshair' : 'cursor-grab'
                  }`}
                />
              </div>
            )}
          </div>

          {/* Multi-Track Timeline */}
          {hasVideo && (
            <MultiTrackTimeline
              currentTime={currentTime}
              totalDuration={totalDuration}
              isPlaying={isPlaying}
              isSampleReel={isSampleReel}
              muted={muted}
              playbackRate={playbackRate}
              reversePlayback={reversePlayback}
              aspect={aspect}
              segments={segments}
              selectedSegmentId={selectedSegmentId}
              waveformPeaks={waveformPeaks}
              coverDataUrl={coverDataUrl}
              musicTrack={musicTrack}
              subtitles={subtitles}
              overlays={overlays}
              onTogglePlay={togglePlay}
              onToggleMute={() => setMuted((m) => !m)}
              onSeek={seekTo}
              onSplitAtPlayhead={handleSplitAtPlayhead}
              onInsertFreeze={handleInsertFreeze}
              onCaptureCover={handleCaptureCover}
              onSelectSegment={setSelectedSegmentId}
              onDeleteSegment={handleDeleteSegment}
              onToggleMusicMute={() =>
                setMusicTrack((m) => (m ? { ...m, muted: !m.muted } : null))
              }
              onTriggerMusicUpload={() => musicInputRef.current?.click()}
              onJumpToTab={(tab) => {
                setActiveTab(tab);
                setMobilePanelOpen(true);
              }}
              onResetEdits={handleResetEdits}
            />
          )}
        </main>

        {/* Desktop Right Inspector */}
        <aside
          aria-label="Video Controls Inspector"
          className="hidden w-[312px] shrink-0 flex-col border-l border-[#2C2C29] bg-[#1C1C1A] lg:flex"
        >
          <div className="flex items-center justify-between border-b border-[#2C2C29] px-4 py-3">
            <h2 className="font-display text-sm font-bold text-[#EAE6DF]">{activeTabMeta.label}</h2>
            <span className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#C8A96A]">
              Video Studio
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <VideoInspectorPanels {...inspectorProps} />
          </div>
        </aside>
      </div>

      {/* ================= MOBILE COLLAPSIBLE SHEET + DOCKED TOOLBAR ================= */}
      <div className="shrink-0 border-t border-[#2C2C29] bg-[#141413] lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePanelOpen((v) => !v)}
          className="flex min-h-[42px] w-full items-center justify-between border-b border-[#2C2C29] bg-[#1C1C1A] px-4 text-xs font-medium text-[#EAE6DF]"
        >
          <span>{activeTabMeta.label} Controls</span>
          <span className="font-mono-tabular inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#C8A96A]">
            {mobilePanelOpen ? 'Close' : 'Open'}
            {mobilePanelOpen ? (
              <ChevronDownIcon className="h-3.5 w-3.5" />
            ) : (
              <ChevronUpIcon className="h-3.5 w-3.5" />
            )}
          </span>
        </button>

        {mobilePanelOpen && (
          <div className="max-h-[42vh] overflow-y-auto border-b border-[#2C2C29] bg-[#1C1C1A] p-4">
            <VideoInspectorPanels {...inspectorProps} />
          </div>
        )}

        <nav aria-label="Mobile video tool navigation" className="flex overflow-x-auto px-1.5 py-1.5">
          {VIDEO_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMobilePanelOpen(true);
                }}
                className={`flex min-h-[44px] min-w-[60px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[2px] border px-1.5 py-1 text-[10px] font-medium transition-colors ${
                  active
                    ? 'border-[#C8A96A] bg-[#1C1C1A] text-[#EAE6DF]'
                    : 'border-transparent text-[#9E9B94]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#E04F26]' : ''}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
