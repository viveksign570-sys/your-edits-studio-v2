import React, { useState } from 'react';
import {
  AutoToneIcon,
  DrawIcon,
  FlipHIcon,
  ImageFrameIcon,
  MaskIcon,
  PlusIcon,
  ResetIcon,
  RotateRightIcon,
  ScissorsIcon,
  TrashIcon,
  UploadIcon,
  VolumeIcon,
  VolumeMuteIcon,
} from '../icons/StudioIcons';
import {
  AI_AVATAR_BADGES,
  DEFAULT_VIDEO_GRADE,
  formatTimecode,
  VIDEO_FX_PRESETS,
  VIDEO_STICKER_GROUPS,
} from '../../engine/videoEngine';
import type {
  MosaicBox,
  SubtitleCue,
  VideoAspectId,
  VideoBgBorderConfig,
  VideoCutoutConfig,
  VideoDrawStroke,
  VideoExportQuality,
  VideoFxCategory,
  VideoGradeState,
  VideoMaskType,
  VideoMusicTrack,
  VideoOverlayItem,
  VideoSegment,
  VideoTabId,
} from '../../types/video';

interface VideoInspectorPanelsProps {
  activeTab: VideoTabId;
  hasVideo: boolean;
  isSampleReel: boolean;
  duration: number;
  totalDuration: number;
  currentTime: number;
  trimStart: number;
  trimEnd: number;
  playbackRate: number;
  reversePlayback: boolean;
  muted: boolean;
  volume: number;
  segments: VideoSegment[];
  coverDataUrl: string | null;
  exportQuality: VideoExportQuality;
  grade: VideoGradeState;
  aiEnhanced: boolean;
  cutout: VideoCutoutConfig;
  musicTrack: VideoMusicTrack | null;
  ttsText: string;
  ttsRate: number;
  ttsPitch: number;
  ttsVoices: SpeechSynthesisVoice[];
  ttsSelectedVoice: string;
  ttsSpeaking: boolean;
  ttsAutoSpeak: boolean;
  overlayTitle: string;
  overlaySub: string;
  titlePosition: 'top' | 'center' | 'bottom';
  titleColor: string;
  subtitles: SubtitleCue[];
  overlays: VideoOverlayItem[];
  selectedOverlayId: string | null;
  aspect: VideoAspectId;
  bgBorder: VideoBgBorderConfig;
  kenBurnsEnabled: boolean;
  maskType: VideoMaskType;
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  mosaic: MosaicBox;
  drawMode: boolean;
  drawColor: string;
  drawSize: number;
  drawStrokes: VideoDrawStroke[];
  onSetTrimStart: (v: number) => void;
  onSetTrimEnd: (v: number) => void;
  onSetPlaybackRate: (spd: number) => void;
  onToggleReverse: () => void;
  onSplitAtPlayhead: () => void;
  onInsertFreeze: (seconds: number) => void;
  onDeleteSegment: (id: string) => void;
  onCaptureCover: () => void;
  onSetExportQuality: (q: VideoExportQuality) => void;
  onSetVolume: (v: number) => void;
  onSetMuted: (m: boolean) => void;
  onUpdateGrade: (updater: (prev: VideoGradeState) => VideoGradeState) => void;
  onToggleAiEnhanced: () => void;
  onUpdateCutout: (patch: Partial<VideoCutoutConfig>) => void;
  onTriggerMusicUpload: () => void;
  onUpdateMusicVolume: (v: number) => void;
  onToggleMusicMute: () => void;
  onRemoveMusic: () => void;
  onSetTtsText: (t: string) => void;
  onSetTtsRate: (r: number) => void;
  onSetTtsPitch: (p: number) => void;
  onSetTtsSelectedVoice: (name: string) => void;
  onToggleTtsAutoSpeak: () => void;
  onSpeakTts: () => void;
  onStopTts: () => void;
  onSetOverlayTitle: (t: string) => void;
  onSetOverlaySub: (t: string) => void;
  onSetTitlePosition: (p: 'top' | 'center' | 'bottom') => void;
  onSetTitleColor: (c: string) => void;
  onAddSubtitleCue: (text?: string) => void;
  onGenerateAutoCaptions: () => void;
  onUpdateSubtitleCue: (id: string, patch: Partial<SubtitleCue>) => void;
  onDeleteSubtitleCue: (id: string) => void;
  onAddEmojiSticker: (emoji: string, label: string) => void;
  onAddAiAvatar: (avatar: (typeof AI_AVATAR_BADGES)[number]) => void;
  onTriggerOverlayImageUpload: () => void;
  onSelectOverlay: (id: string | null) => void;
  onUpdateOverlay: (id: string, patch: Partial<VideoOverlayItem>) => void;
  onDeleteOverlay: (id: string) => void;
  onApplyStoryMode: () => void;
  onSetAspect: (a: VideoAspectId) => void;
  onUpdateBgBorder: (patch: Partial<VideoBgBorderConfig>) => void;
  onToggleKenBurns: () => void;
  onSetMaskType: (m: VideoMaskType) => void;
  onRotate90: () => void;
  onToggleFlipH: () => void;
  onUpdateMosaic: (patch: Partial<MosaicBox>) => void;
  onToggleDrawMode: () => void;
  onSetDrawColor: (c: string) => void;
  onSetDrawSize: (s: number) => void;
  onUndoDrawStroke: () => void;
  onClearDrawStrokes: () => void;
}

const FX_CATEGORIES: VideoFxCategory[] = ['All', 'Film', 'Color', 'Stylize', 'Cinema', 'Optics'];
const DRAW_COLORS = ['#E04F26', '#C8A96A', '#EAE6DF', '#3B9E7E', '#5C8EA8', '#D64161', '#141413'];

export const VideoInspectorPanels: React.FC<VideoInspectorPanelsProps> = (props) => {
  const [fxCategory, setFxCategory] = useState<VideoFxCategory>('All');
  const [fxQuery, setFxQuery] = useState('');
  const [newCueText, setNewCueText] = useState('');

  const { activeTab, hasVideo } = props;

  if (activeTab === 'trim') {
    return (
      <div className="space-y-5">
        {/* Split, Freeze & Reverse Actions */}
        <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Cut, Freeze &amp; Direction
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!hasVideo}
              onClick={props.onSplitAtPlayhead}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2.5 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#E04F26] disabled:opacity-40"
            >
              <ScissorsIcon className="h-3.5 w-3.5 text-[#E04F26]" />
              <span>Split Clip</span>
            </button>
            <button
              type="button"
              disabled={!hasVideo}
              onClick={props.onToggleReverse}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border px-2.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                props.reversePlayback
                  ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#EAE6DF] hover:border-[#C8A96A]'
              }`}
            >
              <ResetIcon className="h-3.5 w-3.5" />
              <span>{props.reversePlayback ? 'Reverse ON' : 'Reverse'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!hasVideo}
              onClick={() => props.onInsertFreeze(2)}
              className="min-h-[38px] rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF] disabled:opacity-40"
            >
              + Freeze 2.0s
            </button>
            <button
              type="button"
              disabled={!hasVideo}
              onClick={() => props.onInsertFreeze(3)}
              className="min-h-[38px] rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2 text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF] disabled:opacity-40"
            >
              + Freeze 3.0s
            </button>
          </div>

          {props.segments.length > 1 && (
            <div className="space-y-1 pt-1">
              <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#9E9B94]">
                Timeline Segments ({props.segments.length})
              </div>
              <div className="max-h-28 space-y-1 overflow-y-auto">
                {props.segments.map((seg) => (
                  <div
                    key={seg.id}
                    className="flex items-center justify-between rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="font-mono-tabular truncate text-[#EAE6DF]">
                      {seg.label} ({seg.freezeDuration ? `${seg.freezeDuration}s hold` : `${formatTimecode(seg.start)}–${formatTimecode(seg.end)}`})
                    </span>
                    <button
                      type="button"
                      onClick={() => props.onDeleteSegment(seg.id)}
                      aria-label={`Remove segment ${seg.label}`}
                      className="ml-2 text-[#9E9B94] hover:text-[#E04F26]"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Trim Range */}
        <div className="space-y-3 border-b border-[#2C2C29] pb-4">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Timeline Trim Range
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#D8D3CA]">
              <label htmlFor="video-trim-start">In Point</label>
              <span className="font-mono-tabular text-[#C8A96A]">{formatTimecode(props.trimStart)}</span>
            </div>
            <input
              id="video-trim-start"
              type="range"
              min={0}
              max={Math.max(0.5, props.trimEnd - 0.5)}
              step={0.1}
              value={props.trimStart}
              disabled={!hasVideo}
              onChange={(e) => props.onSetTrimStart(Number(e.target.value))}
              className="studio-slider"
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#D8D3CA]">
              <label htmlFor="video-trim-end">Out Point</label>
              <span className="font-mono-tabular text-[#C8A96A]">{formatTimecode(props.trimEnd)}</span>
            </div>
            <input
              id="video-trim-end"
              type="range"
              min={Math.min(props.duration, props.trimStart + 0.5)}
              max={Math.max(0.5, props.duration)}
              step={0.1}
              value={props.trimEnd}
              disabled={!hasVideo}
              onChange={(e) => props.onSetTrimEnd(Number(e.target.value))}
              className="studio-slider"
            />
          </div>
          <div className="flex items-center justify-between rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 py-2 text-xs">
            <span className="text-[#9E9B94]">Timeline Duration</span>
            <span className="font-mono-tabular text-[#EAE6DF]">{formatTimecode(props.totalDuration)}</span>
          </div>
        </div>

        {/* Speed */}
        <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Playback Speed
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[0.5, 1, 1.5, 2].map((spd) => (
              <button
                key={spd}
                type="button"
                disabled={!hasVideo}
                onClick={() => props.onSetPlaybackRate(spd)}
                className={`font-mono-tabular min-h-[38px] rounded-[2px] border text-xs font-medium transition-colors ${
                  props.playbackRate === spd
                    ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#D8D3CA] hover:border-[#C8A96A]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* Cover Frame & Export Quality */}
        <div className="space-y-3">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Cover Frame &amp; Export Quality
          </div>
          <div className="flex items-center gap-2.5">
            {props.coverDataUrl ? (
              <img
                src={props.coverDataUrl}
                alt="Video cover preview"
                className="h-11 w-16 rounded-[2px] border border-[#C8A96A] object-cover"
              />
            ) : (
              <div className="flex h-11 w-16 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#141413] font-mono-tabular text-[10px] text-[#76736C]">
                NONE
              </div>
            )}
            <button
              type="button"
              disabled={!hasVideo}
              onClick={props.onCaptureCover}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A] disabled:opacity-40"
            >
              <ImageFrameIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
              <span>Pick Cover Frame</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'standard', label: '720p' },
                { id: 'high', label: '1080p HD' },
                { id: 'ultra', label: 'Ultra HQ' },
              ] as Array<{ id: VideoExportQuality; label: string }>
            ).map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => props.onSetExportQuality(q.id)}
                className={`font-mono-tabular min-h-[36px] rounded-[2px] border text-[11px] font-medium transition-colors ${
                  props.exportQuality === q.id
                    ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#C8A96A]'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'fx') {
    const filteredFx = VIDEO_FX_PRESETS.filter((preset) => {
      const catMatch = fxCategory === 'All' || preset.category === fxCategory;
      const qMatch = !fxQuery.trim() || preset.name.toLowerCase().includes(fxQuery.trim().toLowerCase());
      return catMatch && qMatch;
    });

    return (
      <div className="space-y-4">
        {/* AI Edit & Subject Cutout */}
        <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            AI Edit &amp; Subject Cutout
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!hasVideo}
              onClick={props.onToggleAiEnhanced}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border px-2.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                props.aiEnhanced
                  ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#EAE6DF] hover:border-[#C8A96A]'
              }`}
            >
              <AutoToneIcon className="h-3.5 w-3.5" />
              <span>{props.aiEnhanced ? 'AI Edit ON' : 'AI Edit'}</span>
            </button>
            <button
              type="button"
              disabled={!hasVideo}
              onClick={() => props.onUpdateCutout({ enabled: !props.cutout.enabled })}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[2px] border px-2.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                props.cutout.enabled
                  ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#EAE6DF] hover:border-[#C8A96A]'
              }`}
            >
              <MaskIcon className="h-3.5 w-3.5" />
              <span>{props.cutout.enabled ? 'Cutout ON' : 'Cutout'}</span>
            </button>
          </div>

          {props.cutout.enabled && (
            <div className="space-y-2.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-3">
              <div className="flex items-center justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="cutout-key-color">Chroma Key Color</label>
                <div className="flex items-center gap-1.5">
                  {['#141A24', '#00FF00', '#0047AB', '#EAE6DF'].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Key color ${hex}`}
                      onClick={() => props.onUpdateCutout({ keyColor: hex })}
                      style={{ backgroundColor: hex }}
                      className={`h-5 w-5 rounded-[2px] border ${
                        props.cutout.keyColor.toLowerCase() === hex.toLowerCase()
                          ? 'border-[#E04F26]'
                          : 'border-[#42413C]'
                      }`}
                    />
                  ))}
                  <input
                    id="cutout-key-color"
                    type="color"
                    value={props.cutout.keyColor}
                    onChange={(e) => props.onUpdateCutout({ keyColor: e.target.value })}
                    className="h-6 w-7 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                  <label htmlFor="cutout-tolerance">Key Tolerance</label>
                  <span className="font-mono-tabular text-[#C8A96A]">{props.cutout.tolerance}</span>
                </div>
                <input
                  id="cutout-tolerance"
                  type="range"
                  min={15}
                  max={130}
                  value={props.cutout.tolerance}
                  onChange={(e) => props.onUpdateCutout({ tolerance: Number(e.target.value) })}
                  className="studio-slider"
                />
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'checker', label: 'Alpha Grid' },
                    { id: 'dark', label: 'Studio Black' },
                    { id: 'color', label: 'Backdrop' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => props.onUpdateCutout({ bgMode: mode.id })}
                    className={`min-h-[32px] rounded-[2px] border text-[10px] font-medium ${
                      props.cutout.bgMode === mode.id
                        ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                        : 'border-[#2C2C29] bg-[#1C1C1A] text-[#9E9B94]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 37 Real-Time Visual FX */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
              Visual FX &amp; Looks
            </span>
            <span className="font-mono-tabular text-[10px] text-[#C8A96A]">
              {VIDEO_FX_PRESETS.length} FX
            </span>
          </div>

          <input
            type="text"
            aria-label="Search visual FX"
            value={fxQuery}
            onChange={(e) => setFxQuery(e.target.value)}
            placeholder="Filter FX (Glitch, VHS, Cinema...)"
            className="w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2.5 py-2 text-xs text-[#EAE6DF] placeholder:text-[#76736C] focus:border-[#C8A96A] focus:outline-none"
          />

          <div className="flex flex-wrap gap-1">
            {FX_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFxCategory(cat)}
                className={`font-mono-tabular rounded-[2px] border px-2 py-1 text-[10px] uppercase tracking-wider transition-colors ${
                  fxCategory === cat
                    ? 'border-[#E04F26] bg-[#E04F26] font-semibold text-[#141413]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#C8A96A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {filteredFx.map((look) => {
              const active = props.grade.filterId === look.id;
              return (
                <button
                  key={look.id}
                  type="button"
                  disabled={!hasVideo}
                  onClick={() => props.onUpdateGrade((g) => ({ ...g, filterId: look.id }))}
                  className={`flex min-h-[46px] items-center gap-2 rounded-[2px] border px-2.5 text-left text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#E04F26] bg-[#242421] text-[#EAE6DF]'
                      : 'border-[#2C2C29] bg-[#141413] text-[#D8D3CA] hover:border-[#C8A96A]'
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-[2px] border border-[#2C2C29]"
                    style={{ backgroundColor: look.swatch }}
                  />
                  <span className="truncate">{look.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'color') {
    return (
      <div className="space-y-4">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
          Live Video Color Grading
        </div>
        {[
          { id: 'v-bright', label: 'Brightness', key: 'brightness' as const, min: 50, max: 160, unit: '%' },
          { id: 'v-contrast', label: 'Contrast', key: 'contrast' as const, min: 50, max: 180, unit: '%' },
          { id: 'v-sat', label: 'Saturation', key: 'saturation' as const, min: 0, max: 200, unit: '%' },
          { id: 'v-warmth', label: 'Warmth / Cool', key: 'warmth' as const, min: -60, max: 60, unit: '' },
          { id: 'v-fade', label: 'Darkroom Fade', key: 'fade' as const, min: 0, max: 50, unit: '%' },
        ].map((item) => (
          <div key={item.key} className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#D8D3CA]">
              <label htmlFor={item.id}>{item.label}</label>
              <span className="font-mono-tabular text-[#C8A96A]">
                {props.grade[item.key]}
                {item.unit}
              </span>
            </div>
            <input
              id={item.id}
              type="range"
              min={item.min}
              max={item.max}
              value={props.grade[item.key]}
              disabled={!hasVideo}
              onChange={(e) =>
                props.onUpdateGrade((g) => ({ ...g, [item.key]: Number(e.target.value) }))
              }
              className="studio-slider"
            />
          </div>
        ))}
        <button
          type="button"
          disabled={!hasVideo}
          onClick={() => props.onUpdateGrade((g) => ({ ...DEFAULT_VIDEO_GRADE, filterId: g.filterId }))}
          className="mt-2 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#2C2C29] bg-[#141413] text-xs font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
        >
          <ResetIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
          <span>Reset Color Sliders</span>
        </button>
      </div>
    );
  }

  if (activeTab === 'audio') {
    return (
      <div className="space-y-5">
        {/* Main Video Audio */}
        <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Video Audio Mixer
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#D8D3CA]">
            <label htmlFor="video-volume">Clip Audio Gain</label>
            <span className="font-mono-tabular text-[#C8A96A]">
              {props.muted ? 'Muted' : `${Math.round(props.volume * 100)}%`}
            </span>
          </div>
          <input
            id="video-volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={props.muted ? 0 : props.volume}
            disabled={!hasVideo || props.isSampleReel}
            onChange={(e) => {
              const v = Number(e.target.value);
              props.onSetVolume(v);
              if (v > 0 && props.muted) props.onSetMuted(false);
            }}
            className="studio-slider"
          />
        </div>

        {/* Music Track Upload (.mp3 / .wav) */}
        <div className="space-y-3 border-b border-[#2C2C29] pb-4">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Music Track (.MP3 / .WAV)
          </div>
          <button
            type="button"
            onClick={props.onTriggerMusicUpload}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
          >
            <UploadIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span>{props.musicTrack ? 'Replace Music Track' : 'Upload Music (.mp3 / .wav)'}</span>
          </button>

          {props.musicTrack && (
            <div className="space-y-2.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular truncate text-xs text-[#EAE6DF]">
                  ♪ {props.musicTrack.name}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={props.onToggleMusicMute}
                    aria-label={props.musicTrack.muted ? 'Unmute music track' : 'Mute music track'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] text-[#EAE6DF] hover:border-[#C8A96A]"
                  >
                    {props.musicTrack.muted ? (
                      <VolumeMuteIcon className="h-3.5 w-3.5 text-[#E04F26]" />
                    ) : (
                      <VolumeIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={props.onRemoveMusic}
                    aria-label="Remove music track"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] text-[#9E9B94] hover:border-[#E04F26] hover:text-[#E04F26]"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                  <label htmlFor="music-vol">Music Volume</label>
                  <span className="font-mono-tabular text-[#C8A96A]">
                    {props.musicTrack.muted ? 'Muted' : `${Math.round(props.musicTrack.volume * 100)}%`}
                  </span>
                </div>
                <input
                  id="music-vol"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={props.musicTrack.muted ? 0 : props.musicTrack.volume}
                  onChange={(e) => props.onUpdateMusicVolume(Number(e.target.value))}
                  className="studio-slider"
                />
              </div>
            </div>
          )}
        </div>

        {/* Browser-Native TTS Voiceover */}
        <div className="space-y-3">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Voiceover (Text-to-Speech)
          </div>
          <textarea
            aria-label="Voiceover script"
            rows={3}
            value={props.ttsText}
            onChange={(e) => props.onSetTtsText(e.target.value)}
            placeholder="Type narration script for browser-native voiceover..."
            className="w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 py-2 text-xs text-[#EAE6DF] placeholder:text-[#76736C] focus:border-[#C8A96A] focus:outline-none"
          />

          {props.ttsVoices.length > 0 && (
            <div className="space-y-1">
              <label htmlFor="tts-voice-select" className="block text-[11px] text-[#D8D3CA]">
                Voice
              </label>
              <select
                id="tts-voice-select"
                value={props.ttsSelectedVoice}
                onChange={(e) => props.onSetTtsSelectedVoice(e.target.value)}
                className="w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2.5 py-2 text-xs text-[#EAE6DF] focus:border-[#C8A96A] focus:outline-none"
              >
                {props.ttsVoices.slice(0, 20).map((v, idx) => {
                  const voiceId = v.voiceURI || `${v.name}::${v.lang}::${idx}`;
                  return (
                    <option key={`${voiceId}-${idx}`} value={voiceId}>
                      {v.name} ({v.lang})
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="tts-rate">Rate</label>
                <span className="font-mono-tabular text-[#C8A96A]">{props.ttsRate.toFixed(1)}x</span>
              </div>
              <input
                id="tts-rate"
                type="range"
                min={0.6}
                max={1.8}
                step={0.1}
                value={props.ttsRate}
                onChange={(e) => props.onSetTtsRate(Number(e.target.value))}
                className="studio-slider"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="tts-pitch">Pitch</label>
                <span className="font-mono-tabular text-[#C8A96A]">{props.ttsPitch.toFixed(1)}</span>
              </div>
              <input
                id="tts-pitch"
                type="range"
                min={0.6}
                max={1.6}
                step={0.1}
                value={props.ttsPitch}
                onChange={(e) => props.onSetTtsPitch(Number(e.target.value))}
                className="studio-slider"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={props.ttsSpeaking ? props.onStopTts : props.onSpeakTts}
              className={`min-h-[40px] rounded-[2px] border text-xs font-semibold transition-colors ${
                props.ttsSpeaking
                  ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                  : 'border-[#C8A96A] bg-[#141413] text-[#EAE6DF] hover:bg-[#242421]'
              }`}
            >
              {props.ttsSpeaking ? 'Stop Voice' : 'Preview Voice'}
            </button>
            <button
              type="button"
              onClick={props.onToggleTtsAutoSpeak}
              className={`min-h-[40px] rounded-[2px] border text-xs font-medium transition-colors ${
                props.ttsAutoSpeak
                  ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#C8A96A]'
              }`}
            >
              {props.ttsAutoSpeak ? 'Auto-Sync ON' : 'Sync on Play'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'text') {
    return (
      <div className="space-y-5">
        {/* Timed Subtitle Track */}
        <div className="space-y-3 border-b border-[#2C2C29] pb-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
              Timed Subtitle Track
            </span>
            <button
              type="button"
              disabled={!hasVideo}
              onClick={props.onGenerateAutoCaptions}
              className="font-mono-tabular rounded-[2px] border border-[#C8A96A]/60 bg-[#141413] px-2 py-0.5 text-[10px] text-[#C8A96A] hover:border-[#E04F26] hover:text-[#EAE6DF] disabled:opacity-40"
            >
              Auto Captions
            </button>
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              aria-label="New subtitle cue text"
              value={newCueText}
              onChange={(e) => setNewCueText(e.target.value)}
              placeholder={`Add caption at ${formatTimecode(props.currentTime)}`}
              className="min-w-0 flex-1 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2.5 py-2 text-xs text-[#EAE6DF] placeholder:text-[#76736C] focus:border-[#C8A96A] focus:outline-none"
            />
            <button
              type="button"
              disabled={!hasVideo}
              onClick={() => {
                props.onAddSubtitleCue(newCueText.trim() || 'Caption line');
                setNewCueText('');
              }}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-[2px] bg-[#E04F26] px-3 text-xs font-semibold text-[#141413] hover:bg-[#C8431E] disabled:opacity-40"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          {props.subtitles.length > 0 && (
            <div className="max-h-40 space-y-1.5 overflow-y-auto">
              {props.subtitles.map((cue) => (
                <div
                  key={cue.id}
                  className="space-y-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[10px] text-[#C8A96A]">
                      {formatTimecode(cue.start)} → {formatTimecode(cue.end)}
                    </span>
                    <button
                      type="button"
                      onClick={() => props.onDeleteSubtitleCue(cue.id)}
                      aria-label={`Delete subtitle ${cue.text}`}
                      className="text-[#9E9B94] hover:text-[#E04F26]"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    aria-label="Edit subtitle text"
                    value={cue.text}
                    onChange={(e) => props.onUpdateSubtitleCue(cue.id, { text: e.target.value })}
                    className="w-full rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2 py-1 text-xs text-[#EAE6DF] focus:border-[#C8A96A] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Title & Slate Overlay */}
        <div className="space-y-3">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Title &amp; Slate Overlay
          </div>
          <div className="space-y-1.5">
            <label htmlFor="video-title-input" className="block text-xs text-[#D8D3CA]">
              Headline Title
            </label>
            <input
              id="video-title-input"
              type="text"
              value={props.overlayTitle}
              onChange={(e) => props.onSetOverlayTitle(e.target.value)}
              placeholder="e.g. YOUR EDITS REEL"
              className="w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 py-2 text-xs text-[#EAE6DF] placeholder:text-[#76736C] focus:border-[#C8A96A] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="video-sub-input" className="block text-xs text-[#D8D3CA]">
              Subtitle / Credits
            </label>
            <input
              id="video-sub-input"
              type="text"
              value={props.overlaySub}
              onChange={(e) => props.onSetOverlaySub(e.target.value)}
              placeholder="e.g. SHOT ON LOCATION · 2026"
              className="w-full rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 py-2 text-xs text-[#EAE6DF] placeholder:text-[#76736C] focus:border-[#C8A96A] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['top', 'center', 'bottom'] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => props.onSetTitlePosition(pos)}
                className={`min-h-[36px] rounded-[2px] border text-xs capitalize transition-colors ${
                  props.titlePosition === pos
                    ? 'border-[#E04F26] bg-[#E04F26] font-semibold text-[#141413]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#D8D3CA] hover:border-[#C8A96A]'
                }`}
              >
                {pos}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 py-2">
            <label htmlFor="video-title-color" className="text-xs text-[#D8D3CA]">
              Title Color
            </label>
            <input
              id="video-title-color"
              type="color"
              value={props.titleColor}
              onChange={(e) => props.onSetTitleColor(e.target.value)}
              className="h-7 w-9 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
            />
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'stickers') {
    const selectedOv = props.overlays.find((o) => o.id === props.selectedOverlayId) || null;

    return (
      <div className="space-y-4">
        {/* Selected Overlay Transform */}
        {selectedOv && (
          <div className="space-y-2.5 rounded-[2px] border border-[#C8A96A]/60 bg-[#141413] p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-[11px] text-[#C8A96A]">
                Selected: {selectedOv.label}
              </span>
              <button
                type="button"
                onClick={() => props.onDeleteOverlay(selectedOv.id)}
                aria-label={`Delete overlay ${selectedOv.label}`}
                className="inline-flex items-center gap-1 text-[11px] text-[#E04F26] hover:underline"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            </div>
            <p className="text-[11px] text-[#9E9B94]">Drag directly on the video canvas to reposition.</p>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="ov-scale">Scale</label>
                <span className="font-mono-tabular text-[#C8A96A]">{Math.round(selectedOv.scale * 100)}%</span>
              </div>
              <input
                id="ov-scale"
                type="range"
                min={0.4}
                max={2.4}
                step={0.05}
                value={selectedOv.scale}
                onChange={(e) => props.onUpdateOverlay(selectedOv.id, { scale: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="ov-rot">Rotate</label>
                <span className="font-mono-tabular text-[#C8A96A]">{selectedOv.rotation}°</span>
              </div>
              <input
                id="ov-rot"
                type="range"
                min={-180}
                max={180}
                step={1}
                value={selectedOv.rotation}
                onChange={(e) => props.onUpdateOverlay(selectedOv.id, { rotation: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>
          </div>
        )}

        {/* Custom Image Overlay Upload */}
        <div className="space-y-2 border-b border-[#2C2C29] pb-3">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Custom Image Overlay
          </div>
          <button
            type="button"
            disabled={!hasVideo}
            onClick={props.onTriggerOverlayImageUpload}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#EAE6DF] transition-colors hover:border-[#C8A96A] disabled:opacity-40"
          >
            <UploadIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span>Add Image / Logo Overlay</span>
          </button>
        </div>

        {/* AI Avatars */}
        <div className="space-y-2 border-b border-[#2C2C29] pb-3">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            AI Avatars &amp; Host Badges
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {AI_AVATAR_BADGES.map((av) => (
              <button
                key={av.id}
                type="button"
                disabled={!hasVideo}
                onClick={() => props.onAddAiAvatar(av)}
                className="flex min-h-[46px] items-center gap-2 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-2.5 text-left transition-colors hover:border-[#E04F26] disabled:opacity-40"
              >
                <span className="text-lg leading-none">{av.emoji}</span>
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-medium text-[#EAE6DF]">{av.label}</div>
                  <div className="font-mono-tabular text-[9px] text-[#C8A96A]">{av.role}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Colorful Emoji Stickers */}
        {VIDEO_STICKER_GROUPS.map((group) => (
          <div key={group.title} className="space-y-2">
            <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
              {group.title}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {group.items.map((st) => (
                <button
                  key={st.label}
                  type="button"
                  disabled={!hasVideo}
                  aria-label={`Add ${st.label} sticker`}
                  onClick={() => props.onAddEmojiSticker(st.emoji, st.label)}
                  className="flex min-h-[44px] items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#141413] text-xl transition-colors hover:border-[#C8A96A] hover:bg-[#242421] disabled:opacity-40"
                >
                  {st.emoji}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activeTab === 'frame') {
    return (
      <div className="space-y-5">
        {/* 1-Tap Story Mode + Ken Burns */}
        <div className="space-y-2 border-b border-[#2C2C29] pb-4">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Story Mode &amp; Motion Zoom
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!hasVideo}
              onClick={props.onApplyStoryMode}
              className={`min-h-[42px] rounded-[2px] border px-2.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                props.aspect === '9:16' && props.bgBorder.mode === 'blur'
                  ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                  : 'border-[#C8A96A] bg-[#141413] text-[#EAE6DF] hover:bg-[#242421]'
              }`}
            >
              Story 9:16
            </button>
            <button
              type="button"
              disabled={!hasVideo}
              onClick={props.onToggleKenBurns}
              className={`min-h-[42px] rounded-[2px] border px-2.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                props.kenBurnsEnabled
                  ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                  : 'border-[#2C2C29] bg-[#141413] text-[#EAE6DF] hover:border-[#C8A96A]'
              }`}
            >
              {props.kenBurnsEnabled ? 'Ken Burns ON' : 'Ken Burns Zoom'}
            </button>
          </div>
        </div>

        {/* Aspect Ratio */}
        <div className="space-y-2 border-b border-[#2C2C29] pb-4">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Crop / Output Size
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'original', label: 'Original' },
                { id: '16:9', label: '16:9 Wide' },
                { id: '9:16', label: '9:16 Story' },
                { id: '1:1', label: '1:1 Square' },
                { id: '4:5', label: '4:5 Portrait' },
              ] as Array<{ id: VideoAspectId; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={!hasVideo}
                onClick={() => props.onSetAspect(item.id)}
                className={`min-h-[38px] rounded-[2px] border px-2.5 text-xs font-medium transition-colors ${
                  props.aspect === item.id
                    ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#D8D3CA] hover:border-[#C8A96A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* BG & Border Padding */}
        <div className="space-y-2.5 border-b border-[#2C2C29] pb-4">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            BG &amp; Border Styling
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'black', label: 'Full Bleed' },
                { id: 'blur', label: 'Blur BG' },
                { id: 'color', label: 'Color Pad' },
                { id: 'border', label: 'Studio Border' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={!hasVideo}
                onClick={() =>
                  props.onUpdateBgBorder({
                    mode: m.id,
                    padding: m.id === 'black' ? 0 : Math.max(8, props.bgBorder.padding),
                  })
                }
                className={`min-h-[36px] rounded-[2px] border text-xs font-medium transition-colors ${
                  props.bgBorder.mode === m.id
                    ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#9E9B94] hover:border-[#C8A96A]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {props.bgBorder.mode !== 'black' && (
            <div className="space-y-2 pt-1">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                  <label htmlFor="bg-pad">Frame Inset</label>
                  <span className="font-mono-tabular text-[#C8A96A]">{props.bgBorder.padding}%</span>
                </div>
                <input
                  id="bg-pad"
                  type="range"
                  min={2}
                  max={22}
                  value={props.bgBorder.padding}
                  onChange={(e) => props.onUpdateBgBorder({ padding: Number(e.target.value) })}
                  className="studio-slider"
                />
              </div>

              {(props.bgBorder.mode === 'color' || props.bgBorder.mode === 'border') && (
                <div className="flex items-center justify-between rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 py-1.5">
                  <label htmlFor="bg-color-pick" className="text-xs text-[#D8D3CA]">
                    {props.bgBorder.mode === 'border' ? 'Border Color' : 'Backdrop Color'}
                  </label>
                  <input
                    id="bg-color-pick"
                    type="color"
                    value={props.bgBorder.mode === 'border' ? props.bgBorder.borderColor : props.bgBorder.color}
                    onChange={(e) =>
                      props.onUpdateBgBorder(
                        props.bgBorder.mode === 'border'
                          ? { borderColor: e.target.value }
                          : { color: e.target.value }
                      )
                    }
                    className="h-6 w-8 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Geometric Masking */}
        <div className="space-y-2 border-b border-[#2C2C29] pb-4">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Geometric Mask
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'none', label: 'None' },
                { id: 'circle', label: 'Circle' },
                { id: 'rectangle', label: 'Frame' },
                { id: 'split-h', label: 'Split H' },
                { id: 'split-v', label: 'Split V' },
                { id: 'cinema-bars', label: 'Cinema' },
              ] as Array<{ id: VideoMaskType; label: string }>
            ).map((mask) => (
              <button
                key={mask.id}
                type="button"
                disabled={!hasVideo}
                onClick={() => props.onSetMaskType(mask.id)}
                className={`min-h-[36px] rounded-[2px] border text-[11px] font-medium transition-colors ${
                  props.maskType === mask.id
                    ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                    : 'border-[#2C2C29] bg-[#141413] text-[#D8D3CA] hover:border-[#C8A96A]'
                }`}
              >
                {mask.label}
              </button>
            ))}
          </div>
        </div>

        {/* Orientation */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={!hasVideo}
            onClick={props.onRotate90}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] px-3 text-xs font-medium text-[#D8D3CA] hover:border-[#C8A96A] hover:text-[#EAE6DF]"
          >
            <RotateRightIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span>Rotate 90°</span>
          </button>
          <button
            type="button"
            disabled={!hasVideo}
            onClick={props.onToggleFlipH}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[2px] border px-3 text-xs font-medium ${
              props.flipH
                ? 'border-[#C8A96A] bg-[#242421] text-[#EAE6DF]'
                : 'border-[#2C2C29] bg-[#141413] text-[#D8D3CA] hover:border-[#C8A96A]'
            }`}
          >
            <FlipHIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span>Flip H</span>
          </button>
        </div>
      </div>
    );
  }

  // activeTab === 'draw' (Mosaic Censor Blur + Freehand Draw)
  return (
    <div className="space-y-5">
      {/* Mosaic / Censor Blur Box */}
      <div className="space-y-3 border-b border-[#2C2C29] pb-4">
        <div className="flex items-center justify-between">
          <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Mosaic / Censor Blur
          </span>
          <button
            type="button"
            disabled={!hasVideo}
            onClick={() => props.onUpdateMosaic({ enabled: !props.mosaic.enabled })}
            className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              props.mosaic.enabled
                ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                : 'border-[#2C2C29] bg-[#141413] text-[#EAE6DF] hover:border-[#C8A96A]'
            }`}
          >
            {props.mosaic.enabled ? 'Mosaic ON' : 'Enable Mosaic'}
          </button>
        </div>

        {props.mosaic.enabled && (
          <div className="space-y-2.5 rounded-[2px] border border-[#2C2C29] bg-[#141413] p-3">
            <p className="text-[11px] text-[#9E9B94]">
              Drag the dashed censor box directly on the video preview.
            </p>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="mosaic-w">Box Width</label>
                <span className="font-mono-tabular text-[#C8A96A]">{Math.round(props.mosaic.w * 100)}%</span>
              </div>
              <input
                id="mosaic-w"
                type="range"
                min={0.08}
                max={0.75}
                step={0.02}
                value={props.mosaic.w}
                onChange={(e) => props.onUpdateMosaic({ w: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="mosaic-h">Box Height</label>
                <span className="font-mono-tabular text-[#C8A96A]">{Math.round(props.mosaic.h * 100)}%</span>
              </div>
              <input
                id="mosaic-h"
                type="range"
                min={0.08}
                max={0.75}
                step={0.02}
                value={props.mosaic.h}
                onChange={(e) => props.onUpdateMosaic({ h: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#D8D3CA]">
                <label htmlFor="mosaic-block">Pixel Size</label>
                <span className="font-mono-tabular text-[#C8A96A]">{props.mosaic.blockSize}px</span>
              </div>
              <input
                id="mosaic-block"
                type="range"
                min={8}
                max={36}
                step={2}
                value={props.mosaic.blockSize}
                onChange={(e) => props.onUpdateMosaic({ blockSize: Number(e.target.value) })}
                className="studio-slider"
              />
            </div>
          </div>
        )}
      </div>

      {/* Freehand Draw on Video Canvas */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#9E9B94]">
            Freehand Canvas Draw
          </span>
          <button
            type="button"
            disabled={!hasVideo}
            onClick={props.onToggleDrawMode}
            className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              props.drawMode
                ? 'border-[#E04F26] bg-[#E04F26] text-[#141413]'
                : 'border-[#2C2C29] bg-[#141413] text-[#EAE6DF] hover:border-[#C8A96A]'
            }`}
          >
            <DrawIcon className="h-3.5 w-3.5" />
            <span>{props.drawMode ? 'Drawing ON' : 'Start Drawing'}</span>
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-[#9E9B94]">
          {props.drawMode
            ? 'Draw directly on the video canvas with mouse or touch. Strokes render live into PNG snapshots and WebM exports.'
            : 'Enable Drawing Mode to sketch annotations directly onto the video canvas.'}
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          {DRAW_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Brush color ${hex}`}
              onClick={() => props.onSetDrawColor(hex)}
              style={{ backgroundColor: hex }}
              className={`h-7 w-7 rounded-[2px] border ${
                props.drawColor === hex ? 'border-[#E04F26] ring-1 ring-[#E04F26]' : 'border-[#42413C]'
              }`}
            />
          ))}
          <input
            type="color"
            aria-label="Custom brush color"
            value={props.drawColor}
            onChange={(e) => props.onSetDrawColor(e.target.value)}
            className="h-7 w-8 cursor-pointer rounded-[2px] border border-[#2C2C29] bg-transparent"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-[#D8D3CA]">
            <label htmlFor="draw-size">Brush Size</label>
            <span className="font-mono-tabular text-[#C8A96A]">{props.drawSize}px</span>
          </div>
          <input
            id="draw-size"
            type="range"
            min={2}
            max={24}
            value={props.drawSize}
            onChange={(e) => props.onSetDrawSize(Number(e.target.value))}
            className="studio-slider"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={props.drawStrokes.length === 0}
            onClick={props.onUndoDrawStroke}
            className="min-h-[38px] rounded-[2px] border border-[#2C2C29] bg-[#141413] text-xs font-medium text-[#D8D3CA] hover:border-[#C8A96A] disabled:opacity-40"
          >
            Undo Stroke
          </button>
          <button
            type="button"
            disabled={props.drawStrokes.length === 0}
            onClick={props.onClearDrawStrokes}
            className="min-h-[38px] rounded-[2px] border border-[#2C2C29] bg-[#141413] text-xs font-medium text-[#E04F26] hover:border-[#E04F26] disabled:opacity-40"
          >
            Clear All ({props.drawStrokes.length})
          </button>
        </div>
      </div>
    </div>
  );
};
