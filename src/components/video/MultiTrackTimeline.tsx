import React from 'react';
import {
  ImageFrameIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  ResetIcon,
  ScissorsIcon,
  TrashIcon,
  VolumeIcon,
  VolumeMuteIcon,
} from '../icons/StudioIcons';
import { formatTimecode, getSegmentDuration } from '../../engine/videoEngine';
import type {
  SubtitleCue,
  VideoMusicTrack,
  VideoOverlayItem,
  VideoSegment,
  VideoTabId,
} from '../../types/video';

interface MultiTrackTimelineProps {
  currentTime: number;
  totalDuration: number;
  isPlaying: boolean;
  isSampleReel: boolean;
  muted: boolean;
  playbackRate: number;
  reversePlayback: boolean;
  aspect: string;
  segments: VideoSegment[];
  selectedSegmentId: string | null;
  waveformPeaks: number[];
  coverDataUrl: string | null;
  musicTrack: VideoMusicTrack | null;
  subtitles: SubtitleCue[];
  overlays: VideoOverlayItem[];
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onSeek: (time: number) => void;
  onSplitAtPlayhead: () => void;
  onInsertFreeze: (seconds: number) => void;
  onCaptureCover: () => void;
  onSelectSegment: (id: string) => void;
  onDeleteSegment: (id: string) => void;
  onToggleMusicMute: () => void;
  onTriggerMusicUpload: () => void;
  onJumpToTab: (tab: VideoTabId) => void;
  onResetEdits: () => void;
}

export const MultiTrackTimeline: React.FC<MultiTrackTimelineProps> = ({
  currentTime,
  totalDuration,
  isPlaying,
  isSampleReel,
  muted,
  playbackRate,
  reversePlayback,
  aspect,
  segments,
  selectedSegmentId,
  waveformPeaks,
  coverDataUrl,
  musicTrack,
  subtitles,
  overlays,
  onTogglePlay,
  onToggleMute,
  onSeek,
  onSplitAtPlayhead,
  onInsertFreeze,
  onCaptureCover,
  onSelectSegment,
  onDeleteSegment,
  onToggleMusicMute,
  onTriggerMusicUpload,
  onJumpToTab,
  onResetEdits,
}) => {
  const safeTotal = Math.max(0.1, totalDuration);
  const playheadPct = Math.max(0, Math.min(100, (currentTime / safeTotal) * 100));

  return (
    <div
      data-testid="multitrack-timeline"
      className="shrink-0 border-t border-[#2C2C29] bg-[#141413] px-3 py-2.5 sm:px-4"
    >
      {/* Transport Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] bg-[#E04F26] text-[#141413] transition-colors hover:bg-[#C8431E]"
          >
            {isPlaying ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
          </button>

          {!isSampleReel && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] text-[#EAE6DF] transition-colors hover:border-[#C8A96A]"
            >
              {muted ? <VolumeMuteIcon className="h-4 w-4" /> : <VolumeIcon className="h-4 w-4" />}
            </button>
          )}

          <span className="font-mono-tabular text-xs text-[#EAE6DF]">
            {formatTimecode(currentTime)}{' '}
            <span className="text-[#76736C]">/ {formatTimecode(totalDuration)}</span>
          </span>

          {reversePlayback && (
            <span className="font-mono-tabular rounded-[2px] border border-[#E04F26] bg-[#E04F26]/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#E04F26]">
              REV
            </span>
          )}
        </div>

        {/* Quick Multi-Track Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onSplitAtPlayhead}
            title="Split clip at current playhead"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-[11px] font-medium text-[#EAE6DF] transition-colors hover:border-[#E04F26]"
          >
            <ScissorsIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span>Split</span>
          </button>

          <button
            type="button"
            onClick={() => onInsertFreeze(2)}
            title="Insert a 2-second freeze frame at playhead"
            className="hidden min-h-[34px] items-center gap-1 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-[11px] font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF] sm:inline-flex"
          >
            <span>Freeze 2s</span>
          </button>

          <button
            type="button"
            onClick={onCaptureCover}
            title="Set current frame as video cover thumbnail"
            className="hidden min-h-[34px] items-center gap-1 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-[11px] font-medium text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF] md:inline-flex"
          >
            <ImageFrameIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span>Set Cover</span>
          </button>

          <span className="font-mono-tabular hidden text-[11px] text-[#C8A96A] xl:inline">
            {playbackRate}x · {aspect.toUpperCase()}
          </span>

          <button
            type="button"
            onClick={onResetEdits}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2.5 text-[11px] text-[#D8D3CA] transition-colors hover:border-[#C8A96A] hover:text-[#EAE6DF]"
          >
            <ResetIcon className="h-3.5 w-3.5 text-[#C8A96A]" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Master Scrubber */}
      <div className="mt-2 flex items-center gap-2">
        <input
          type="range"
          aria-label="Video timeline scrubber"
          min={0}
          max={safeTotal}
          step={0.05}
          value={Math.min(safeTotal, currentTime)}
          onChange={(e) => onSeek(Number(e.target.value))}
          className="studio-slider flex-1"
        />
      </div>

      {/* Stacked Multi-Track Lanes */}
      <div className="mt-2 space-y-1">
        {/* Track 1: Main Video + Cover Picker */}
        <div className="flex items-stretch gap-1.5">
          <button
            type="button"
            onClick={onCaptureCover}
            title="Click to capture current frame as Cover"
            className="group flex w-[84px] shrink-0 items-center gap-1.5 rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-1.5 py-1 text-left transition-colors hover:border-[#C8A96A] sm:w-[104px]"
          >
            {coverDataUrl ? (
              <img
                src={coverDataUrl}
                alt="Selected cover frame"
                className="h-6 w-8 shrink-0 rounded-[1px] border border-[#C8A96A] object-cover"
              />
            ) : (
              <span className="flex h-6 w-8 shrink-0 items-center justify-center rounded-[1px] border border-[#2C2C29] bg-[#141413] text-[9px] font-mono-tabular text-[#C8A96A]">
                CVR
              </span>
            )}
            <span className="font-mono-tabular truncate text-[9px] uppercase tracking-wider text-[#D8D3CA] group-hover:text-[#EAE6DF]">
              Video
            </span>
          </button>

          <div className="relative flex h-8 flex-1 overflow-hidden rounded-[2px] border border-[#2C2C29] bg-[#10100F]">
            {segments.map((seg) => {
              const segDur = getSegmentDuration(seg);
              const widthPct = Math.max(4, (segDur / safeTotal) * 100);
              const isSelected = selectedSegmentId === seg.id;
              const isFreeze = Boolean(seg.freezeDuration);
              return (
                <div
                  key={seg.id}
                  style={{ width: `${widthPct}%` }}
                  className={`relative flex h-full items-center justify-between border-r border-[#141413] px-1.5 text-[10px] transition-colors ${
                    isFreeze
                      ? 'bg-[#C8A96A]/25 text-[#EAE6DF]'
                      : isSelected
                        ? 'bg-[#E04F26]/25 text-[#EAE6DF]'
                        : 'bg-[#232320] text-[#D8D3CA]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSegment(seg.id)}
                    className="font-mono-tabular flex-1 truncate text-left text-[10px]"
                  >
                    {seg.label}
                  </button>
                  {segments.length > 1 && widthPct >= 18 && (
                    <button
                      type="button"
                      onClick={() => onDeleteSegment(seg.id)}
                      aria-label={`Delete ${seg.label}`}
                      className="ml-1 shrink-0 text-[#9E9B94] hover:text-[#E04F26]"
                    >
                      <TrashIcon className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
            {/* Synced Playhead */}
            <div
              aria-hidden="true"
              style={{ left: `${playheadPct}%` }}
              className="pointer-events-none absolute bottom-0 top-0 z-10 w-[2px] -translate-x-1/2 bg-[#E04F26]"
            />
          </div>
        </div>

        {/* Track 2: Visual Audio Waveform */}
        <div className="flex items-stretch gap-1.5">
          <div className="flex w-[84px] shrink-0 items-center justify-between rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2 sm:w-[104px]">
            <span className="font-mono-tabular truncate text-[9px] uppercase tracking-wider text-[#9E9B94]">
              Wave
            </span>
            <VolumeIcon className="h-3 w-3 text-[#C8A96A]" />
          </div>
          <div
            data-testid="audio-waveform-bar"
            className="relative flex h-6 flex-1 items-center gap-[1.5px] overflow-hidden rounded-[2px] border border-[#2C2C29] bg-[#10100F] px-1"
          >
            {waveformPeaks.map((peak, idx) => {
              const barPct = (idx / Math.max(1, waveformPeaks.length - 1)) * 100;
              const played = barPct <= playheadPct;
              return (
                <span
                  key={idx}
                  style={{ height: `${Math.max(14, Math.round(peak * 92))}%` }}
                  className={`flex-1 rounded-[1px] transition-colors ${
                    played ? 'bg-[#C8A96A]' : 'bg-[#353430]'
                  }`}
                />
              );
            })}
            <div
              aria-hidden="true"
              style={{ left: `${playheadPct}%` }}
              className="pointer-events-none absolute bottom-0 top-0 z-10 w-[2px] -translate-x-1/2 bg-[#E04F26]"
            />
          </div>
        </div>

        {/* Track 3: Music Track */}
        <div className="hidden items-stretch gap-1.5 sm:flex">
          <button
            type="button"
            onClick={musicTrack ? onToggleMusicMute : onTriggerMusicUpload}
            className="flex w-[84px] shrink-0 items-center justify-between rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2 text-left transition-colors hover:border-[#C8A96A] sm:w-[104px]"
          >
            <span className="font-mono-tabular truncate text-[9px] uppercase tracking-wider text-[#D8D3CA]">
              Music
            </span>
            {musicTrack ? (
              musicTrack.muted ? (
                <VolumeMuteIcon className="h-3 w-3 text-[#E04F26]" />
              ) : (
                <VolumeIcon className="h-3 w-3 text-[#C8A96A]" />
              )
            ) : (
              <PlusIcon className="h-3 w-3 text-[#C8A96A]" />
            )}
          </button>

          <div className="relative flex h-6 flex-1 items-center overflow-hidden rounded-[2px] border border-[#2C2C29] bg-[#10100F] px-2">
            {musicTrack ? (
              <div className="flex w-full items-center justify-between gap-2 rounded-[1px] bg-[#24342D] px-2 py-0.5 text-[10px] text-[#EAE6DF]">
                <span className="font-mono-tabular truncate">
                  ♪ {musicTrack.name} ({musicTrack.muted ? 'Muted' : `${Math.round(musicTrack.volume * 100)}%`})
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToTab('audio')}
                  className="font-mono-tabular shrink-0 text-[9px] uppercase text-[#C8A96A] hover:underline"
                >
                  Mix
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onTriggerMusicUpload}
                className="font-mono-tabular text-[10px] text-[#76736C] hover:text-[#C8A96A]"
              >
                + Add MP3 / WAV Music Track
              </button>
            )}
            <div
              aria-hidden="true"
              style={{ left: `${playheadPct}%` }}
              className="pointer-events-none absolute bottom-0 top-0 z-10 w-[2px] -translate-x-1/2 bg-[#E04F26]"
            />
          </div>
        </div>

        {/* Track 4 & 5: Subtitles & Overlays (compact combined row on smaller desktops, cleanly stacked on md+) */}
        <div className="hidden grid-cols-2 gap-1.5 md:grid">
          {/* Subtitles Track */}
          <div className="flex items-stretch gap-1.5">
            <button
              type="button"
              onClick={() => onJumpToTab('text')}
              className="flex w-[104px] shrink-0 items-center justify-between rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2 text-left transition-colors hover:border-[#C8A96A]"
            >
              <span className="font-mono-tabular truncate text-[9px] uppercase tracking-wider text-[#D8D3CA]">
                Subtitles
              </span>
              <span className="font-mono-tabular text-[9px] text-[#C8A96A]">{subtitles.length}</span>
            </button>
            <div className="relative flex h-6 flex-1 items-center overflow-hidden rounded-[2px] border border-[#2C2C29] bg-[#10100F] px-1">
              {subtitles.length === 0 ? (
                <button
                  type="button"
                  onClick={() => onJumpToTab('text')}
                  className="font-mono-tabular px-1 text-[10px] text-[#76736C] hover:text-[#C8A96A]"
                >
                  + Add Timed Subtitle Cue
                </button>
              ) : (
                subtitles.map((cue) => {
                  const left = Math.max(0, Math.min(100, (cue.start / safeTotal) * 100));
                  const width = Math.max(8, Math.min(100 - left, ((cue.end - cue.start) / safeTotal) * 100));
                  return (
                    <button
                      key={cue.id}
                      type="button"
                      onClick={() => {
                        onSeek(cue.start);
                        onJumpToTab('text');
                      }}
                      style={{ left: `${left}%`, width: `${width}%` }}
                      className="font-mono-tabular absolute top-0.5 bottom-0.5 truncate rounded-[1px] border border-[#C8A96A]/60 bg-[#2C2920] px-1 text-left text-[9px] text-[#EAE6DF]"
                    >
                      {cue.text}
                    </button>
                  );
                })
              )}
              <div
                aria-hidden="true"
                style={{ left: `${playheadPct}%` }}
                className="pointer-events-none absolute bottom-0 top-0 z-10 w-[2px] -translate-x-1/2 bg-[#E04F26]"
              />
            </div>
          </div>

          {/* Stickers / Overlays Track */}
          <div className="flex items-stretch gap-1.5">
            <button
              type="button"
              onClick={() => onJumpToTab('stickers')}
              className="flex w-[104px] shrink-0 items-center justify-between rounded-[2px] border border-[#2C2C29] bg-[#1C1C1A] px-2 text-left transition-colors hover:border-[#C8A96A]"
            >
              <span className="font-mono-tabular truncate text-[9px] uppercase tracking-wider text-[#D8D3CA]">
                Overlays
              </span>
              <span className="font-mono-tabular text-[9px] text-[#C8A96A]">{overlays.length}</span>
            </button>
            <div className="relative flex h-6 flex-1 items-center gap-1 overflow-x-auto rounded-[2px] border border-[#2C2C29] bg-[#10100F] px-1">
              {overlays.length === 0 ? (
                <button
                  type="button"
                  onClick={() => onJumpToTab('stickers')}
                  className="font-mono-tabular px-1 text-[10px] text-[#76736C] hover:text-[#C8A96A]"
                >
                  + Add Sticker, Avatar or Overlay
                </button>
              ) : (
                overlays.map((ov) => (
                  <button
                    key={ov.id}
                    type="button"
                    onClick={() => {
                      onSeek(ov.start);
                      onJumpToTab('stickers');
                    }}
                    className="font-mono-tabular shrink-0 truncate rounded-[1px] border border-[#E04F26]/60 bg-[#2E1E19] px-1.5 py-0.5 text-left text-[9px] text-[#EAE6DF] hover:border-[#C8A96A]"
                  >
                    {ov.kind === 'image' ? `IMG: ${ov.label}` : `${ov.content} ${ov.label}`}
                  </button>
                ))
              )}
              <div
                aria-hidden="true"
                style={{ left: `${playheadPct}%` }}
                className="pointer-events-none absolute bottom-0 top-0 z-10 w-[2px] -translate-x-1/2 bg-[#E04F26]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
