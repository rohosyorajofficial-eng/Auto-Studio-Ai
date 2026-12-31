import React, { useState, useRef } from "react";
import {
  Clapperboard,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Upload,
  Film,
  Image as ImageIcon,
  Plus,
  Trash2,
  Wand2,
  Copy,
  Check,
  TrendingUp,
  Download,
  Users,
  GitBranch,
  Play,
  RefreshCw,
  FileText,
  Mic,
  Languages,
  Search,
} from "lucide-react";
import {
  CameraMotion,
  CharacterProfile,
  ColorGrade,
  MusicMood,
  OverlayEffect,
  PipelineStage,
  Scene,
  SoundEffectType,
  StudioSection,
  VideoFrameStyle,
  VideoProject,
  VideoTransition,
  VisualTheme,
  VoiceTone,
} from "../types/studio";
import {
  CURATED_STOCK_LIBRARY,
  pickStockPhotoForTheme,
  preloadImage,
  preloadVideo,
} from "../services/visualEngine";
import { VideoExporter } from "../services/videoExporter";

interface SharedPanelProps {
  project: VideoProject;
  selectedSceneIndex: number;
  onSelectScene: (idx: number) => void;
  onUpdateProject: (updater: (prev: VideoProject) => VideoProject) => void;
  onUpdateScene: (idx: number, updated: Partial<Scene>) => void;
  onAddScene: (extra?: Partial<Scene>) => void;
  onDeleteScene: (idx: number) => void;
  onNavigate: (section: StudioSection) => void;
}

const SAMPLE_LABS_SCRIPTS = [
  {
    label: "বাংলা গল্প (Space)",
    lang: "bn" as const,
    text: "মহাকাশের গভীর অন্ধকারে একজন নভোচারী রাফিন হঠাৎ দেখল তার ঘড়ির সময় উল্টো দিকে ঘুরছে। সামনে ছিল এক বিশাল সোনালি ব্ল্যাক হোল, যার ভেতর থেকে অদ্ভুত রেডিও সিগন্যাল আসছিল। রাফিন সাহস করে কন্ট্রোল প্যানেলের লাল বাটন চাপল—আর মুহূর্তেই সে পৌঁছে গেল এক অজানা সমান্তরাল পৃথিবীতে! আপনি হলে কি এই যাত্রায় যেতেন?",
  },
  {
    label: "English Story (Sci-Fi)",
    lang: "en" as const,
    text: "In 2049, a lone ocean engineer named Maya detected a glowing heartbeat coming from the Mariana Trench. Every submarine sent down returned with blank video feeds—except one carrying an ancient golden sphere. When Maya opened it, the entire global internet flashed bright cyan for three seconds. Follow to see what happens next.",
  },
];

const COLOR_GRADES: { id: ColorGrade; label: string }[] = [
  { id: "cinematic", label: "Cinematic" },
  { id: "noir", label: "Noir B&W" },
  { id: "warm", label: "Warm Film" },
  { id: "cyber", label: "Cyber Neon" },
  { id: "moody", label: "Moody Dark" },
  { id: "none", label: "Original" },
];

/* -------------------------------------------------------------------------- */
/* 1. DASHBOARD VIEW                                                          */
/* -------------------------------------------------------------------------- */
export const DashboardPanel: React.FC<
  SharedPanelProps & { onOpenExportModal: () => void }
> = ({ project, onNavigate, onOpenExportModal }) => {
  const totalSec = project.scenes.reduce((s, sc) => s + sc.durationSec, 0);
  const voicedCount = project.scenes.filter((sc) => sc.audioDataUrl).length;
  const importedCount = project.scenes.filter(
    (sc) => sc.videoUrl || sc.mediaType === "video" || sc.mediaType === "image"
  ).length;
  const charCount = project.characters?.length || 0;

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-600/20 via-purple-600/15 to-fuchsia-600/15 border border-indigo-500/30">
        <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
          Studio Dashboard
        </div>
        <h3 className="text-sm font-bold text-white mt-0.5 truncate">
          {project.title}
        </h3>
        <p className="text-[11px] text-zinc-300/80 mt-1">
          {project.language === "bn" ? "বাংলা প্রজেক্ট" : "English Project"} •{" "}
          {project.aspectRatio} • {project.captionStyle} captions
        </p>
      </div>

      {/* Live Project Stats */}
      <div className="grid grid-cols-2 gap-2.5">
        {[
          { label: "Total Duration", value: `${totalSec}s`, color: "text-indigo-300" },
          { label: "Scenes Ready", value: `${project.scenes.length}`, color: "text-white" },
          { label: "Characters", value: `${charCount}`, color: "text-fuchsia-300" },
          { label: "Voiced / Media", value: `${voicedCount} / ${importedCount}`, color: "text-emerald-300" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-3 rounded-xl bg-zinc-900 border border-zinc-800"
          >
            <div className={`text-lg font-bold ${stat.color}`}>{stat.value}</div>
            <div className="text-[10px] text-zinc-400">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Quick Launch Actions */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
          Quick Launch
        </div>
        {[
          {
            label: "AI Video Labs (Script → Video)",
            desc: "Paste script & auto-build scenes, voice & captions",
            icon: <Clapperboard className="w-4 h-4 text-fuchsia-400" />,
            action: () => onNavigate("labs"),
          },
          {
            label: "Import Video Editor with AI",
            desc: "Upload MP4/MOV clips, images & apply AI grading",
            icon: <Film className="w-4 h-4 text-cyan-400" />,
            action: () => onNavigate("editor"),
          },
          {
            label: "Bangla Neural Voice Engine",
            desc: "বাংলাদেশ / পশ্চিমবঙ্গ natural AI narration",
            icon: <Languages className="w-4 h-4 text-emerald-400" />,
            action: () => onNavigate("bangla"),
          },
          {
            label: "Script Writer & Characters",
            desc: "Generate viral scripts & manage recurring cast",
            icon: <FileText className="w-4 h-4 text-amber-400" />,
            action: () => onNavigate("script"),
          },
          {
            label: "Automation Pipeline",
            desc: "Track & re-run every production stage live",
            icon: <GitBranch className="w-4 h-4 text-indigo-400" />,
            action: () => onNavigate("pipeline"),
          },
          {
            label: "SEO & Viral Hashtags",
            desc: "Generate high-CTR titles, hook score & cover",
            icon: <TrendingUp className="w-4 h-4 text-rose-400" />,
            action: () => onNavigate("seo"),
          },
        ].map((item) => (
          <button
            key={item.label}
            onClick={item.action}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800 text-left transition-colors cursor-pointer"
          >
            <div className="h-9 w-9 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
              {item.icon}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {item.label}
              </div>
              <div className="text-[10px] text-zinc-400 truncate">
                {item.desc}
              </div>
            </div>
          </button>
        ))}
      </div>

      <button
        onClick={onOpenExportModal}
        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
      >
        <Download className="w-4 h-4" />
        Export Final Video
      </button>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. AI VIDEO LABS (CAPCUT AI LABS STYLE SCRIPT → COMPLETE VIDEO)            */
/* -------------------------------------------------------------------------- */
export const AILabsPanel: React.FC<{
  project: VideoProject;
  pipelineStages: PipelineStage[];
  isRunning: boolean;
  error: string | null;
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
  onNavigate: (section: StudioSection) => void;
  onLoadSample?: () => void;
}> = ({
  project,
  pipelineStages,
  isRunning,
  error,
  onBuildCompleteVideo,
  onNavigate,
  onLoadSample,
}) => {
  const [script, setScript] = useState(
    project.rawScript || SAMPLE_LABS_SCRIPTS[0].text
  );
  const [lang, setLang] = useState<"en" | "bn">(project.language || "bn");
  const [colorGrade, setColorGrade] = useState<ColorGrade>(
    project.globalColorGrade || "cinematic"
  );
  const [letterbox, setLetterbox] = useState(Boolean(project.letterbox));
  const [autoVoice, setAutoVoice] = useState(true);
  const [autoBroll, setAutoBroll] = useState(true);
  const [voiceTonePref, setVoiceTonePref] = useState<"auto" | VoiceTone>("auto");
  const [musicMoodPref, setMusicMoodPref] = useState<"auto" | MusicMood>("auto");
  const [transitionPref, setTransitionPref] = useState<"auto" | VideoTransition>("auto");
  const [framingPref, setFramingPref] = useState<"auto" | VideoFrameStyle>("auto");
  const [directorCommand, setDirectorCommand] = useState(project.directorCommand || "");

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-gradient-to-br from-fuchsia-600/20 via-purple-600/15 to-indigo-600/15 border border-fuchsia-500/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clapperboard className="w-4 h-4 text-fuchsia-400" />
            <h3 className="text-sm font-bold text-white">AI Video Labs</h3>
          </div>
          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-500/30">
            Free API
          </span>
        </div>
        <p className="text-[11px] text-zinc-300/90 mt-1 leading-relaxed">
          শুধু আপনার <strong>Script</strong> দিন—AI নিজেই দৃশ্য ভাগ, চরিত্র তৈরি,
          চলমান সিনেমেটিক ব্যাকগ্রাউন্ড/B-Roll, ভয়েসওভার, ক্যাপশন ও মিউজিক মিশিয়ে
          সম্পূর্ণ ভিডিও তৈরি করে দেবে।
        </p>
        {onLoadSample && (
          <button
            onClick={onLoadSample}
            className="mt-2.5 w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Load Islamic Story: ইউসুফ (আ.) (Rohosyoraj)
          </button>
        )}
      </div>

      {/* Language Toggle */}
      <div className="flex p-1 rounded-lg bg-zinc-900 border border-zinc-800">
        <button
          onClick={() => setLang("bn")}
          className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
            lang === "bn" ? "bg-emerald-600 text-white" : "text-zinc-400"
          }`}
        >
          বাংলা (Neural Voice)
        </button>
        <button
          onClick={() => setLang("en")}
          className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
            lang === "en" ? "bg-indigo-600 text-white" : "text-zinc-400"
          }`}
        >
          English (Auto)
        </button>
      </div>

      {/* Script Input */}
      <div>
        <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
          Paste Your Script
        </label>
        <textarea
          value={script}
          onChange={(e) => setScript(e.target.value)}
          rows={5}
          placeholder="এখানে আপনার গল্প বা ভিডিওর স্ক্রিপ্ট লিখুন..."
          className="w-full rounded-xl bg-zinc-900 border border-zinc-700 focus:border-fuchsia-500 outline-none p-3 text-xs text-white leading-relaxed resize-none"
          style={{
            fontFamily:
              lang === "bn"
                ? "'Hind Siliguri', 'Noto Sans Bengali', sans-serif"
                : undefined,
          }}
        />
        <div className="flex flex-wrap gap-1.5 mt-2">
          {SAMPLE_LABS_SCRIPTS.map((s) => (
            <button
              key={s.label}
              onClick={() => {
                setScript(s.text);
                setLang(s.lang);
              }}
              className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[10px] text-zinc-300 cursor-pointer"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Grade, Director Controls & Automation Toggles */}
      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-300 flex items-center gap-1.5">
            <Clapperboard className="w-3 h-3" />
            AI Film Director Controls
          </span>
          <span className="text-[9px] text-zinc-500">Auto / Custom</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Voice Tone
            </label>
            <select
              value={voiceTonePref}
              onChange={(e) => setVoiceTonePref(e.target.value as "auto" | VoiceTone)}
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-[11px] text-white outline-none"
            >
              <option value="auto">Auto (Script Match)</option>
              <option value="documentary">Documentary</option>
              <option value="suspense">Suspense / Mystery</option>
              <option value="energetic">Energetic / Viral</option>
              <option value="emotional">Emotional Story</option>
              <option value="calm">Calm &amp; Deep</option>
              <option value="dramatic">Dramatic Trailer</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              BGM Mood
            </label>
            <select
              value={musicMoodPref}
              onChange={(e) => setMusicMoodPref(e.target.value as "auto" | MusicMood)}
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-[11px] text-white outline-none"
            >
              <option value="auto">Auto (Emotion Match)</option>
              <option value="suspense">Suspense</option>
              <option value="epic">Epic Cinematic</option>
              <option value="ambient">Ambient Calm</option>
              <option value="synthwave">Synthwave Tech</option>
              <option value="lofi">Lo-Fi Warm</option>
              <option value="upbeat">Upbeat Energy</option>
              <option value="silent">Silent (No BGM)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Video Transition
            </label>
            <select
              value={transitionPref}
              onChange={(e) =>
                setTransitionPref(e.target.value as "auto" | VideoTransition)
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-[11px] text-white outline-none"
            >
              <option value="auto">Auto (Dynamic Mix)</option>
              <option value="fade">Cross Fade</option>
              <option value="zoomFlash">Zoom Flash</option>
              <option value="slideLeft">Slide Left</option>
              <option value="slideRight">Slide Right</option>
              <option value="glitchCut">Glitch Cut</option>
              <option value="wipeUp">Wipe Up</option>
              <option value="blurDissolve">Blur Dissolve</option>
              <option value="none">Hard Cut</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Video Frame
            </label>
            <select
              value={framingPref}
              onChange={(e) =>
                setFramingPref(e.target.value as "auto" | VideoFrameStyle)
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-[11px] text-white outline-none"
            >
              <option value="auto">Auto (Style Match)</option>
              <option value="full">Full Screen</option>
              <option value="letterbox">Cinema Letterbox</option>
              <option value="cinemaScope">Anamorphic Scope</option>
              <option value="roundedCinema">Rounded Frame</option>
              <option value="polaroid">Polaroid Border</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
            Cinematic Color Grade
          </label>
          <select
            value={colorGrade}
            onChange={(e) => setColorGrade(e.target.value as ColorGrade)}
            className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2.5 py-1.5 text-xs text-white outline-none"
          >
            {COLOR_GRADES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
            Director Command (Optional)
          </label>
          <textarea
            value={directorCommand}
            onChange={(e) => setDirectorCommand(e.target.value)}
            rows={2}
            placeholder="যেমন: মিস্টেরিয়াস ডকুমেন্টারি স্টাইল, ধীর জুম, গভীর ভয়েস, শেষ দৃশ্যে ইপিক মিউজিক..."
            className="w-full rounded-lg bg-zinc-950 border border-zinc-700 focus:border-fuchsia-500 outline-none p-2 text-[11px] text-white leading-relaxed resize-none"
            style={{
              fontFamily:
                lang === "bn"
                  ? "'Hind Siliguri', 'Noto Sans Bengali', sans-serif"
                  : undefined,
            }}
          />
        </div>

        <div className="space-y-2 text-xs pt-1 border-t border-zinc-800/80">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-zinc-300">Auto Moving B-Roll Visuals</span>
            <input
              type="checkbox"
              checked={autoBroll}
              onChange={(e) => setAutoBroll(e.target.checked)}
              className="accent-fuchsia-500"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-zinc-300">
              Auto AI Voiceover ({lang === "bn" ? "Bangla Neural" : "Smart EN"})
            </span>
            <input
              type="checkbox"
              checked={autoVoice}
              onChange={(e) => setAutoVoice(e.target.checked)}
              className="accent-emerald-500"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-zinc-300">Cinema Letterbox Bars (2.35:1)</span>
            <input
              type="checkbox"
              checked={letterbox}
              onChange={(e) => setLetterbox(e.target.checked)}
              className="accent-indigo-500"
            />
          </label>
        </div>
      </div>

      {/* Build Button */}
      <button
        onClick={() =>
          onBuildCompleteVideo({
            script,
            language: lang,
            colorGrade,
            letterbox,
            autoVoice,
            autoBroll,
            voiceTonePref,
            musicMoodPref,
            transitionPref,
            framingPref,
            directorCommand,
          })
        }
        disabled={isRunning || !script.trim()}
        className="w-full py-3 rounded-xl bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-fuchsia-600/20 cursor-pointer"
      >
        {isRunning ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Building Complete Video...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            Create Complete Video
          </>
        )}
      </button>

      {error && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Live Mini Pipeline Progress */}
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            Live Assembly Pipeline
          </span>
          <button
            onClick={() => onNavigate("pipeline")}
            className="text-[10px] text-indigo-400 hover:text-indigo-300 cursor-pointer"
          >
            View Details
          </button>
        </div>
        {pipelineStages.map((stage) => (
          <div
            key={stage.id}
            className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800/80 text-[11px]"
          >
            <div className="flex items-center gap-2 min-w-0">
              {stage.status === "running" && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-fuchsia-400 shrink-0" />
              )}
              {stage.status === "done" && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
              {stage.status === "error" && (
                <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              )}
              {stage.status === "idle" && (
                <div className="w-2.5 h-2.5 rounded-full bg-zinc-700 shrink-0 ml-0.5" />
              )}
              <span className="text-zinc-200 truncate">
                {lang === "bn" ? stage.labelBn : stage.label}
              </span>
            </div>
            <span className="text-[10px] text-zinc-500 truncate max-w-[120px]">
              {stage.detail}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. SCRIPT WRITER & CHARACTER CONSISTENCY SHEET                             */
/* -------------------------------------------------------------------------- */
export const ScriptCharactersPanel: React.FC<
  SharedPanelProps & {
    onParseScript: (script: string, lang: "en" | "bn") => Promise<void>;
    isParsing: boolean;
  }
> = ({ project, onUpdateProject, onParseScript, isParsing }) => {
  const [topic, setTopic] = useState("");
  const [durationSec, setDurationSec] = useState(30);
  const [lang, setLang] = useState<"en" | "bn">(project.language || "en");
  const [script, setScript] = useState(
    project.rawScript || project.scenes.map((s) => s.narration).join(" ")
  );
  const [isWriting, setIsWriting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newCharName, setNewCharName] = useState("");
  const [newCharRole, setNewCharRole] = useState("");
  const [newCharEmoji, setNewCharEmoji] = useState("🧑‍🚀");

  const characters = project.characters || [];

  const handleWriteScript = async () => {
    if (!topic.trim()) return;
    setError(null);
    setIsWriting(true);
    try {
      const res = await fetch("/api/gemini/write-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, durationSec, language: lang }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to write script.");
      }
      setScript(data.script);
      onUpdateProject((p) => ({
        ...p,
        rawScript: data.script,
        language: data.language,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate script.");
    } finally {
      setIsWriting(false);
    }
  };

  const handleAddCharacter = () => {
    if (!newCharName.trim()) return;
    const palette = ["#38bdf8", "#a855f7", "#10b981", "#f59e0b", "#ec4899"];
    const nextChar: CharacterProfile = {
      id: `char-${Date.now()}`,
      name: newCharName.trim(),
      role: newCharRole.trim() || "Main Character",
      appearance: "Consistent cinematic portrait",
      outfit: "Signature wardrobe",
      emoji: newCharEmoji.trim() || "🎬",
      accentColor: palette[characters.length % palette.length],
    };
    onUpdateProject((p) => ({
      ...p,
      characters: [...(p.characters || []), nextChar],
    }));
    setNewCharName("");
    setNewCharRole("");
  };

  return (
    <div className="space-y-4">
      {/* AI Script Writer */}
      <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <Wand2 className="w-3.5 h-3.5 text-amber-400" />
            AI Script Writer
          </span>
          <div className="flex gap-1">
            {(["en", "bn"] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                  lang === l
                    ? "bg-indigo-600 text-white"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {l === "bn" ? "বাংলা" : "EN"}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder={
            lang === "bn"
              ? "টপিক লিখুন (যেমন: রহস্যময় বারমুডা ট্রায়াঙ্গেল)"
              : "Topic (e.g., Mystery of the Bermuda Triangle)"
          }
          className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2.5 py-2 text-xs text-white outline-none focus:border-indigo-500"
        />

        <div className="flex items-center gap-2">
          <select
            value={durationSec}
            onChange={(e) => setDurationSec(Number(e.target.value))}
            className="rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
          >
            <option value={20}>20s</option>
            <option value={30}>30s</option>
            <option value={45}>45s</option>
            <option value={60}>60s</option>
          </select>
          <button
            onClick={handleWriteScript}
            disabled={isWriting || !topic.trim()}
            className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isWriting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Write Script
          </button>
        </div>
      </div>

      {/* Script Editor */}
      <div>
        <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
          Full Script
        </label>
        <textarea
          value={script}
          onChange={(e) => {
            setScript(e.target.value);
            onUpdateProject((p) => ({ ...p, rawScript: e.target.value }));
          }}
          rows={5}
          className="w-full rounded-xl bg-zinc-900 border border-zinc-700 focus:border-indigo-500 outline-none p-2.5 text-xs text-white leading-relaxed resize-none"
        />
        <button
          onClick={() => onParseScript(script, lang)}
          disabled={isParsing || !script.trim()}
          className="w-full mt-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          {isParsing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Building Scenes &amp; Cast...
            </>
          ) : (
            <>
              <Clapperboard className="w-3.5 h-3.5" />
              Convert Script → Scenes &amp; Characters
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
          {error}
        </div>
      )}

      {/* Character Consistency Sheet */}
      <div className="space-y-2 pt-2 border-t border-zinc-800">
        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
          <Users className="w-3.5 h-3.5 text-fuchsia-400" />
          Characters ({characters.length})
        </div>

        {characters.map((ch) => (
          <div
            key={ch.id}
            className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-900 border border-zinc-800"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="h-8 w-8 rounded-full flex items-center justify-center text-base shrink-0 border"
                style={{
                  borderColor: ch.accentColor,
                  backgroundColor: `${ch.accentColor}22`,
                }}
              >
                {ch.emoji}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {ch.name}
                </div>
                <div className="text-[10px] text-zinc-400 truncate">
                  {ch.role}
                </div>
              </div>
            </div>
            <button
              onClick={() =>
                onUpdateProject((p) => ({
                  ...p,
                  characters: (p.characters || []).filter((c) => c.id !== ch.id),
                }))
              }
              className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
              title="Remove character"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {/* Add Character Form */}
        <div className="flex gap-1.5 pt-1">
          <input
            type="text"
            value={newCharEmoji}
            onChange={(e) => setNewCharEmoji(e.target.value)}
            className="w-10 rounded-lg bg-zinc-900 border border-zinc-700 text-center text-sm outline-none"
            maxLength={2}
          />
          <input
            type="text"
            value={newCharName}
            onChange={(e) => setNewCharName(e.target.value)}
            placeholder="Name"
            className="flex-1 min-w-0 rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
          />
          <input
            type="text"
            value={newCharRole}
            onChange={(e) => setNewCharRole(e.target.value)}
            placeholder="Role"
            className="flex-1 min-w-0 rounded-lg bg-zinc-900 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
          />
          <button
            onClick={handleAddCharacter}
            className="px-2.5 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white cursor-pointer"
            title="Add character"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. IMPORT VIDEO EDITOR WITH AI                                             */
/* -------------------------------------------------------------------------- */
export const MediaEditorPanel: React.FC<SharedPanelProps> = ({
  project,
  selectedSceneIndex,
  onSelectScene,
  onUpdateProject,
  onUpdateScene,
  onAddScene,
  onDeleteScene,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const audioFileRef = useRef<HTMLInputElement | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [stockQuery, setStockQuery] = useState("");
  const [stockType, setStockType] = useState<"video" | "photo">("video");
  const [stockResults, setStockResults] = useState<
    {
      id: string;
      type: "video" | "image";
      provider: string;
      title: string;
      url: string;
      thumb: string;
      durationSec?: number;
      author: string;
    }[]
  >([]);
  const [stockLoading, setStockLoading] = useState(false);
  const [stockNotice, setStockNotice] = useState<string | null>(null);

  const scene = project.scenes[selectedSceneIndex] || project.scenes[0];
  const characters = project.characters || [];

  const handleStockSearch = async () => {
    const q = stockQuery.trim() || scene?.stockSearchTerms?.[0] || scene?.visualTheme || "";
    if (!q) return;
    setStockLoading(true);
    setStockNotice(null);
    try {
      const orientation =
        project.aspectRatio === "9:16"
          ? "portrait"
          : project.aspectRatio === "1:1"
          ? "square"
          : "landscape";
      const res = await fetch(
        `/api/stock/search?q=${encodeURIComponent(q)}&type=${stockType}&orientation=${orientation}`
      );
      const data = await res.json();
      if (!data.success) {
        setStockResults([]);
        setStockNotice(
          data.message || data.error || "Could not load stock footage right now."
        );
        return;
      }
      setStockResults(data.items || []);
      if (!data.items || data.items.length === 0) {
        setStockNotice(`No ${stockType} results found for "${q}".`);
      } else {
        setStockNotice(`Found ${data.items.length} free ${data.provider} ${stockType}s.`);
      }
    } catch {
      setStockNotice("Stock search request failed. Try again.");
    } finally {
      setStockLoading(false);
    }
  };

  const handleApplyStockItem = async (item: {
    type: "video" | "image";
    provider: string;
    title: string;
    url: string;
    durationSec?: number;
  }) => {
    if (item.type === "video") {
      setUploadStatus(`Loading ${item.provider} video...`);
      try {
        await preloadVideo(item.url);
      } catch {
        // Keep URL ready even if preview takes a moment to buffer
      }
      onUpdateScene(selectedSceneIndex, {
        videoUrl: item.url,
        imageUrl: undefined,
        mediaName: `${item.provider}: ${item.title.slice(0, 28)}`,
        mediaType: "video",
        durationSec: item.durationSec || scene.durationSec,
      });
      setUploadStatus(`Applied ${item.provider} video to Scene ${selectedSceneIndex + 1}!`);
    } else {
      preloadImage(item.url).catch(() => {});
      onUpdateScene(selectedSceneIndex, {
        imageUrl: item.url,
        videoUrl: undefined,
        mediaName: `${item.provider}: ${item.title.slice(0, 28)}`,
        mediaType: "stock",
      });
      setUploadStatus(`Applied ${item.provider} photo to Scene ${selectedSceneIndex + 1}!`);
    }
  };

  const handleMediaUpload = async (
    file: File,
    mode: "replace" | "new"
  ) => {
    const objectUrl = URL.createObjectURL(file);
    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");

    if (!isVideo && !isImage) {
      setUploadStatus("Please choose a video (MP4/WebM/MOV) or image file.");
      return;
    }

    setUploadStatus(`Loading ${file.name}...`);
    try {
      if (isVideo) {
        const videoEl = await preloadVideo(objectUrl);
        const clipDuration =
          Number.isFinite(videoEl.duration) && videoEl.duration > 1
            ? Math.min(20, Math.round(videoEl.duration))
            : 6;
        const patch: Partial<Scene> = {
          videoUrl: objectUrl,
          imageUrl: undefined,
          mediaName: file.name,
          mediaType: "video",
          durationSec: clipDuration,
        };
        if (mode === "new") {
          onAddScene({
            ...patch,
            narration: `Footage: ${file.name.replace(/\.[^.]+$/, "")}`,
            calloutTitle: "IMPORTED CLIP",
            calloutStat: `${clipDuration}s HD`,
          });
        } else {
          onUpdateScene(selectedSceneIndex, patch);
        }
        setUploadStatus(`Imported video "${file.name}" (${clipDuration}s)`);
      } else {
        await preloadImage(objectUrl);
        const patch: Partial<Scene> = {
          imageUrl: objectUrl,
          videoUrl: undefined,
          mediaName: file.name,
          mediaType: "image",
        };
        if (mode === "new") {
          onAddScene({
            ...patch,
            narration: `Scene: ${file.name.replace(/\.[^.]+$/, "")}`,
            calloutTitle: "IMAGE SCENE",
          });
        } else {
          onUpdateScene(selectedSceneIndex, patch);
        }
        setUploadStatus(`Imported image "${file.name}"`);
      }
    } catch {
      setUploadStatus("Could not decode that media file. Try MP4, WebM, JPG, or PNG.");
    }
  };

  const handleAudioImport = (file: File) => {
    const objectUrl = URL.createObjectURL(file);
    onUpdateScene(selectedSceneIndex, { audioDataUrl: objectUrl });
    setUploadStatus(`Attached audio "${file.name}" to Scene ${selectedSceneIndex + 1}`);
  };

  const handleAutoEnhance = () => {
    const motions: CameraMotion[] = [
      "zoomIn",
      "dramaticPull",
      "slowTiltUp",
      "orbitDrift",
      "panRight",
    ];
    onUpdateScene(selectedSceneIndex, {
      cameraMotion: motions[selectedSceneIndex % motions.length],
      colorGrade: "cinematic",
      overlayEffect: "lightLeaks",
      sfx: "whoosh",
    });
    setUploadStatus("Applied AI cinematic motion, color grade & light leaks!");
  };

  if (!scene) return null;

  return (
    <div className="space-y-4">
      {/* Header & Scene Selector */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-white flex items-center gap-1.5">
          <Film className="w-4 h-4 text-cyan-400" />
          Import Video Editor
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onAddScene()}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 cursor-pointer"
            title="New scene"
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

      {/* Scene Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {project.scenes.map((sc, i) => (
          <button
            key={sc.id}
            onClick={() => onSelectScene(i)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border shrink-0 cursor-pointer ${
              i === selectedSceneIndex
                ? "bg-cyan-600 border-cyan-400 text-white"
                : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
            }`}
          >
            S{sc.sceneNumber} {sc.videoUrl ? "🎬" : sc.mediaType === "image" ? "🖼️" : ""}
          </button>
        ))}
      </div>

      {/* Upload Dropzone */}
      <div className="p-3.5 rounded-xl bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 border border-dashed border-cyan-500/40 space-y-2.5">
        <input
          ref={fileRef}
          type="file"
          accept="video/*,image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleMediaUpload(file, "replace");
            e.target.value = "";
          }}
        />
        <input
          ref={audioFileRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleAudioImport(file);
            e.target.value = "";
          }}
        />

        <div className="text-center">
          <Upload className="w-6 h-6 text-cyan-400 mx-auto mb-1" />
          <div className="text-xs font-semibold text-white">
            Import Video / Image / Audio
          </div>
          <div className="text-[10px] text-zinc-400">
            MP4, WebM, MOV, JPG, PNG, MP3, WAV
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            className="py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold cursor-pointer"
          >
            Upload to S{selectedSceneIndex + 1}
          </button>
          <button
            onClick={() => audioFileRef.current?.click()}
            className="py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-semibold cursor-pointer"
          >
            Import Audio
          </button>
        </div>

        {scene.mediaName && (
          <div className="flex items-center justify-between text-[10px] px-2 py-1 rounded bg-zinc-950/70 border border-zinc-800">
            <span className="text-cyan-300 truncate">{scene.mediaName}</span>
            <button
              onClick={() =>
                onUpdateScene(selectedSceneIndex, {
                  videoUrl: undefined,
                  imageUrl: undefined,
                  mediaName: undefined,
                  mediaType: "procedural",
                })
              }
              className="text-zinc-400 hover:text-red-300 ml-2 shrink-0 cursor-pointer"
            >
              Remove
            </button>
          </div>
        )}
      </div>

      {uploadStatus && (
        <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-200">
          {uploadStatus}
        </div>
      )}

      {/* AI Auto-Enhance & Stock Fallback */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={handleAutoEnhance}
          className="py-2 rounded-lg bg-fuchsia-600/20 hover:bg-fuchsia-600/30 border border-fuchsia-500/40 text-fuchsia-200 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
        >
          <Wand2 className="w-3.5 h-3.5" />
          AI Enhance
        </button>
        <button
          onClick={() => {
            const url = pickStockPhotoForTheme(
              scene.visualTheme,
              selectedSceneIndex + Math.floor(Math.random() * 4)
            );
            onUpdateScene(selectedSceneIndex, {
              imageUrl: url,
              videoUrl: undefined,
              mediaName: `Stock: ${scene.visualTheme}`,
              mediaType: "stock",
            });
            preloadImage(url).catch(() => {});
          }}
          className="py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          Auto B-Roll
        </button>
      </div>

      {/* Motion, Color Grade, Overlay, Character */}
      <div className="space-y-3 p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Camera Movement
            </label>
            <select
              value={scene.cameraMotion}
              onChange={(e) =>
                onUpdateScene(selectedSceneIndex, {
                  cameraMotion: e.target.value as CameraMotion,
                })
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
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
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Color Grade
            </label>
            <select
              value={scene.colorGrade || project.globalColorGrade || "none"}
              onChange={(e) =>
                onUpdateScene(selectedSceneIndex, {
                  colorGrade: e.target.value as ColorGrade,
                })
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              {COLOR_GRADES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Overlay FX
            </label>
            <select
              value={scene.overlayEffect}
              onChange={(e) =>
                onUpdateScene(selectedSceneIndex, {
                  overlayEffect: e.target.value as OverlayEffect,
                })
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="vignette">Vignette</option>
              <option value="lightLeaks">Light Leaks</option>
              <option value="filmGrain">Film Grain</option>
              <option value="glitch">Glitch</option>
              <option value="none">None</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Sound FX
            </label>
            <select
              value={scene.sfx}
              onChange={(e) =>
                onUpdateScene(selectedSceneIndex, {
                  sfx: e.target.value as SoundEffectType,
                })
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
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

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Transition
            </label>
            <select
              value={scene.transition || "fade"}
              onChange={(e) =>
                onUpdateScene(selectedSceneIndex, {
                  transition: e.target.value as VideoTransition,
                })
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="fade">Cross Fade</option>
              <option value="zoomFlash">Zoom Flash</option>
              <option value="slideLeft">Slide Left</option>
              <option value="slideRight">Slide Right</option>
              <option value="glitchCut">Glitch Cut</option>
              <option value="wipeUp">Wipe Up</option>
              <option value="blurDissolve">Blur Dissolve</option>
              <option value="none">Hard Cut</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Video Frame
            </label>
            <select
              value={scene.framing || project.globalFraming || "full"}
              onChange={(e) =>
                onUpdateScene(selectedSceneIndex, {
                  framing: e.target.value as VideoFrameStyle,
                })
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="full">Full Screen</option>
              <option value="letterbox">Letterbox</option>
              <option value="cinemaScope">Cinema Scope</option>
              <option value="roundedCinema">Rounded Frame</option>
              <option value="polaroid">Polaroid</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Voice Tone
            </label>
            <select
              value={scene.voiceTone || "documentary"}
              onChange={(e) =>
                onUpdateScene(selectedSceneIndex, {
                  voiceTone: e.target.value as VoiceTone,
                  audioDataUrl: undefined,
                })
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="documentary">Documentary</option>
              <option value="suspense">Suspense</option>
              <option value="energetic">Energetic</option>
              <option value="emotional">Emotional</option>
              <option value="calm">Calm</option>
              <option value="dramatic">Dramatic</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Character Badge
            </label>
            <select
              value={scene.characterId || ""}
              onChange={(e) =>
                onUpdateScene(selectedSceneIndex, {
                  characterId: e.target.value || undefined,
                })
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="">No character</option>
              {characters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.emoji} {ch.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {scene.directorNote && (
          <div className="p-2 rounded-lg bg-fuchsia-500/10 border border-fuchsia-500/25 text-[10px] text-fuchsia-200 leading-relaxed">
            <span className="font-bold uppercase tracking-wider text-fuchsia-300 mr-1">
              Director Note:
            </span>
            {scene.directorNote}
          </div>
        )}

        <label className="flex items-center justify-between text-xs cursor-pointer">
          <span className="text-zinc-300">Cinema Letterbox (Global)</span>
          <input
            type="checkbox"
            checked={Boolean(project.letterbox)}
            onChange={(e) =>
              onUpdateProject((p) => ({ ...p, letterbox: e.target.checked }))
            }
            className="accent-cyan-500"
          />
        </label>

        {/* Auto Stock Video / Photo Search (Pexels / Pixabay) */}
        <div className="pt-2 border-t border-zinc-800/80 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-semibold text-zinc-300 flex items-center gap-1">
              <Search className="w-3 h-3 text-cyan-400" />
              Auto Stock Footage (Pexels / Pixabay)
            </label>
            <div className="flex gap-1 text-[10px]">
              <button
                onClick={() => setStockType("video")}
                className={`px-1.5 py-0.5 rounded cursor-pointer ${
                  stockType === "video"
                    ? "bg-cyan-600 text-white"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                Video
              </button>
              <button
                onClick={() => setStockType("photo")}
                className={`px-1.5 py-0.5 rounded cursor-pointer ${
                  stockType === "photo"
                    ? "bg-cyan-600 text-white"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                Photo
              </button>
            </div>
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={stockQuery}
              onChange={(e) => setStockQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleStockSearch();
              }}
              placeholder={
                scene.stockSearchTerms?.[0] || "Search e.g. space, ocean, city..."
              }
              className="flex-1 min-w-0 rounded-lg bg-zinc-950 border border-zinc-700 px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-500"
            />
            <button
              onClick={handleStockSearch}
              disabled={stockLoading}
              className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
            >
              {stockLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {stockNotice && (
            <div className="text-[10px] text-zinc-400 leading-snug bg-zinc-950/70 border border-zinc-800 rounded-lg px-2 py-1.5">
              {stockNotice}
            </div>
          )}

          {stockResults.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
              {stockResults.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleApplyStockItem(item)}
                  className="group relative rounded-lg overflow-hidden border border-zinc-800 hover:border-cyan-400 aspect-video bg-zinc-950 cursor-pointer text-left"
                  title={`${item.provider} • ${item.author}`}
                >
                  {item.thumb && (
                    <img
                      src={item.thumb}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-black/70 px-1.5 py-0.5 text-[9px] text-white flex items-center justify-between">
                    <span className="truncate">{item.provider}</span>
                    {item.type === "video" && item.durationSec && (
                      <span className="font-mono text-cyan-300 shrink-0 ml-1">
                        {item.durationSec}s
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Stock Background Thumbnails */}
        <div>
          <label className="block text-[10px] font-semibold text-zinc-400 mb-1.5">
            Free Moving B-Roll Themes
          </label>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {(Object.keys(CURATED_STOCK_LIBRARY) as VisualTheme[]).map(
              (theme) => (
                <button
                  key={theme}
                  onClick={() => {
                    const url = pickStockPhotoForTheme(theme, 0);
                    onUpdateScene(selectedSceneIndex, {
                      visualTheme: theme,
                      imageUrl: url,
                      videoUrl: undefined,
                      mediaName: `Stock: ${theme}`,
                      mediaType: "stock",
                    });
                    preloadImage(url).catch(() => {});
                  }}
                  className="px-2 py-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-300 shrink-0 cursor-pointer"
                >
                  {theme}
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. AUTOMATION PIPELINE VIEW                                                */
/* -------------------------------------------------------------------------- */
export const PipelinePanel: React.FC<{
  stages: PipelineStage[];
  onNavigate: (section: StudioSection) => void;
  onOpenExportModal: () => void;
}> = ({ stages, onNavigate, onOpenExportModal }) => {
  const targetForStage: Record<PipelineStage["id"], StudioSection | "export"> = {
    script: "script",
    characters: "script",
    visuals: "editor",
    voice: "bangla",
    captions: "scenes",
    render: "export",
  };

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <GitBranch className="w-4 h-4 text-indigo-400" />
          Automation Pipeline
        </div>
        <p className="text-[11px] text-zinc-400 mt-1">
          Full script-to-video assembly flow using free Gemini &amp; browser rendering.
        </p>
      </div>

      <div className="space-y-2.5">
        {stages.map((stage, idx) => (
          <div
            key={stage.id}
            className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  stage.status === "done"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : stage.status === "running"
                    ? "bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40"
                    : stage.status === "error"
                    ? "bg-red-500/20 text-red-300 border border-red-500/40"
                    : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                }`}
              >
                {stage.status === "running" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : stage.status === "done" ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  idx + 1
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {stage.label}
                </div>
                <div className="text-[10px] text-zinc-400 truncate">
                  {stage.detail}
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                const dest = targetForStage[stage.id];
                if (dest === "export") onOpenExportModal();
                else onNavigate(dest);
              }}
              className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] font-semibold text-zinc-200 shrink-0 cursor-pointer flex items-center gap-1"
            >
              <Play className="w-2.5 h-2.5" />
              Open
            </button>
          </div>
        ))}
      </div>

      <button
        onClick={() => onNavigate("labs")}
        className="w-full py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Run Full Auto-Pipeline in AI Labs
      </button>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. SEO STUDIO PANEL                                                        */
/* -------------------------------------------------------------------------- */
export const SeoStudioPanel: React.FC<{
  project: VideoProject;
  onUpdateProject: (updater: (prev: VideoProject) => VideoProject) => void;
}> = ({ project, onUpdateProject }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const seo = project.seo || {
    titles: [project.title],
    description: project.seoDescription,
    hashtags: project.suggestedHashtags,
    hookScore: 82,
    hookTip: "Generate an AI SEO audit to optimize titles, hooks, and tags.",
  };

  const handleGenerateSeo = async () => {
    setError(null);
    setIsGenerating(true);
    try {
      const res = await fetch("/api/gemini/generate-seo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: project.title,
          script: project.scenes.map((s) => s.narration).join(" "),
          category: project.category,
          language: project.language || "en",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to generate SEO package.");
      }
      onUpdateProject((p) => ({
        ...p,
        seo: data.seo,
        seoDescription: data.seo.description,
        suggestedHashtags: data.seo.hashtags,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate SEO data.");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const downloadCover = () => {
    const dataUrl = VideoExporter.generateThumbnail(project);
    const slug =
      (project.title || "AutoStudio_Video")
        .trim()
        .replace(/[^\p{L}\p{N}_-]+/gu, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 40) || "AutoStudio_Video";
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${slug}_cover.png`;
    a.click();
  };

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-gradient-to-br from-rose-500/15 to-amber-500/15 border border-rose-500/30 flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-white flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-rose-400" />
            SEO &amp; Viral Score
          </div>
          <div className="text-[10px] text-zinc-300 mt-0.5">{seo.hookTip}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-2xl font-extrabold text-amber-300">
            {seo.hookScore}
          </div>
          <div className="text-[9px] text-zinc-400 uppercase">Hook Score</div>
        </div>
      </div>

      <button
        onClick={handleGenerateSeo}
        disabled={isGenerating}
        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Generating Viral SEO...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            Generate AI Titles, Description &amp; Tags
          </>
        )}
      </button>

      {error && (
        <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
          {error}
        </div>
      )}

      {/* Titles */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
          Viral Titles (click to apply)
        </div>
        {seo.titles.map((t, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-2 p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/50"
          >
            <button
              onClick={() => onUpdateProject((p) => ({ ...p, title: t }))}
              className="text-left text-xs text-zinc-200 hover:text-white flex-1 cursor-pointer"
            >
              {t}
            </button>
            <button
              onClick={() => copyText(`t-${i}`, t)}
              className="text-zinc-500 hover:text-white shrink-0 cursor-pointer"
              title="Copy title"
            >
              {copiedKey === `t-${i}` ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        ))}
      </div>

      {/* Description */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Description
          </span>
          <button
            onClick={() => copyText("desc", seo.description)}
            className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
          >
            {copiedKey === "desc" ? "Copied!" : "Copy"}
          </button>
        </div>
        <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 leading-relaxed">
          {seo.description}
        </div>
      </div>

      {/* Hashtags */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Hashtags
          </span>
          <button
            onClick={() => copyText("tags", seo.hashtags.join(" "))}
            className="text-[10px] text-indigo-400 hover:text-indigo-300 cursor-pointer"
          >
            {copiedKey === "tags" ? "Copied!" : "Copy All"}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {seo.hashtags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] text-cyan-300"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <button
        onClick={downloadCover}
        className="w-full py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        Download Cover Thumbnail PNG
      </button>
    </div>
  );
};
