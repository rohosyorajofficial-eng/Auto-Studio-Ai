import React from "react";
import {
  Plus,
  Trash2,
  Film,
  Mic,
  Music,
  Minus,
} from "lucide-react";
import { VideoProject } from "../types/studio";

interface TimelineProps {
  project: VideoProject;
  currentTime: number;
  onSeek: (time: number) => void;
  onSelectScene: (index: number) => void;
  onAddScene: () => void;
  onDeleteScene: (index: number) => void;
  onUpdateSceneDuration: (index: number, duration: number) => void;
}

export const Timeline: React.FC<TimelineProps> = ({
  project,
  currentTime,
  onSeek,
  onSelectScene,
  onAddScene,
  onDeleteScene,
  onUpdateSceneDuration,
}) => {
  const totalDuration = Math.max(
    1,
    project.scenes.reduce((acc, s) => acc + s.durationSec, 0)
  );

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  let cursor = 0;
  const sceneRanges = project.scenes.map((scene, idx) => {
    const start = cursor;
    cursor += scene.durationSec;
    return { scene, idx, start, end: cursor };
  });

  const activeSceneIdx =
    sceneRanges.find((r, i) =>
      i === sceneRanges.length - 1
        ? currentTime >= r.start && currentTime <= r.end
        : currentTime >= r.start && currentTime < r.end
    )?.idx ?? 0;

  const playheadPercent = Math.min(100, (currentTime / totalDuration) * 100);

  return (
    <div className="h-[205px] border-t border-zinc-800 bg-zinc-950/95 flex flex-col shrink-0 select-none">
      {/* Timeline Header Bar */}
      <div className="h-9 px-4 border-b border-zinc-800/80 flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-zinc-200 tracking-wide">
            Timeline
          </span>
          <span className="font-mono text-[11px] text-zinc-400">
            {formatTime(currentTime)} / {formatTime(totalDuration)}
          </span>
          <span className="text-[11px] text-zinc-500 hidden sm:inline">
            • {project.scenes.length} Scenes
          </span>
        </div>

        <button
          onClick={onAddScene}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 text-[11px] font-medium transition-colors cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          Add Scene
        </button>
      </div>

      {/* Tracks Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Track Labels */}
        <div className="w-28 sm:w-32 border-r border-zinc-800/80 bg-zinc-950 flex flex-col shrink-0 text-[11px] text-zinc-400">
          <div className="h-6 border-b border-zinc-800/60" />
          <div className="flex-1 px-3 flex items-center gap-1.5 border-b border-zinc-800/40">
            <Film className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="truncate">Visuals</span>
          </div>
          <div className="h-11 px-3 flex items-center gap-1.5 border-b border-zinc-800/40">
            <Mic className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            <span className="truncate">Voiceover</span>
          </div>
          <div className="h-9 px-3 flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">Music</span>
          </div>
        </div>

        {/* Scrubbable Track Canvas */}
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
          <div className="relative min-w-[600px] w-full h-full flex flex-col">
            {/* Playhead Line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-20 pointer-events-none"
              style={{ left: `${playheadPercent}%` }}
            >
              <div className="w-2.5 h-2.5 -ml-[4px] bg-rose-500 rounded-b-sm shadow" />
            </div>

            {/* Time Ruler */}
            <div
              className="h-6 border-b border-zinc-800/60 bg-zinc-900/50 relative cursor-pointer"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(
                0,
                Math.min(1, (e.clientX - rect.left) / rect.width)
              );
              onSeek(ratio * totalDuration);
            }}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((mark) => (
              <span
                key={mark}
                className="absolute top-1 text-[10px] font-mono text-zinc-500 -translate-x-1/2"
                style={{
                  left: `${mark === 0 ? 2 : mark === 1 ? 98 : mark * 100}%`,
                }}
              >
                {formatTime(mark * totalDuration)}
              </span>
            ))}
          </div>

          {/* Track 1: Visual Scenes */}
          <div className="flex-1 flex gap-1 p-1.5 border-b border-zinc-800/40 min-w-[600px]">
            {sceneRanges.map(({ scene, idx, start }) => {
              const widthPercent = (scene.durationSec / totalDuration) * 100;
              const isSelected = idx === activeSceneIdx;
              return (
                <div
                  key={scene.id}
                  style={{ width: `${widthPercent}%` }}
                  onClick={() => {
                    onSelectScene(idx);
                    onSeek(start);
                  }}
                  className={`group relative rounded-lg px-2 py-1.5 flex flex-col justify-between overflow-hidden cursor-pointer border transition-all min-w-[90px] ${
                    isSelected
                      ? "bg-indigo-600/25 border-indigo-400/80 shadow-inner"
                      : "bg-zinc-900 border-zinc-700/70 hover:border-zinc-500"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold text-white truncate">
                      S{scene.sceneNumber} • {scene.visualTheme}
                    </span>
                    {project.scenes.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteScene(idx);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-red-500/20 text-zinc-400 hover:text-red-300 transition-opacity cursor-pointer"
                        title="Delete scene"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-zinc-300/80 truncate">
                      {scene.calloutTitle || scene.cameraMotion}
                    </span>
                    <div
                      className="flex items-center gap-0.5 bg-zinc-950/70 rounded px-1 py-0.5 border border-zinc-700/60"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() =>
                          onUpdateSceneDuration(
                            idx,
                            Math.max(2, scene.durationSec - 1)
                          )
                        }
                        className="text-zinc-400 hover:text-white cursor-pointer"
                        title="Shorten scene"
                      >
                        <Minus className="w-2.5 h-2.5" />
                      </button>
                      <span className="font-mono text-[9px] text-zinc-200 px-0.5">
                        {scene.durationSec}s
                      </span>
                      <button
                        onClick={() =>
                          onUpdateSceneDuration(
                            idx,
                            Math.min(20, scene.durationSec + 1)
                          )
                        }
                        className="text-zinc-400 hover:text-white cursor-pointer"
                        title="Extend scene"
                      >
                        <Plus className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Track 2: Voiceover Waveforms */}
          <div className="h-11 flex gap-1 px-1.5 py-1.5 border-b border-zinc-800/40 min-w-[600px]">
            {sceneRanges.map(({ scene, idx, start }) => {
              const widthPercent = (scene.durationSec / totalDuration) * 100;
              const hasNeural = Boolean(scene.audioDataUrl);
              return (
                <div
                  key={`vo-${scene.id}`}
                  style={{ width: `${widthPercent}%` }}
                  onClick={() => {
                    onSelectScene(idx);
                    onSeek(start);
                  }}
                  className={`rounded-md px-2 flex items-center gap-1 overflow-hidden cursor-pointer border min-w-[90px] ${
                    hasNeural
                      ? "bg-purple-600/25 border-purple-400/50"
                      : "bg-purple-950/35 border-purple-500/30"
                  }`}
                >
                  <div className="flex items-center gap-0.5 h-4 shrink-0">
                    {[35, 75, 50, 95, 60, 80, 40].map((h, i) => (
                      <div
                        key={i}
                        className="w-0.5 rounded-full bg-purple-400/80"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-purple-200/90 truncate">
                    {scene.narration}
                  </span>
                </div>
              );
            })}
          </div>

            {/* Track 3: Music Mood Bed */}
            <div className="h-9 px-1.5 py-1.5">
              <div className="h-full w-full rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2.5 flex items-center justify-between text-[10px]">
                <span className="font-medium text-emerald-300 uppercase tracking-wider">
                  {project.musicMood} Soundtrack Bed
                </span>
                <span className="font-mono text-emerald-400/80">
                  Vol {Math.round(project.musicVolume * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
