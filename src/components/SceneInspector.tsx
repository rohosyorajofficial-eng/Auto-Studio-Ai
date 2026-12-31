import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Clapperboard,
  Mic,
  WandSparkles,
} from "lucide-react";
import {
  CameraMotion,
  OverlayEffect,
  Scene,
  VideoFrameStyle,
  VideoTransition,
  VisualTheme,
  VoiceTone,
} from "../types/studio";

interface SceneInspectorProps {
  scene?: Scene;
  selectedSceneIndex: number;
  sceneCount: number;
  onSelectScene: (index: number) => void;
  onUpdateScene: (index: number, patch: Partial<Scene>) => void;
}

const THEMES: { value: VisualTheme; label: string }[] = [
  { value: "cosmos", label: "Cosmos" },
  { value: "cybergrid", label: "Cyber grid" },
  { value: "abstractRays", label: "Abstract rays" },
  { value: "vintageFilm", label: "Vintage film" },
  { value: "aurora", label: "Aurora" },
  { value: "deepOcean", label: "Deep ocean" },
  { value: "minimalistGeo", label: "Minimal geometry" },
  { value: "stockPhoto", label: "Stock photo" },
];

const MOTIONS: { value: CameraMotion; label: string }[] = [
  { value: "zoomIn", label: "Zoom in" },
  { value: "zoomOut", label: "Zoom out" },
  { value: "panLeft", label: "Pan left" },
  { value: "panRight", label: "Pan right" },
  { value: "dramaticPull", label: "Dramatic pull" },
  { value: "shakeJump", label: "Shake jump" },
  { value: "slowTiltUp", label: "Slow tilt up" },
  { value: "orbitDrift", label: "Orbit drift" },
];

const TRANSITIONS: { value: VideoTransition; label: string }[] = [
  { value: "fade", label: "Fade" },
  { value: "none", label: "Cut" },
  { value: "zoomFlash", label: "Zoom flash" },
  { value: "slideLeft", label: "Slide left" },
  { value: "slideRight", label: "Slide right" },
  { value: "glitchCut", label: "Glitch cut" },
  { value: "wipeUp", label: "Wipe up" },
  { value: "blurDissolve", label: "Blur dissolve" },
];

const TONES: { value: VoiceTone; label: string }[] = [
  { value: "documentary", label: "Documentary" },
  { value: "suspense", label: "Suspense" },
  { value: "energetic", label: "Energetic" },
  { value: "emotional", label: "Emotional" },
  { value: "calm", label: "Calm" },
  { value: "dramatic", label: "Dramatic" },
];

const FRAMINGS: { value: VideoFrameStyle; label: string }[] = [
  { value: "full", label: "Full frame" },
  { value: "letterbox", label: "Letterbox" },
  { value: "cinemaScope", label: "Cinema scope" },
  { value: "roundedCinema", label: "Rounded cinema" },
  { value: "polaroid", label: "Polaroid" },
];

const OVERLAYS: { value: OverlayEffect; label: string }[] = [
  { value: "none", label: "None" },
  { value: "filmGrain", label: "Film grain" },
  { value: "vignette", label: "Vignette" },
  { value: "glitch", label: "Glitch" },
  { value: "lightLeaks", label: "Light leaks" },
];

export const SceneInspector: React.FC<SceneInspectorProps> = ({
  scene,
  selectedSceneIndex,
  sceneCount,
  onSelectScene,
  onUpdateScene,
}) => {
  if (!scene) {
    return (
      <aside className="hidden lg:flex w-[286px] shrink-0 border-l border-zinc-800 bg-[#101216] items-center justify-center p-6 text-center text-xs text-zinc-500">
        Add a scene to edit its properties.
      </aside>
    );
  }

  const patch = (value: Partial<Scene>) => onUpdateScene(selectedSceneIndex, value);

  const selectClass =
    "w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500";
  const inputClass =
    "w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-cyan-500";
  const labelClass = "mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-zinc-500";

  return (
    <aside className="hidden lg:flex w-[286px] shrink-0 flex-col border-l border-zinc-800 bg-[#101216] text-zinc-100">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <Clapperboard className="h-4 w-4 text-cyan-400" />
          <div>
            <h2 className="text-xs font-semibold text-white">Scene inspector</h2>
            <p className="text-[10px] text-zinc-500">Visual and story properties</p>
          </div>
        </div>
        <span className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 font-mono text-[10px] text-zinc-400">
          {String(selectedSceneIndex + 1).padStart(2, "0")} / {String(sceneCount).padStart(2, "0")}
        </span>
      </div>

      <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-2.5">
        <button
          type="button"
          onClick={() => onSelectScene(Math.max(0, selectedSceneIndex - 1))}
          disabled={selectedSceneIndex === 0}
          aria-label="Previous scene"
          className="rounded-md border border-zinc-700 p-1.5 text-zinc-400 transition hover:border-zinc-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <input
          aria-label="Scene title"
          value={scene.calloutTitle || `Scene ${selectedSceneIndex + 1}`}
          onChange={(event) => patch({ calloutTitle: event.target.value })}
          className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 py-1.5 text-xs font-semibold text-zinc-100 outline-none focus:border-zinc-700 focus:bg-zinc-900"
        />
        <button
          type="button"
          onClick={() => onSelectScene(Math.min(sceneCount - 1, selectedSceneIndex + 1))}
          disabled={selectedSceneIndex >= sceneCount - 1}
          aria-label="Next scene"
          className="rounded-md border border-zinc-700 p-1.5 text-zinc-400 transition hover:border-zinc-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <section>
          <label className={labelClass}>Narration and caption</label>
          <textarea
            aria-label="Scene narration"
            value={scene.narration}
            onChange={(event) => patch({ narration: event.target.value })}
            rows={5}
            className={`${inputClass} resize-y leading-relaxed`}
          />
          <div className="mt-2 flex items-center justify-between text-[10px] text-zinc-500">
            <span>Caption is generated from narration</span>
            <span>{scene.narration.length} chars</span>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-2.5">
          <div>
            <label className={labelClass}>Duration</label>
            <div className="flex items-center gap-1">
              <input
                aria-label="Scene duration in seconds"
                type="number"
                min={1}
                max={60}
                value={scene.durationSec}
                onChange={(event) => {
                  const duration = Number(event.target.value);
                  if (Number.isFinite(duration)) patch({ durationSec: Math.max(1, Math.min(60, duration)) });
                }}
                className={inputClass}
              />
              <span className="text-[10px] text-zinc-500">sec</span>
            </div>
          </div>
          <div>
            <label className={labelClass}>Voice tone</label>
            <select
              aria-label="Scene voice tone"
              value={scene.voiceTone || "documentary"}
              onChange={(event) => patch({ voiceTone: event.target.value as VoiceTone })}
              className={selectClass}
            >
              {TONES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
            <WandSparkles className="h-3.5 w-3.5 text-cyan-400" />
            Visual treatment
          </div>
          <div>
            <label className={labelClass}>Background style</label>
            <select
              aria-label="Scene visual theme"
              value={scene.visualTheme}
              onChange={(event) => patch({ visualTheme: event.target.value as VisualTheme })}
              className={selectClass}
            >
              {THEMES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelClass}>Camera motion</label>
              <select
                aria-label="Scene camera motion"
                value={scene.cameraMotion}
                onChange={(event) => patch({ cameraMotion: event.target.value as CameraMotion })}
                className={selectClass}
              >
                {MOTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Transition</label>
              <select
                aria-label="Scene transition"
                value={scene.transition || "fade"}
                onChange={(event) => patch({ transition: event.target.value as VideoTransition })}
                className={selectClass}
              >
                {TRANSITIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelClass}>Overlay</label>
              <select
                aria-label="Scene overlay"
                value={scene.overlayEffect}
                onChange={(event) => patch({ overlayEffect: event.target.value as OverlayEffect })}
                className={selectClass}
              >
                {OVERLAYS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Frame</label>
              <select
                aria-label="Scene frame style"
                value={scene.framing || "full"}
                onChange={(event) => patch({ framing: event.target.value as VideoFrameStyle })}
                className={selectClass}
              >
                {FRAMINGS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3">
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
            <Mic className="h-3.5 w-3.5 text-purple-400" />
            Voice track
          </div>
          <p className="text-[11px] text-zinc-300">
            {scene.customAudioUrl || scene.audioDataUrl
              ? "Audio is attached to this scene."
              : "No recorded audio attached. Narration remains visible as captions."}
          </p>
        </section>

        <div>
          <label className={labelClass}>Callout detail</label>
          <input
            aria-label="Scene callout detail"
            value={scene.calloutStat || ""}
            onChange={(event) => patch({ calloutStat: event.target.value })}
            placeholder="Short supporting line"
            className={inputClass}
          />
        </div>
      </div>
    </aside>
  );
};
