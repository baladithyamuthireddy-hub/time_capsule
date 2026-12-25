import { Camera, Pause, Play, RotateCcw } from 'lucide-react';
import {
  SOLAR_BODIES_ORDER,
  SOLAR_BODY_METADATA,
  type SolarBodyId,
} from '../data/planetMetadata';

export const PLAYBACK_SPEEDS = [
  { label: 'Slow', daysPerSec: 2 },
  { label: 'Normal', daysPerSec: 12 },
  { label: 'Fast', daysPerSec: 45 },
] as const;

interface SolarSystemControlsProps {
  selectedBody: SolarBodyId;
  onSelectBody: (id: SolarBodyId) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  speedIndex: number;
  onSpeedChange: (index: number) => void;
  dayOffset: number;
  minOffset: number;
  maxOffset: number;
  onOffsetChange: (offset: number) => void;
  onResetAnimation: () => void;
  onResetCamera: () => void;
  reducedMotion: boolean;
}

export function SolarSystemControls({
  selectedBody,
  onSelectBody,
  isPlaying,
  onTogglePlay,
  speedIndex,
  onSpeedChange,
  dayOffset,
  minOffset,
  maxOffset,
  onOffsetChange,
  onResetAnimation,
  onResetCamera,
  reducedMotion,
}: SolarSystemControlsProps) {
  return (
    <div className="space-y-4 border-t border-white/10 bg-[#050914]/82 px-4 py-4 text-[#F2F4FA] sm:px-6">
      {/* Keyboard-accessible planet selector */}
      <div
        role="group"
        aria-label="Choose a planet or the Sun"
        className="flex flex-wrap items-center gap-1.5"
      >
        {SOLAR_BODIES_ORDER.map((id) => {
          const meta = SOLAR_BODY_METADATA[id];
          const active = selectedBody === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectBody(id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.96] ${
                active
                  ? 'border-[#A78BFA]/80 bg-[#A78BFA]/22 text-white'
                  : 'border-white/15 text-[#CBD5E1] hover:border-white/30 hover:text-white'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: meta.color }}
                aria-hidden="true"
              />
              {meta.name}
            </button>
          );
        })}
      </div>

      {/* Scrubber & simple playback controls */}
      <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="flex items-center gap-3">
          <label htmlFor="solar-3d-scrubber" className="sr-only">
            Move forward or back in days from your birthday
          </label>
          <span className="tabular-nums hidden text-[11px] text-[#9AA6C1] sm:inline">
            {minOffset}d
          </span>
          <input
            id="solar-3d-scrubber"
            type="range"
            min={minOffset}
            max={maxOffset}
            step={1}
            value={dayOffset}
            onChange={(e) => onOffsetChange(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#A78BFA]"
          />
          <span className="tabular-nums w-20 text-right text-xs text-[#F5D58A]">
            {dayOffset === 0 ? 'Birthday' : dayOffset > 0 ? `+${dayOffset}d` : `${dayOffset}d`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F5D58A] px-4 text-xs font-semibold text-[#080B18] transition-[opacity,transform] duration-150 ease-out hover:opacity-90 active:scale-[0.96]"
          >
            {isPlaying ? (
              <>
                <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play aria-hidden="true" className="h-3.5 w-3.5" />
                Play orbits
              </>
            )}
          </button>

          <div className="flex items-center gap-1 rounded-full border border-white/15 p-0.5">
            {PLAYBACK_SPEEDS.map((speed, idx) => (
              <button
                key={speed.label}
                type="button"
                onClick={() => onSpeedChange(idx)}
                aria-pressed={speedIndex === idx}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-[background-color,color] duration-150 ${
                  speedIndex === idx
                    ? 'bg-[#A78BFA]/25 text-white'
                    : 'text-[#9AA6C1] hover:text-white'
                }`}
              >
                {speed.label}
              </button>
            ))}
          </div>

          {speedIndex !== 1 ? (
            <button
              type="button"
              onClick={() => onSpeedChange(1)}
              className="inline-flex h-9 items-center rounded-full border border-white/15 px-3 text-[11px] text-[#CBD5E1] hover:border-white/30 hover:text-white"
            >
              Reset speed
            </button>
          ) : null}

          <button
            type="button"
            onClick={onResetAnimation}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-[#CBD5E1] hover:border-white/30 hover:text-white"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            Birthday
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-[#CBD5E1] hover:border-white/30 hover:text-white"
          >
            <Camera aria-hidden="true" className="h-3.5 w-3.5" />
            Reset View
          </button>
        </div>
      </div>

      {reducedMotion ? (
        <p className="text-[11px] text-[#9AA6C1]">
          Reduced motion is enabled — orbits stay paused until you press Play.
        </p>
      ) : null}
    </div>
  );
}
