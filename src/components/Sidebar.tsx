import React, { useState, useEffect } from "react";
import {
  Sparkles,
  Layers,
  Mic,
  ListVideo,
  DollarSign,
  Play,
  Plus,
  Trash2,
  Loader2,
  Languages,
  CheckCircle2,
  Wand2,
  Clapperboard,
  Film,
  FileText,
  TrendingUp,
  GitBranch,
  LayoutDashboard,
  Settings,
  Copy,
  ArrowLeft,
  ArrowRight,
  FolderKanban,
  Image as ImageIcon,
  Palette,
  Upload,
  Music,
  X,
} from "lucide-react";
import {
  BatchQueueItem,
  BrandKit,
  CameraMotion,
  CaptionStyle,
  ColorGrade,
  OverlayEffect,
  PipelineStage,
  Scene,
  SoundEffectType,
  StudioSection,
  StudioSettings,
  VideoFrameStyle,
  VideoProject,
  VideoTransition,
  VisualTheme,
  MusicMood,
  VoiceTone,
} from "../types/studio";
import { audioEngine } from "../services/audioEngine";
import {
  VOICE_PROFILES,
  applyVoiceProfileToProject,
  getRecommendedVoiceProfile,
} from "../services/voiceProfiles";
import { BanglaVoicePanel } from "./BanglaVoicePanel";
import {
  AILabsPanel,
  DashboardPanel,
  MediaEditorPanel,
  PipelinePanel,
  ScriptCharactersPanel,
  SeoStudioPanel,
} from "./StudioPanels";
import { SettingsPanel } from "./SettingsPanel";
import {
  BrandKitPanel,
  ProjectLibraryPanel,
  ThumbnailMakerPanel,
} from "./CreatorSuitePanels";

interface SidebarProps {
  project: VideoProject;
  activeSection: StudioSection;
  onChangeSection: (section: StudioSection) => void;
  selectedSceneIndex: number;
  onSelectScene: (idx: number) => void;
  onUpdateProject: (updater: (prev: VideoProject) => VideoProject) => void;
  onUpdateScene: (idx: number, updated: Partial<Scene>) => void;
  onAddScene: (extra?: Partial<Scene>) => void;
  onDeleteScene: (idx: number) => void;
  onDuplicateScene?: (idx: number) => void;
  onMoveScene?: (idx: number, direction: "left" | "right") => void;
  onGenerateAutonomous: (
    prompt: string,
    durationSec: number,
    presetKey?: string
  ) => Promise<void>;
  onBuildCompleteVideo: (opts: {
    script: string;
    language: "en" | "bn";
    colorGrade: ColorGrade;
    letterbox: boolean;
    autoVoice: boolean;
    autoBroll: boolean;
    voiceTonePref: "auto" | VoiceTone;
    musicMoodPref: "auto" | MusicMood;
    transitionPref: "auto" | VideoTransition;
    framingPref: "auto" | VideoFrameStyle;
    directorCommand: string;
  }) => Promise<void>;
  onParseScript: (script: string, lang: "en" | "bn") => Promise<void>;
  pipelineStages: PipelineStage[];
  isLabsRunning: boolean;
  labsError: string | null;
  isGenerating: boolean;
  batchQueue: BatchQueueItem[];
  onAddBatchItem: (topic: string) => void;
  onLoadBatchItem: (item: BatchQueueItem) => void;
  onOpenCostModal: () => void;
  onOpenExportModal: () => void;
  settings: StudioSettings;
  onSaveSettings: (next: StudioSettings) => void;
  onResetSettings: () => void;
  brandKit: BrandKit;
  onSaveBrandKit: (next: BrandKit) => void;
  onAppendOutro: () => void;
  onApplyWatermark: (text: string) => void;
  onLoadProject: (proj: VideoProject) => void;
  onNewProject: () => void;
  onLoadSample: () => void;
}

const QUICK_TABS: { id: StudioSection; label: string; icon: React.ReactNode }[] = [
  { id: "labs", label: "AI Labs", icon: <Clapperboard className="w-3.5 h-3.5" /> },
  { id: "editor", label: "Editor", icon: <Film className="w-3.5 h-3.5" /> },
  { id: "bangla", label: "বাংলা", icon: <Languages className="w-3.5 h-3.5" /> },
  { id: "scenes", label: "Scenes", icon: <Layers className="w-3.5 h-3.5" /> },
  { id: "voice", label: "Voice", icon: <Mic className="w-3.5 h-3.5" /> },
  { id: "seo", label: "SEO", icon: <TrendingUp className="w-3.5 h-3.5" /> },
];

const SECTION_META: Record<
  StudioSection,
  { label: string; icon: React.ReactNode }
> = {
  dashboard: { label: "Dashboard", icon: <LayoutDashboard className="w-3.5 h-3.5 text-indigo-400" /> },
  labs: { label: "AI Video Labs", icon: <Clapperboard className="w-3.5 h-3.5 text-fuchsia-400" /> },
  script: { label: "Script & Characters", icon: <FileText className="w-3.5 h-3.5 text-amber-400" /> },
  editor: { label: "Import Video Editor", icon: <Film className="w-3.5 h-3.5 text-cyan-400" /> },
  scenes: { label: "Scenes & Motion", icon: <Layers className="w-3.5 h-3.5 text-indigo-400" /> },
  bangla: { label: "Bangla Voice Engine", icon: <Languages className="w-3.5 h-3.5 text-emerald-400" /> },
  voice: { label: "Smart Voice & Music", icon: <Mic className="w-3.5 h-3.5 text-purple-400" /> },
  pipeline: { label: "Automation Pipeline", icon: <GitBranch className="w-3.5 h-3.5 text-indigo-400" /> },
  seo: { label: "SEO Studio", icon: <TrendingUp className="w-3.5 h-3.5 text-rose-400" /> },
  library: { label: "Project Library", icon: <FolderKanban className="w-3.5 h-3.5 text-indigo-400" /> },
  thumbnail: { label: "Thumbnail & Subtitles", icon: <ImageIcon className="w-3.5 h-3.5 text-amber-400" /> },
  brand: { label: "Brand Kit & Outro", icon: <Palette className="w-3.5 h-3.5 text-amber-400" /> },
  batch: { label: "Batch Queue", icon: <ListVideo className="w-3.5 h-3.5 text-sky-400" /> },
  cost: { label: "Free Stack ($0.00)", icon: <DollarSign className="w-3.5 h-3.5 text-emerald-400" /> },
  settings: { label: "Studio Settings", icon: <Settings className="w-3.5 h-3.5 text-indigo-400" /> },
};

export const Sidebar: React.FC<SidebarProps> = ({
  project,
  activeSection,
  onChangeSection,
  selectedSceneIndex,
  onSelectScene,
  onUpdateProject,
  onUpdateScene,
  onAddScene,
  onDeleteScene,
  onDuplicateScene,
  onMoveScene,
  onBuildCompleteVideo,
  onParseScript,
  pipelineStages,
  isLabsRunning,
  labsError,
  isGenerating,
  batchQueue,
  onAddBatchItem,
  onLoadBatchItem,
  onOpenCostModal,
  onOpenExportModal,
  settings,
  onSaveSettings,
  onResetSettings,
  brandKit,
  onSaveBrandKit,
  onAppendOutro,
  onApplyWatermark,
  onLoadProject,
  onNewProject,
  onLoadSample,
}) => {
  const [batchInput, setBatchInput] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const load = () => setVoices(audioEngine.getVoices());
    load();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, []);

  const currentScene = project.scenes[selectedSceneIndex] || project.scenes[0];
  const recommendedEn = getRecommendedVoiceProfile(
    project.category,
    project.title
  );

  const sharedProps = {
    project,
    selectedSceneIndex,
    onSelectScene,
    onUpdateProject,
    onUpdateScene,
    onAddScene,
    onDeleteScene,
    onNavigate: onChangeSection,
  };

  const activeMeta = SECTION_META[activeSection];
  const isDrawerOnly = !QUICK_TABS.some((t) => t.id === activeSection);

  return (
    <aside className="w-full lg:w-[320px] xl:w-[350px] border-r border-zinc-800 bg-[#101216] flex flex-col shrink-0 overflow-hidden">
      {/* 6 Quick Tabs */}
      <nav className="grid grid-cols-6 border-b border-zinc-800 bg-zinc-950 px-1 pt-1 shrink-0">
        {QUICK_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onChangeSection(tab.id)}
            className={`flex flex-col items-center gap-1 py-2 px-1 rounded-t-lg text-[10px] font-medium border-b-2 transition-colors cursor-pointer ${
              activeSection === tab.id
                ? "border-indigo-500 text-white bg-zinc-900/70"
                : "border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/30"
            }`}
          >
            {tab.icon}
            <span className="truncate">{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Active Drawer Section Sub-bar */}
      {isDrawerOnly && (
        <div className="h-8 px-4 border-b border-zinc-800/80 bg-zinc-900/50 flex items-center justify-between text-[11px] shrink-0">
          <span className="flex items-center gap-1.5 font-semibold text-zinc-200">
            {activeMeta.icon}
            {activeMeta.label}
          </span>
          <button
            onClick={() => onChangeSection("labs")}
            className="text-[10px] text-zinc-400 hover:text-white cursor-pointer"
          >
            ← Back to Labs
          </button>
        </div>
      )}

      {/* Scrollable Panel Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeSection === "dashboard" && (
          <DashboardPanel
            {...sharedProps}
            onOpenExportModal={onOpenExportModal}
          />
        )}

        {activeSection === "labs" && (
          <AILabsPanel
            project={project}
            pipelineStages={pipelineStages}
            isRunning={isLabsRunning}
            error={labsError}
            onBuildCompleteVideo={onBuildCompleteVideo}
            onNavigate={onChangeSection}
            onLoadSample={onLoadSample}
          />
        )}

        {activeSection === "script" && (
          <ScriptCharactersPanel
            {...sharedProps}
            onParseScript={onParseScript}
            isParsing={isLabsRunning}
          />
        )}

        {activeSection === "editor" && <MediaEditorPanel {...sharedProps} />}

        {activeSection === "bangla" && (
          <BanglaVoicePanel
            project={project}
            selectedSceneIndex={selectedSceneIndex}
            onUpdateProject={onUpdateProject}
            onUpdateScene={onUpdateScene}
          />
        )}

        {activeSection === "pipeline" && (
          <PipelinePanel
            stages={pipelineStages}
            onNavigate={onChangeSection}
            onOpenExportModal={onOpenExportModal}
          />
        )}

        {activeSection === "seo" && (
          <SeoStudioPanel
            project={project}
            onUpdateProject={onUpdateProject}
          />
        )}

        {activeSection === "settings" && (
          <SettingsPanel
            settings={settings}
            onSaveSettings={onSaveSettings}
            onResetSettings={onResetSettings}
          />
        )}

        {activeSection === "library" && (
          <ProjectLibraryPanel
            project={project}
            onLoadProject={onLoadProject}
            onNewProject={onNewProject}
            onLoadSample={onLoadSample}
          />
        )}

        {activeSection === "thumbnail" && (
          <ThumbnailMakerPanel project={project} brandKit={brandKit} />
        )}

        {activeSection === "brand" && (
          <BrandKitPanel
            brandKit={brandKit}
            onSaveBrandKit={onSaveBrandKit}
            onAppendOutro={onAppendOutro}
            onApplyWatermark={onApplyWatermark}
          />
        )}

        {activeSection === "scenes" && currentScene && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-300">
                Scene {selectedSceneIndex + 1} of {project.scenes.length}
              </span>
              <div className="flex items-center gap-1">
                {onMoveScene && (
                  <>
                    <button
                      onClick={() => onMoveScene(selectedSceneIndex, "left")}
                      disabled={selectedSceneIndex === 0}
                      className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 border border-zinc-700 text-zinc-200 cursor-pointer"
                      title="Move scene earlier"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onMoveScene(selectedSceneIndex, "right")}
                      disabled={selectedSceneIndex >= project.scenes.length - 1}
                      className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 border border-zinc-700 text-zinc-200 cursor-pointer"
                      title="Move scene later"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {onDuplicateScene && (
                  <button
                    onClick={() => onDuplicateScene(selectedSceneIndex)}
                    className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
                    title="Duplicate scene"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => onAddScene()}
                  className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
                  title="Add scene"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                {project.scenes.length > 1 && (
                  <button
                    onClick={() => onDeleteScene(selectedSceneIndex)}
                    className="p-1.5 rounded-lg bg-zinc-900 hover:bg-red-500/20 border border-zinc-700 text-zinc-300 hover:text-red-300 cursor-pointer"
                    title="Delete scene"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {project.scenes.map((sc, i) => (
                <button
                  key={sc.id}
                  onClick={() => onSelectScene(i)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border shrink-0 cursor-pointer ${
                    i === selectedSceneIndex
                      ? "bg-indigo-600 border-indigo-400 text-white"
                      : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
                  }`}
                >
                  S{sc.sceneNumber}
                </button>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Narration Script
                </label>
                <button
                  onClick={() =>
                    audioEngine.speak(
                      currentScene.narration,
                      project.voiceName,
                      project.voiceRate,
                      project.voicePitch,
                      undefined,
                      undefined,
                      project.language === "bn"
                        ? project.banglaDialect || "bn-BD"
                        : undefined
                    )
                  }
                  className="flex items-center gap-1 text-[10px] text-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  Preview
                </button>
              </div>
              <textarea
                value={currentScene.narration}
                onChange={(e) =>
                  onUpdateScene(selectedSceneIndex, {
                    narration: e.target.value,
                    audioDataUrl: undefined,
                  })
                }
                rows={3}
                className="w-full rounded-xl bg-zinc-900 border border-zinc-700/80 focus:border-indigo-500 outline-none p-2.5 text-xs text-white leading-relaxed resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  On-Screen Title
                </label>
                <input
                  type="text"
                  value={currentScene.calloutTitle || ""}
                  onChange={(e) =>
                    onUpdateScene(selectedSceneIndex, {
                      calloutTitle: e.target.value,
                    })
                  }
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Subtitle / Stat
                </label>
                <input
                  type="text"
                  value={currentScene.calloutStat || ""}
                  onChange={(e) =>
                    onUpdateScene(selectedSceneIndex, {
                      calloutStat: e.target.value,
                    })
                  }
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-zinc-400">Scene Duration</span>
                <span className="font-mono text-white">
                  {currentScene.durationSec}s
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={20}
                value={currentScene.durationSec}
                onChange={(e) =>
                  onUpdateScene(selectedSceneIndex, {
                    durationSec: parseInt(e.target.value, 10),
                  })
                }
                className="w-full accent-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Caption Style (Global)
              </label>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: "hormozi", label: "Hormozi" },
                    { id: "cinema", label: "Cinema" },
                    { id: "cyber", label: "Cyber" },
                    { id: "pill", label: "Pill" },
                  ] as { id: CaptionStyle; label: string }[]
                ).map((cs) => (
                  <button
                    key={cs.id}
                    onClick={() =>
                      onUpdateProject((p) => ({ ...p, captionStyle: cs.id }))
                    }
                    className={`py-1.5 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors ${
                      project.captionStyle === cs.id
                        ? "bg-indigo-600 border-indigo-400 text-white"
                        : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {cs.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Visual Theme
                </label>
                <select
                  value={currentScene.visualTheme}
                  onChange={(e) =>
                    onUpdateScene(selectedSceneIndex, {
                      visualTheme: e.target.value as VisualTheme,
                    })
                  }
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2 py-1.5 text-xs text-white outline-none"
                >
                  <option value="cosmos">Cosmos</option>
                  <option value="cybergrid">Cyber Grid</option>
                  <option value="abstractRays">Abstract Rays</option>
                  <option value="aurora">Aurora</option>
                  <option value="deepOcean">Deep Ocean</option>
                  <option value="vintageFilm">Vintage Film</option>
                  <option value="minimalistGeo">Minimalist Geo</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Camera Motion
                </label>
                <select
                  value={currentScene.cameraMotion}
                  onChange={(e) =>
                    onUpdateScene(selectedSceneIndex, {
                      cameraMotion: e.target.value as CameraMotion,
                    })
                  }
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2 py-1.5 text-xs text-white outline-none"
                >
                  <option value="zoomIn">Zoom In</option>
                  <option value="zoomOut">Zoom Out</option>
                  <option value="panLeft">Pan Left</option>
                  <option value="panRight">Pan Right</option>
                  <option value="slowTiltUp">Slow Tilt Up</option>
                  <option value="orbitDrift">Orbit Drift</option>
                  <option value="dramaticPull">Dramatic Pull</option>
                  <option value="shakeJump">Dynamic Shake</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Overlay Effect
                </label>
                <select
                  value={currentScene.overlayEffect}
                  onChange={(e) =>
                    onUpdateScene(selectedSceneIndex, {
                      overlayEffect: e.target.value as OverlayEffect,
                    })
                  }
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2 py-1.5 text-xs text-white outline-none"
                >
                  <option value="vignette">Vignette</option>
                  <option value="filmGrain">Film Grain</option>
                  <option value="lightLeaks">Light Leaks</option>
                  <option value="glitch">Glitch</option>
                  <option value="none">None</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Transition SFX
                </label>
                <select
                  value={currentScene.sfx}
                  onChange={(e) =>
                    onUpdateScene(selectedSceneIndex, {
                      sfx: e.target.value as SoundEffectType,
                    })
                  }
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2 py-1.5 text-xs text-white outline-none"
                >
                  <option value="whoosh">Whoosh</option>
                  <option value="impact">Impact</option>
                  <option value="glitch">Glitch</option>
                  <option value="sparkle">Sparkle</option>
                  <option value="ding">Ding</option>
                  <option value="none">None</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Transition
                </label>
                <select
                  value={currentScene.transition || "fade"}
                  onChange={(e) =>
                    onUpdateScene(selectedSceneIndex, {
                      transition: e.target.value as VideoTransition,
                    })
                  }
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-1.5 py-1.5 text-[11px] text-white outline-none"
                >
                  <option value="fade">Fade</option>
                  <option value="zoomFlash">Zoom Flash</option>
                  <option value="slideLeft">Slide L</option>
                  <option value="slideRight">Slide R</option>
                  <option value="glitchCut">Glitch</option>
                  <option value="wipeUp">Wipe Up</option>
                  <option value="blurDissolve">Blur</option>
                  <option value="none">Cut</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Frame
                </label>
                <select
                  value={currentScene.framing || project.globalFraming || "full"}
                  onChange={(e) =>
                    onUpdateScene(selectedSceneIndex, {
                      framing: e.target.value as VideoFrameStyle,
                    })
                  }
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-1.5 py-1.5 text-[11px] text-white outline-none"
                >
                  <option value="full">Full</option>
                  <option value="letterbox">Letterbox</option>
                  <option value="cinemaScope">Scope</option>
                  <option value="roundedCinema">Rounded</option>
                  <option value="polaroid">Polaroid</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Voice Tone
                </label>
                <select
                  value={currentScene.voiceTone || "documentary"}
                  onChange={(e) =>
                    onUpdateScene(selectedSceneIndex, {
                      voiceTone: e.target.value as VoiceTone,
                      audioDataUrl: undefined,
                    })
                  }
                  className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-1.5 py-1.5 text-[11px] text-white outline-none"
                >
                  <option value="documentary">Docu</option>
                  <option value="suspense">Suspense</option>
                  <option value="energetic">Energetic</option>
                  <option value="emotional">Emotional</option>
                  <option value="calm">Calm</option>
                  <option value="dramatic">Dramatic</option>
                </select>
              </div>
            </div>

            {currentScene.directorNote && (
              <div className="p-2.5 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/25 text-[11px] text-fuchsia-200 leading-relaxed">
                <span className="font-bold uppercase tracking-wider text-[10px] text-fuchsia-300 mr-1">
                  Director:
                </span>
                {currentScene.directorNote}
              </div>
            )}
          </div>
        )}

        {activeSection === "voice" && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500/15 to-purple-500/15 border border-indigo-500/30">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1">
                  <Wand2 className="w-3 h-3" />
                  Smart Recommendation
                </span>
                <span className="text-[10px] text-zinc-400">
                  {project.category}
                </span>
              </div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>{recommendedEn.icon}</span>
                <span>{recommendedEn.name}</span>
              </div>
              <p className="text-[11px] text-zinc-300/80 mt-0.5">
                {recommendedEn.tagline}
              </p>
              <button
                onClick={() =>
                  onUpdateProject((prev) =>
                    applyVoiceProfileToProject(recommendedEn, voices, prev)
                  )
                }
                className="mt-2 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold cursor-pointer"
              >
                Apply Smart Match
              </button>
            </div>

            <div className="space-y-2">
              {VOICE_PROFILES.map((profile) => {
                const isActive = project.voiceProfileId === profile.id;
                return (
                  <button
                    key={profile.id}
                    onClick={() =>
                      onUpdateProject((prev) =>
                        applyVoiceProfileToProject(profile, voices, prev)
                      )
                    }
                    className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isActive
                        ? "bg-indigo-600/20 border-indigo-500"
                        : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">
                        {profile.icon} {profile.name}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {profile.recommendedCategory}
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">
                      {profile.tagline}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Browser Speech Voice
                </label>
                <select
                  value={project.voiceName}
                  onChange={(e) =>
                    onUpdateProject((p) => ({ ...p, voiceName: e.target.value }))
                  }
                  className="w-full rounded-lg bg-zinc-950 border border-zinc-700/80 px-2 py-1.5 text-xs text-white outline-none"
                >
                  <option value="">Auto-Select Best Voice</option>
                  {voices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-zinc-400">Speech Rate</span>
                  <span className="font-mono text-zinc-200">
                    {project.voiceRate.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.4}
                  step={0.05}
                  value={project.voiceRate}
                  onChange={(e) =>
                    onUpdateProject((p) => ({
                      ...p,
                      voiceRate: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-zinc-400">Background Music Mood</span>
                </div>
                <select
                  value={project.musicMood}
                  onChange={(e) =>
                    onUpdateProject((p) => ({
                      ...p,
                      musicMood: e.target.value as MusicMood,
                    }))
                  }
                  className="w-full rounded-lg bg-zinc-950 border border-zinc-700/80 px-2 py-1.5 text-xs text-white outline-none"
                >
                  <option value="synthwave">Synthwave</option>
                  <option value="suspense">Suspense</option>
                  <option value="epic">Epic</option>
                  <option value="lofi">Lo-Fi</option>
                  <option value="upbeat">Upbeat</option>
                  <option value="ambient">Ambient</option>
                  <option value="silent">Silent</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-zinc-400">Music Volume</span>
                  <span className="font-mono text-zinc-200">
                    {Math.round(project.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.6}
                  step={0.02}
                  value={project.musicVolume}
                  onChange={(e) =>
                    onUpdateProject((p) => ({
                      ...p,
                      musicVolume: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-emerald-500"
                />
              </div>

              <label className="flex items-center justify-between text-xs cursor-pointer pt-1 border-t border-zinc-800/80">
                <div>
                  <div className="text-zinc-200 font-medium">BGM Auto-Ducking</div>
                  <div className="text-[10px] text-zinc-500">
                    Lowers music smoothly while voice speaks
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={project.bgmDucking !== false}
                  onChange={(e) =>
                    onUpdateProject((p) => ({
                      ...p,
                      bgmDucking: e.target.checked,
                    }))
                  }
                  className="accent-emerald-500"
                />
              </label>

              {/* Custom BGM Upload */}
              <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  <Music className="w-3 h-3 text-emerald-400" />
                  Custom BGM Track (MP3 / WAV)
                </div>
                {project.customBgmUrl ? (
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px]">
                    <span className="text-emerald-200 truncate">
                      {project.customBgmName || "Uploaded BGM"}
                    </span>
                    <button
                      onClick={() =>
                        onUpdateProject((p) => ({
                          ...p,
                          customBgmUrl: undefined,
                          customBgmName: undefined,
                        }))
                      }
                      className="text-zinc-400 hover:text-red-300 cursor-pointer shrink-0"
                      title="Remove custom BGM"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-dashed border-zinc-700 text-zinc-300 text-[11px] font-medium cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Upload Background Music</span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = URL.createObjectURL(file);
                        onUpdateProject((p) => ({
                          ...p,
                          customBgmUrl: url,
                          customBgmName: file.name,
                        }));
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}
              </div>

              {/* Custom Per-Scene Voiceover Upload */}
              {currentScene && (
                <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    <Mic className="w-3 h-3 text-indigo-400" />
                    Custom Voice for Scene {selectedSceneIndex + 1}
                  </div>
                  {currentScene.customAudioUrl ? (
                    <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-[11px]">
                      <span className="text-indigo-200 truncate">
                        {currentScene.customAudioName || "Uploaded Voice"}
                      </span>
                      <button
                        onClick={() =>
                          onUpdateScene(selectedSceneIndex, {
                            customAudioUrl: undefined,
                            customAudioName: undefined,
                          })
                        }
                        className="text-zinc-400 hover:text-red-300 cursor-pointer shrink-0"
                        title="Remove scene voiceover"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-dashed border-zinc-700 text-zinc-300 text-[11px] font-medium cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Upload Voiceover (MP3 / WAV)</span>
                      <input
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = URL.createObjectURL(file);
                          onUpdateScene(selectedSceneIndex, {
                            customAudioUrl: url,
                            customAudioName: file.name,
                          });
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === "batch" && (
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Add Topic to Queue
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={batchInput}
                  onChange={(e) => setBatchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && batchInput.trim()) {
                      onAddBatchItem(batchInput.trim());
                      setBatchInput("");
                    }
                  }}
                  placeholder="Enter video topic..."
                  className="flex-1 rounded-lg bg-zinc-900 border border-zinc-700/80 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                />
                <button
                  onClick={() => {
                    if (!batchInput.trim()) return;
                    onAddBatchItem(batchInput.trim());
                    setBatchInput("");
                  }}
                  className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {batchQueue.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-semibold text-white">
                      {item.topic}
                    </div>
                    <span
                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                        item.status === "ready"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-zinc-400">
                    <span>
                      {item.category} • {item.durationSec}s • {item.aspectRatio}
                    </span>
                    <button
                      onClick={() => onLoadBatchItem(item)}
                      disabled={isGenerating}
                      className="text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Load &amp; Generate
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === "cost" && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 border border-emerald-500/30 text-center">
              <div className="text-3xl font-extrabold text-emerald-400">
                $0.00
              </div>
              <div className="text-xs font-medium text-emerald-200 mt-1">
                Per rendered video using free Gemini &amp; browser rendering
              </div>
            </div>
            <div className="space-y-2">
              {[
                { label: "AI Script & Characters", value: "Gemini Helium (Free)" },
                { label: "Bangla Neural TTS", value: "Gemini Lite TTS (Free)" },
                { label: "Imported Video Editor", value: "HTML5 Canvas 2D" },
                { label: "Music & Sound FX", value: "Web Audio API" },
                { label: "Final Video Export", value: "Client MediaRecorder" },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs"
                >
                  <span className="text-zinc-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {row.label}
                  </span>
                  <span className="text-emerald-300 font-medium text-[11px]">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
            <button
              onClick={onOpenCostModal}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              Open Full Cost Comparison
            </button>
          </div>
        )}

        {/* Loading indicator if generating outside labs */}
        {isGenerating && activeSection !== "labs" && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-xs text-indigo-200">
            <Loader2 className="w-4 h-4 animate-spin" />
            Generating project...
          </div>
        )}
      </div>
    </aside>
  );
};
