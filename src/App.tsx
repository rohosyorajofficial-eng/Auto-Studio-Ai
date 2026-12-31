import React, { useState, useEffect, useRef, useCallback } from "react";
import { StudioHeader } from "./components/StudioHeader";
import { Sidebar } from "./components/Sidebar";
import { PlayerView } from "./components/PlayerView";
import { Timeline } from "./components/Timeline";
import { SceneInspector } from "./components/SceneInspector";
import { NavDrawer } from "./components/NavDrawer";
import { CostComparisonModal } from "./components/CostComparisonModal";
import { ExportModal } from "./components/ExportModal";
import {
  BatchQueueItem,
  BrandKit,
  ColorGrade,
  MusicMood,
  PipelineStage,
  RenderState,
  Scene,
  StudioSection,
  StudioSettings,
  VideoFrameStyle,
  VideoProject,
  VideoTransition,
  VoiceTone,
} from "./types/studio";
import {
  loadStudioSettings,
  saveStudioSettings,
  resetStudioSettings,
} from "./services/studioSettings";
import {
  buildOutroScene,
  loadBrandKit,
  saveBrandKit,
} from "./services/brandKit";
import { createNewProjectTemplate } from "./services/projectLibrary";
import {
  ISLAMIC_YUSUF_PATIENCE_SAMPLE_PROJECT,
  ROHOSYORAJ_SAMPLE_PROJECT,
} from "./services/sampleProject";
import { VideoExporter } from "./services/videoExporter";
import {
  getRecommendedVoiceProfile,
  findBestVoiceForProfile,
} from "./services/voiceProfiles";
import { audioEngine } from "./services/audioEngine";
import {
  BanglaTtsRateLimitError,
  containsBangla,
  generateBanglaSpeech,
  getRecommendedBanglaPreset,
  getVoiceToneStylePrompt,
} from "./services/banglaVoice";
import {
  pickStockPhotoForTheme,
  preloadImage,
  preloadVideo,
} from "./services/visualEngine";

const INITIAL_PIPELINE_STAGES: PipelineStage[] = [
  { id: "script", label: "1. Script Breakdown", labelBn: "১. স্ক্রিপ্ট বিশ্লেষণ", status: "done", detail: "5 scenes loaded" },
  { id: "characters", label: "2. Character Continuity", labelBn: "২. চরিত্র তৈরি", status: "idle", detail: "Waiting for script" },
  { id: "visuals", label: "3. Moving Scenes & B-Roll", labelBn: "৩. চলমান দৃশ্য তৈরি", status: "done", detail: "Motion & overlays ready" },
  { id: "voice", label: "4. AI Voiceover", labelBn: "৪. এআই ভয়েসওভার", status: "idle", detail: "Ready to synthesize" },
  { id: "captions", label: "5. Captions, SFX & Music", labelBn: "৫. ক্যাপশন ও মিউজিক", status: "done", detail: "Synced on timeline" },
  { id: "render", label: "6. Final Export", labelBn: "৬. ফাইনাল এক্সপোর্ট", status: "idle", detail: "Click Export anytime" },
];

// Default Viral Starter Project
const DEFAULT_PROJECT: VideoProject = {
  id: "project-black-hole-01",
  title: "What Happens When You Fall Into a Black Hole?",
  hook: "If you fell into a supermassive black hole, you wouldn't notice the moment you crossed the point of no return.",
  targetDurationSec: 28,
  category: "Science & Space",
  musicMood: "synthwave",
  aspectRatio: "9:16",
  captionStyle: "hormozi",
  language: "en",
  voiceEngine: "gemini-bangla",
  banglaDialect: "bn-BD",
  banglaVoice: "Charon",
  voiceProfileId: "deep-space",
  voiceName: "",
  voiceRate: 0.95,
  voicePitch: 0.82,
  musicVolume: 0.22,
  voiceVolume: 1.0,
  scenes: [
    {
      id: "s1",
      sceneNumber: 1,
      durationSec: 5,
      narration: "If you crossed the event horizon of a supermassive black hole, you wouldn't notice crossing the point of no return.",
      captionHighlightKeywords: ["event horizon", "supermassive", "no return"],
      visualPrompt: "Cosmic black hole with glowing golden accretion disk bending spacetime",
      visualTheme: "cosmos",
      imageUrl: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1200&q=80",
      cameraMotion: "zoomIn",
      overlayEffect: "vignette",
      sfx: "whoosh",
      calloutTitle: "POINT OF NO RETURN",
      calloutStat: "Infinite Gravity Horizon",
    },
    {
      id: "s2",
      sceneNumber: 2,
      durationSec: 6,
      narration: "Spacetime bends so intensely that time literally slows down for outside observers watching you fall.",
      captionHighlightKeywords: ["slows down", "spacetime", "observers"],
      visualPrompt: "Warped gravitational lensing twisting distant star clusters in violet neon rays",
      visualTheme: "abstractRays",
      imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
      cameraMotion: "panRight",
      overlayEffect: "lightLeaks",
      sfx: "impact",
      calloutTitle: "TIME DILATION",
      calloutStat: "Seconds Turn to Centuries",
    },
    {
      id: "s3",
      sceneNumber: 3,
      durationSec: 6,
      narration: "To people back on Earth, your image would freeze in gravitational redshift, lingering forever.",
      captionHighlightKeywords: ["freeze", "redshift", "forever"],
      visualPrompt: "Frozen holographic silhouette fading into deep velvet cyber matrix space",
      visualTheme: "cybergrid",
      cameraMotion: "dramaticPull",
      overlayEffect: "glitch",
      sfx: "glitch",
      calloutTitle: "REDSHIFT FREEZE",
      calloutStat: "Light Shifts to Zero",
    },
    {
      id: "s4",
      sceneNumber: 4,
      durationSec: 6,
      narration: "Eventually, gravitational tidal forces stretch your atoms into spaghetti before reaching the singularity.",
      captionHighlightKeywords: ["tidal forces", "spaghetti", "singularity"],
      visualPrompt: "Hyperspace quantum singularity vortex spiraling particles into central point",
      visualTheme: "aurora",
      cameraMotion: "shakeJump",
      overlayEffect: "filmGrain",
      sfx: "impact",
      calloutTitle: "SPAGHETTIFICATION",
      calloutStat: "Tidal Disruption",
    },
    {
      id: "s5",
      sceneNumber: 5,
      durationSec: 5,
      narration: "Would you dare take a one-way trip into the cosmic unknown? Follow for more mind-blowing discoveries.",
      captionHighlightKeywords: ["one-way trip", "unknown", "Follow for more"],
      visualPrompt: "Cinematic planet Earth glowing in deep starfield orbit",
      visualTheme: "cosmos",
      imageUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1200&q=80",
      cameraMotion: "zoomOut",
      overlayEffect: "vignette",
      sfx: "ding",
      calloutTitle: "WHAT WOULD YOU DO?",
      calloutStat: "Drop Your Answer Below",
    },
  ],
  suggestedHashtags: ["#SpaceFacts", "#Astronomy", "#BlackHole", "#ScienceShorts", "#Cosmos"],
  seoDescription: "Explore the mind-bending reality of black hole physics and spaghettification.",
};

const DRAFT_STORAGE_KEY = "autostudio_project_draft_v1";

function loadSavedProject(): VideoProject {
  if (typeof window === "undefined") return ISLAMIC_YUSUF_PATIENCE_SAMPLE_PROJECT;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return ISLAMIC_YUSUF_PATIENCE_SAMPLE_PROJECT;
    const parsed = JSON.parse(raw) as VideoProject;
    if (!parsed || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
      return ISLAMIC_YUSUF_PATIENCE_SAMPLE_PROJECT;
    }
    return { ...ISLAMIC_YUSUF_PATIENCE_SAMPLE_PROJECT, ...parsed };
  } catch {
    return ISLAMIC_YUSUF_PATIENCE_SAMPLE_PROJECT;
  }
}

const MAX_HISTORY = 20;

function serializeForHistory(proj: VideoProject): string {
  return JSON.stringify({
    ...proj,
    scenes: proj.scenes.map((sc) => ({
      ...sc,
      audioDataUrl: undefined,
    })),
  });
}

function stripAudioForHistory(proj: VideoProject): VideoProject {
  return {
    ...proj,
    scenes: proj.scenes.map((sc) => ({
      ...sc,
      audioDataUrl: undefined,
    })),
  };
}

export default function App() {
  const [project, setProject] = useState<VideoProject>(() => loadSavedProject());
  const [activeMode, setActiveMode] = useState<"autopilot" | "pro">("autopilot");
  const [activeSection, setActiveSection] = useState<StudioSection>("labs");
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [studioSettings, setStudioSettings] = useState<StudioSettings>(() =>
    loadStudioSettings()
  );
  const [brandKit, setBrandKit] = useState<BrandKit>(() => loadBrandKit());

  // Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  // Modals & Async States
  const [isCostModalOpen, setIsCostModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLabsRunning, setIsLabsRunning] = useState(false);
  const [labsError, setLabsError] = useState<string | null>(null);
  const [pipelineStages, setPipelineStages] = useState<PipelineStage[]>(
    INITIAL_PIPELINE_STAGES
  );

  // Batch Queue
  const [batchQueue, setBatchQueue] = useState<BatchQueueItem[]>([
    {
      id: "q-1",
      topic: "3 FBI Psychological Secrets to Make Anyone Speak",
      category: "Psychology",
      durationSec: 25,
      aspectRatio: "9:16",
      status: "ready",
      progress: 100,
      createdTime: "Just now",
    },
    {
      id: "q-2",
      topic: "How Deep Sea Creatures Glow In The Dark",
      category: "Nature & Biology",
      durationSec: 30,
      aspectRatio: "9:16",
      status: "queued",
      progress: 0,
      createdTime: "2m ago",
    },
  ]);

  // Export Renderer State
  const [renderState, setRenderState] = useState<RenderState>({
    isRendering: false,
    progress: 0,
    currentScene: 0,
    totalScenes: project.scenes.length,
    statusMessage: "Ready to render",
    downloadUrl: null,
    videoBlob: null,
    warnings: [],
  });

  const exporterRef = useRef<VideoExporter | null>(null);

  // Undo / Redo History Refs & State
  const historyPastRef = useRef<VideoProject[]>([]);
  const historyFutureRef = useRef<VideoProject[]>([]);
  const lastSnapshotRef = useRef<VideoProject | null>(null);
  const lastSignatureRef = useRef<string>("");
  const isRestoringHistoryRef = useRef(false);
  const audioDataCacheRef = useRef<Map<string, string>>(new Map());
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const rehydrateAudio = useCallback((snap: VideoProject): VideoProject => {
    return {
      ...snap,
      scenes: snap.scenes.map((sc) => {
        const cached = audioDataCacheRef.current.get(sc.id);
        return cached ? { ...sc, audioDataUrl: cached } : sc;
      }),
    };
  }, []);

  const totalDuration = Math.max(
    1,
    project.scenes.reduce((acc, s) => acc + s.durationSec, 0)
  );

  // Playback RAF ticker loop
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    let animId: number;

    const tick = (now: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      if (isPlaying) {
        setCurrentTime((prev) => {
          const next = prev + dt;
          if (next >= totalDuration) {
            // Reached end: loop back to beginning
            return 0;
          }
          return next;
        });
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, totalDuration]);

  // Auto-save project structure/script/director settings (skipping large base64 audio & ephemeral blob URLs)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const sanitized: VideoProject = {
          ...project,
          customBgmUrl: project.customBgmUrl?.startsWith("blob:")
            ? undefined
            : project.customBgmUrl,
          customBgmName: project.customBgmUrl?.startsWith("blob:")
            ? undefined
            : project.customBgmName,
          scenes: project.scenes.map((sc) => ({
            ...sc,
            audioDataUrl: undefined,
            customAudioUrl: sc.customAudioUrl?.startsWith("blob:")
              ? undefined
              : sc.customAudioUrl,
            customAudioName: sc.customAudioUrl?.startsWith("blob:")
              ? undefined
              : sc.customAudioName,
            videoUrl: sc.videoUrl?.startsWith("blob:") ? undefined : sc.videoUrl,
            imageUrl: sc.imageUrl?.startsWith("blob:") ? undefined : sc.imageUrl,
          })),
        };
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(sanitized));
      } catch {
        // Ignore storage quota errors
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [project]);

  // Track project edits in Undo/Redo stack (debounced so typing groups naturally)
  useEffect(() => {
    project.scenes.forEach((sc) => {
      if (sc.audioDataUrl) {
        audioDataCacheRef.current.set(sc.id, sc.audioDataUrl);
      }
    });

    const sig = serializeForHistory(project);

    if (!lastSnapshotRef.current) {
      lastSnapshotRef.current = stripAudioForHistory(project);
      lastSignatureRef.current = sig;
      return;
    }

    if (isRestoringHistoryRef.current) {
      isRestoringHistoryRef.current = false;
      lastSnapshotRef.current = stripAudioForHistory(project);
      lastSignatureRef.current = sig;
      return;
    }

    if (sig === lastSignatureRef.current) return;

    const timer = window.setTimeout(() => {
      if (lastSnapshotRef.current && sig !== lastSignatureRef.current) {
        historyPastRef.current = [
          ...historyPastRef.current.slice(-(MAX_HISTORY - 1)),
          lastSnapshotRef.current,
        ];
        historyFutureRef.current = [];
        lastSnapshotRef.current = stripAudioForHistory(project);
        lastSignatureRef.current = sig;
        setCanUndo(historyPastRef.current.length > 0);
        setCanRedo(false);
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [project]);

  // Undo last project edit
  const handleUndo = useCallback(() => {
    if (historyPastRef.current.length === 0) return;
    const prevSnap = historyPastRef.current.pop()!;
    const currentSnap = lastSnapshotRef.current || stripAudioForHistory(project);
    historyFutureRef.current.push(currentSnap);
    isRestoringHistoryRef.current = true;
    const restored = rehydrateAudio(prevSnap);
    setProject(restored);
    setSelectedSceneIndex((idx) => Math.max(0, Math.min(idx, restored.scenes.length - 1)));
    setCanUndo(historyPastRef.current.length > 0);
    setCanRedo(historyFutureRef.current.length > 0);
  }, [project, rehydrateAudio]);

  // Redo undone project edit
  const handleRedo = useCallback(() => {
    if (historyFutureRef.current.length === 0) return;
    const nextSnap = historyFutureRef.current.pop()!;
    const currentSnap = lastSnapshotRef.current || stripAudioForHistory(project);
    historyPastRef.current.push(currentSnap);
    isRestoringHistoryRef.current = true;
    const restored = rehydrateAudio(nextSnap);
    setProject(restored);
    setSelectedSceneIndex((idx) => Math.max(0, Math.min(idx, restored.scenes.length - 1)));
    setCanUndo(historyPastRef.current.length > 0);
    setCanRedo(historyFutureRef.current.length > 0);
  }, [project, rehydrateAudio]);

  // Toggle Play / Pause
  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  // Keyboard shortcuts: Spacebar Play/Pause, Ctrl/Cmd+Z Undo, Ctrl/Cmd+Shift+Z or Ctrl+Y Redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  // Seek time
  const handleSeek = useCallback((time: number) => {
    setCurrentTime(Math.max(0, Math.min(totalDuration, time)));
  }, [totalDuration]);

  // Update Project Scene
  const handleUpdateScene = useCallback((idx: number, updated: Partial<Scene>) => {
    setProject((prev) => {
      const newScenes = [...prev.scenes];
      if (newScenes[idx]) {
        newScenes[idx] = { ...newScenes[idx], ...updated };
      }
      return { ...prev, scenes: newScenes };
    });
  }, []);

  // Add Scene (optionally with imported video/image metadata)
  const handleAddScene = useCallback((extra?: Partial<Scene>) => {
    setProject((prev) => {
      const newIdx = prev.scenes.length + 1;
      const newScene: Scene = {
        id: `scene-${Date.now()}`,
        sceneNumber: newIdx,
        durationSec: 5,
        narration: "Here is another compelling insight that most people never realize until it's too late.",
        captionHighlightKeywords: ["insight", "realize"],
        visualPrompt: "Dynamic cinematic futuristic visual",
        visualTheme: "cybergrid",
        cameraMotion: "zoomIn",
        overlayEffect: "vignette",
        sfx: "whoosh",
        calloutTitle: `POINT #${newIdx}`,
        calloutStat: "Key Takeaway",
        ...extra,
      };
      return { ...prev, scenes: [...prev.scenes, newScene] };
    });
  }, []);

  const updateStage = (
    id: PipelineStage["id"],
    status: PipelineStage["status"],
    detail: string
  ) => {
    setPipelineStages((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status, detail } : s))
    );
  };

  // CapCut AI Labs-style: Script → Complete Video Pipeline (100% Free Tier)
  const handleBuildCompleteVideo = async ({
    script,
    language,
    colorGrade,
    letterbox,
    autoVoice,
    autoBroll,
    voiceTonePref = "auto",
    musicMoodPref = "auto",
    transitionPref = "auto",
    framingPref = "auto",
    directorCommand = "",
  }: {
    script: string;
    language: "en" | "bn";
    colorGrade: ColorGrade;
    letterbox: boolean;
    autoVoice: boolean;
    autoBroll: boolean;
    voiceTonePref?: "auto" | VoiceTone;
    musicMoodPref?: "auto" | MusicMood;
    transitionPref?: "auto" | VideoTransition;
    framingPref?: "auto" | VideoFrameStyle;
    directorCommand?: string;
  }) => {
    setLabsError(null);
    setIsLabsRunning(true);
    setIsPlaying(false);
    setPipelineStages([
      { id: "script", label: "1. Script Breakdown", labelBn: "১. স্ক্রিপ্ট বিশ্লেষণ", status: "running", detail: "Directing scenes..." },
      { id: "characters", label: "2. Character Continuity", labelBn: "২. চরিত্র তৈরি", status: "idle", detail: "Pending" },
      { id: "visuals", label: "3. Moving Scenes & B-Roll", labelBn: "৩. চলমান দৃশ্য তৈরি", status: "idle", detail: "Pending" },
      { id: "voice", label: "4. AI Voiceover", labelBn: "৪. এআই ভয়েসওভার", status: "idle", detail: "Pending" },
      { id: "captions", label: "5. Captions, SFX & Music", labelBn: "৫. ক্যাপশন ও মিউজিক", status: "idle", detail: "Pending" },
      { id: "render", label: "6. Final Export", labelBn: "৬. ফাইনাল এক্সপোর্ট", status: "idle", detail: "Pending" },
    ]);

    try {
      const res = await fetch("/api/gemini/script-to-scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          script,
          aspectRatio: project.aspectRatio,
          language,
          colorGrade,
          voiceTonePref,
          musicMoodPref,
          transitionPref,
          framingPref,
          directorCommand,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.storyboard) {
        throw new Error(data.error || "Failed to convert script into scenes.");
      }

      const sb = data.storyboard;
      const isBangla = sb.language === "bn" || language === "bn" || containsBangla(script);
      updateStage(
        "script",
        "done",
        `${sb.scenes.length} scenes created${data.engine === "local-director" ? " (instant)" : ""}`
      );

      // Stage 2: Characters
      const chars = sb.characters || [];
      updateStage("characters", "done", `${chars.length} character${chars.length === 1 ? "" : "s"} cast`);

      // Stage 3: Auto Moving B-Roll Visuals (prefers live Pexels/Pixabay video when configured)
      updateStage("visuals", "running", "Assigning moving B-roll...");
      let hasLiveStock = false;
      if (autoBroll) {
        try {
          const healthRes = await fetch("/api/health");
          if (healthRes.ok) {
            const healthData = await healthRes.json();
            hasLiveStock = Boolean(healthData?.hasPexels || healthData?.hasPixabay);
          }
        } catch {
          hasLiveStock = false;
        }
      }

      const stockOrientation =
        project.aspectRatio === "9:16"
          ? "portrait"
          : project.aspectRatio === "1:1"
          ? "square"
          : "landscape";

      const enhancedScenes: Scene[] = await Promise.all(
        (sb.scenes as Scene[]).map(async (sc, idx) => {
          const fallbackCharId =
            sc.characterId || (chars.length > 0 && idx % 2 === 0 ? chars[0].id : undefined);
          if (autoBroll) {
            if (hasLiveStock) {
              const query =
                (sc as Scene & { stockSearchTerms?: string[] }).stockSearchTerms?.[0] ||
                sc.visualTheme ||
                sc.visualPrompt?.slice(0, 40) ||
                "cinematic";
              try {
                const stockRes = await fetch(
                  `/api/stock/search?q=${encodeURIComponent(query)}&type=video&orientation=${stockOrientation}`
                );
                if (stockRes.ok) {
                  const stockData = await stockRes.json();
                  const hit = Array.isArray(stockData?.items) ? stockData.items[0] : null;
                  if (hit?.url) {
                    await preloadVideo(hit.url);
                    return {
                      ...sc,
                      videoUrl: hit.url,
                      imageUrl: hit.thumb || undefined,
                      mediaType: "video" as const,
                      characterId: fallbackCharId,
                      colorGrade: sc.colorGrade || colorGrade,
                    };
                  }
                }
              } catch {
                // Fall back to curated stock photo below
              }
            }
            const url = pickStockPhotoForTheme(sc.visualTheme || "cosmos", idx);
            try {
              await Promise.race([
                preloadImage(url),
                new Promise<void>((resolve) => setTimeout(resolve, 4500)),
              ]);
            } catch {
              // Procedural animated background remains ready
            }
            return {
              ...sc,
              imageUrl: url,
              mediaType: "stock" as const,
              characterId: fallbackCharId,
              colorGrade: sc.colorGrade || colorGrade,
            };
          }
          return {
            ...sc,
            mediaType: "procedural" as const,
            characterId: fallbackCharId,
            colorGrade: sc.colorGrade || colorGrade,
          };
        })
      );
      updateStage(
        "visuals",
        "done",
        `${enhancedScenes.length} cinematic scenes${hasLiveStock ? " (live stock)" : ""}`
      );

      // Stage 4: Voiceover (Real Bangla Neural TTS for Bangla, Smart Voice match for EN)
      const smartBangla = getRecommendedBanglaPreset(sb.category || "", sb.title || "", script);
      const smartEn = getRecommendedVoiceProfile(sb.category || "", sb.title || "", script);
      const bestVoice = findBestVoiceForProfile(smartEn, audioEngine.getVoices());

      if (autoVoice && isBangla) {
        updateStage("voice", "running", "Generating Bangla voice...");
        let voicedOk = 0;
        for (let i = 0; i < enhancedScenes.length; i++) {
          updateStage("voice", "running", `Voicing scene ${i + 1}/${enhancedScenes.length}...`);
          try {
            const toneStyle = getVoiceToneStylePrompt(
              enhancedScenes[i].voiceTone,
              smartBangla.stylePrompt
            );
            const tts = await generateBanglaSpeech({
              text: enhancedScenes[i].narration,
              voice: smartBangla.voice,
              dialect: project.banglaDialect || "bn-BD",
              style: toneStyle,
            });
            enhancedScenes[i] = {
              ...enhancedScenes[i],
              audioDataUrl: tts.dataUrl,
              audioDurationSec: tts.durationSec,
              // Auto-sync scene length so narration never gets cut off mid-sentence
              durationSec: Math.max(
                enhancedScenes[i].durationSec || 4,
                Math.ceil((tts.durationSec || 4) + 0.5)
              ),
            };
            voicedOk++;
          } catch (err) {
            if (err instanceof BanglaTtsRateLimitError) {
              // Free-tier daily quota hit: stop calling remaining scenes and let browser Bangla voice play smoothly
              break;
            }
            // Browser Bengali fallback stays available during playback
          }
        }
        updateStage(
          "voice",
          "done",
          voicedOk > 0
            ? `${voicedOk}/${enhancedScenes.length} neural BN synced`
            : "Browser Bangla fallback"
        );
      } else {
        updateStage("voice", "done", isBangla ? "Bangla browser voice" : smartEn.name);
      }

      if (brandKit.autoAppendOutro) {
        enhancedScenes.push(
          buildOutroScene(brandKit, enhancedScenes.length + 1)
        );
      }

      const resolvedFraming: VideoFrameStyle =
        framingPref !== "auto"
          ? framingPref
          : (sb.globalFraming as VideoFrameStyle | undefined) ||
            (letterbox ? "letterbox" : "full");
      const resolvedMusicMood: MusicMood =
        musicMoodPref !== "auto"
          ? musicMoodPref
          : (sb.musicMood as MusicMood | undefined) || "ambient";
      const totalSyncedDuration = enhancedScenes.reduce(
        (sum, sc) => sum + (sc.durationSec || 5),
        0
      );

      // Stage 5: Captions, Music & Timeline Assembly
      updateStage("captions", "running", "Syncing captions & music...");
      setProject((prev) => ({
        ...prev,
        title: sb.title || prev.title,
        hook: sb.hook || prev.hook,
        category: sb.category || prev.category,
        musicMood: resolvedMusicMood,
        musicVolume:
          typeof sb.musicVolume === "number"
            ? Math.max(0.08, Math.min(0.35, sb.musicVolume))
            : prev.musicVolume,
        targetDurationSec: totalSyncedDuration || sb.targetDurationSec || prev.targetDurationSec,
        language: isBangla ? "bn" : "en",
        voiceEngine: isBangla ? "gemini-bangla" : prev.voiceEngine,
        banglaVoice: isBangla ? smartBangla.voice : prev.banglaVoice,
        banglaStyle: isBangla ? smartBangla.stylePrompt : prev.banglaStyle,
        voiceProfileId: smartEn.id,
        voiceName: bestVoice ? bestVoice.name : prev.voiceName,
        voicePitch: isBangla ? smartBangla.defaultPitch : smartEn.pitch,
        voiceRate: isBangla ? smartBangla.defaultRate : smartEn.rate,
        globalColorGrade: colorGrade,
        letterbox: letterbox || resolvedFraming === "letterbox",
        globalFraming: resolvedFraming,
        directorCommand: directorCommand.trim() || undefined,
        rawScript: script,
        characters: chars,
        scenes: enhancedScenes,
        suggestedHashtags: sb.suggestedHashtags || prev.suggestedHashtags,
        seoDescription: sb.seoDescription || prev.seoDescription,
      }));
      setCurrentTime(0);
      setSelectedSceneIndex(0);
      updateStage("captions", "done", `Synced (${totalSyncedDuration}s • ${resolvedMusicMood})`);
      updateStage("render", "done", "Ready to export!");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to build complete video.";
      setLabsError(message);
      updateStage("script", "error", message);
    } finally {
      setIsLabsRunning(false);
    }
  };

  // Script & Characters tab: parse script without overwriting voice settings unnecessarily
  const handleParseScript = async (script: string, lang: "en" | "bn") => {
    await handleBuildCompleteVideo({
      script,
      language: lang,
      colorGrade: project.globalColorGrade || "cinematic",
      letterbox: Boolean(project.letterbox),
      autoVoice: false,
      autoBroll: true,
      voiceTonePref: "auto",
      musicMoodPref: "auto",
      transitionPref: "auto",
      framingPref: "auto",
      directorCommand: project.directorCommand || "",
    });
  };

  // Delete Scene
  const handleDeleteScene = useCallback((idx: number) => {
    setProject((prev) => {
      if (prev.scenes.length <= 1) return prev;
      const newScenes = prev.scenes.filter((_, i) => i !== idx);
      return {
        ...prev,
        scenes: newScenes.map((s, i) => ({ ...s, sceneNumber: i + 1 })),
      };
    });
    setSelectedSceneIndex((prev) => Math.max(0, Math.min(prev, project.scenes.length - 2)));
  }, [project.scenes.length]);

  // Duplicate Scene
  const handleDuplicateScene = useCallback((idx: number) => {
    setProject((prev) => {
      const source = prev.scenes[idx];
      if (!source) return prev;
      const copy: Scene = {
        ...source,
        id: `scene-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      };
      const next = [...prev.scenes];
      next.splice(idx + 1, 0, copy);
      return {
        ...prev,
        scenes: next.map((s, i) => ({ ...s, sceneNumber: i + 1 })),
      };
    });
    setSelectedSceneIndex(idx + 1);
  }, []);

  // Reorder Scene Left / Right
  const handleMoveScene = useCallback((idx: number, direction: "left" | "right") => {
    const swapIdx = direction === "left" ? idx - 1 : idx + 1;
    setProject((prev) => {
      if (swapIdx < 0 || swapIdx >= prev.scenes.length) return prev;
      const next = [...prev.scenes];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      return {
        ...prev,
        scenes: next.map((s, i) => ({ ...s, sceneNumber: i + 1 })),
      };
    });
    setSelectedSceneIndex(Math.max(0, swapIdx));
  }, []);

  // Update Scene Duration
  const handleUpdateSceneDuration = useCallback((idx: number, newDuration: number) => {
    setProject((prev) => {
      const newScenes = [...prev.scenes];
      if (newScenes[idx]) {
        newScenes[idx] = { ...newScenes[idx], durationSec: newDuration };
      }
      return { ...prev, scenes: newScenes };
    });
  }, []);

  // Autonomous 1-Click Video Generator (Gemini Flash / Local Engine)
  const handleGenerateAutonomous = async (
    prompt: string,
    durationSec: number,
    presetKey?: string
  ) => {
    setIsGenerating(true);
    setIsPlaying(false);

    try {
      const requestedBangla =
        project.language === "bn" ||
        containsBangla(prompt) ||
        presetKey === "bangla-space-mystery";

      const res = await fetch("/api/gemini/generate-storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          durationSec,
          aspectRatio: project.aspectRatio,
          captionStyle: project.captionStyle,
          language: requestedBangla ? "bn" : "en",
          presetKey,
        }),
      });

      const data = await res.json();
      if (data.success && data.storyboard) {
        const sb = data.storyboard;
        const resolvedCategory = sb.category || "General";
        const isBanglaResult =
          sb.language === "bn" ||
          requestedBangla ||
          containsBangla(sb.title || "") ||
          containsBangla(sb.scenes?.[0]?.narration || "");

        const smartVoice = getRecommendedVoiceProfile(
          resolvedCategory,
          sb.title || "",
          prompt
        );
        const smartBangla = getRecommendedBanglaPreset(
          resolvedCategory,
          sb.title || "",
          prompt
        );
        const availableVoices = audioEngine.getVoices();
        const bestVoice = findBestVoiceForProfile(smartVoice, availableVoices);

        setProject((prev) => ({
          ...prev,
          title: sb.title || prev.title,
          hook: sb.hook || prev.hook,
          targetDurationSec: sb.targetDurationSec || durationSec,
          category: resolvedCategory,
          musicMood: sb.musicMood || prev.musicMood,
          scenes: (sb.scenes || prev.scenes).map((sc: Scene) => ({
            ...sc,
            audioDataUrl: undefined,
            audioDurationSec: undefined,
          })),
          suggestedHashtags: sb.suggestedHashtags || prev.suggestedHashtags,
          seoDescription: sb.seoDescription || prev.seoDescription,
          language: isBanglaResult ? "bn" : "en",
          voiceEngine: isBanglaResult ? "gemini-bangla" : prev.voiceEngine,
          banglaVoice: isBanglaResult ? smartBangla.voice : prev.banglaVoice,
          banglaStyle: isBanglaResult ? smartBangla.stylePrompt : prev.banglaStyle,
          voiceProfileId: smartVoice.id,
          voicePitch: isBanglaResult ? smartBangla.defaultPitch : smartVoice.pitch,
          voiceRate: isBanglaResult ? smartBangla.defaultRate : smartVoice.rate,
          voiceName: bestVoice ? bestVoice.name : prev.voiceName,
        }));
        setCurrentTime(0);
        setSelectedSceneIndex(0);
      }
    } catch (err) {
      console.error("Autonomous generation error:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Add Item to Batch Queue
  const handleAddBatchItem = (topic: string) => {
    const newItem: BatchQueueItem = {
      id: `q-${Date.now()}`,
      topic,
      category: "General",
      durationSec: 30,
      aspectRatio: project.aspectRatio,
      status: "queued",
      progress: 0,
      createdTime: "Just now",
    };
    setBatchQueue((prev) => [newItem, ...prev]);
  };

  // Load from Batch Queue
  const handleLoadBatchItem = (item: BatchQueueItem) => {
    handleGenerateAutonomous(item.topic, item.durationSec);
  };

  // Save & Apply Studio Settings
  const handleSaveSettings = useCallback((next: StudioSettings) => {
    setStudioSettings(next);
    saveStudioSettings(next);
    setProject((prev) => ({
      ...prev,
      language: next.defaultLanguage,
      aspectRatio: next.defaultAspectRatio,
      captionStyle: next.defaultCaptionStyle,
      globalColorGrade: next.defaultColorGrade,
      letterbox: next.defaultLetterbox,
      banglaDialect: next.defaultBanglaDialect,
      voiceEngine: next.defaultVoiceEngine,
      musicVolume: next.defaultMusicVolume,
      voiceVolume: next.defaultVoiceVolume,
      voiceRate: next.defaultVoiceRate,
    }));
  }, []);

  const handleResetSettings = useCallback(() => {
    const defaults = resetStudioSettings();
    setStudioSettings(defaults);
  }, []);

  // Brand Kit & Project Library Handlers
  const handleSaveBrandKit = useCallback((next: BrandKit) => {
    setBrandKit(next);
    saveBrandKit(next);
  }, []);

  const handleAppendOutro = useCallback(() => {
    setProject((prev) => ({
      ...prev,
      scenes: [...prev.scenes, buildOutroScene(brandKit, prev.scenes.length + 1)],
    }));
  }, [brandKit]);

  const handleApplyWatermark = useCallback((text: string) => {
    setStudioSettings((prev) => {
      const updated = { ...prev, watermarkEnabled: true, watermarkText: text };
      saveStudioSettings(updated);
      return updated;
    });
  }, []);

  const handleLoadProject = useCallback((loaded: VideoProject) => {
    setIsPlaying(false);
    setProject(loaded);
    setCurrentTime(0);
    setSelectedSceneIndex(0);
  }, []);

  const handleNewProject = useCallback(() => {
    setIsPlaying(false);
    setProject(createNewProjectTemplate(brandKit));
    setCurrentTime(0);
    setSelectedSceneIndex(0);
    setActiveSection("labs");
  }, [brandKit]);

  const handleLoadSample = useCallback(() => {
    setIsPlaying(false);
    setProject({
      ...ISLAMIC_YUSUF_PATIENCE_SAMPLE_PROJECT,
      id: `islamic-yusuf-sample-${Date.now()}`,
      scenes: ISLAMIC_YUSUF_PATIENCE_SAMPLE_PROJECT.scenes.map((sc) => ({ ...sc })),
    });
    setCurrentTime(0);
    setSelectedSceneIndex(0);
  }, []);

  // Start Video Export via MediaRecorder
  const handleStartExport = async () => {
    setIsPlaying(false);
    exporterRef.current = new VideoExporter();

    setRenderState({
      isRendering: true,
      progress: 0,
      currentScene: 1,
      totalScenes: project.scenes.length,
      statusMessage: "Initializing canvas compositor & audio synthesizer...",
      downloadUrl: null,
      videoBlob: null,
      warnings: [],
    });

    try {
      const result = await exporterRef.current.exportVideo(
        project,
        (p) => {
          setRenderState((prev) => ({
            ...prev,
            progress: p.percent,
            currentScene: p.currentScene,
            totalScenes: p.totalScenes,
            statusMessage: p.status,
          }));
        },
        studioSettings,
        brandKit
      );

      setRenderState({
        isRendering: false,
        progress: 100,
        currentScene: project.scenes.length,
        totalScenes: project.scenes.length,
        statusMessage: "Export Complete! Ready for download.",
        downloadUrl: result.url,
        videoBlob: result.blob,
        warnings: result.warnings,
      });
    } catch (err) {
      console.error("Export error:", err);
      setRenderState((prev) => ({
        ...prev,
        isRendering: false,
        statusMessage: "Export was interrupted.",
      }));
    }
  };

  const handleCancelExport = () => {
    if (exporterRef.current) {
      exporterRef.current.cancel();
    }
    setRenderState((prev) => ({
      ...prev,
      isRendering: false,
      statusMessage: "Export cancelled.",
    }));
  };

  // Snapshot handler (Downloads current frame PNG)
  const handleSnapshot = (dataUrl: string) => {
    const slug =
      (project.title || "AutoStudio_Video")
        .trim()
        .replace(/[^\p{L}\p{N}_-]+/gu, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 40) || "AutoStudio_Video";
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${slug}_snapshot.png`;
    a.click();
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-zinc-950 text-zinc-100 font-sans">
      {/* Top Header with Three-Lines Hamburger Menu */}
      <StudioHeader
        project={project}
        activeMode={activeMode}
        onChangeMode={(mode) => {
          setActiveMode(mode);
          setActiveSection(mode === "pro" ? "editor" : "labs");
        }}
        onChangeAspectRatio={(ratio) => setProject((prev) => ({ ...prev, aspectRatio: ratio }))}
        onOpenMenu={() => setIsNavOpen(true)}
        onOpenCostModal={() => setIsCostModalOpen(true)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onUpdateTitle={(title) => setProject((prev) => ({ ...prev, title }))}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      {/* Three-Lines Slide-Over Studio Drawer */}
      <NavDrawer
        isOpen={isNavOpen}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onClose={() => setIsNavOpen(false)}
        onOpenCostModal={() => setIsCostModalOpen(true)}
        sceneCount={project.scenes.length}
        characterCount={project.characters?.length || 0}
      />

      {/* Main Studio Center Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* Left Control Sidebar */}
        <Sidebar
          project={project}
          activeSection={activeSection}
          onChangeSection={setActiveSection}
          selectedSceneIndex={selectedSceneIndex}
          onSelectScene={setSelectedSceneIndex}
          onUpdateProject={setProject}
          onUpdateScene={handleUpdateScene}
          onAddScene={handleAddScene}
          onDeleteScene={handleDeleteScene}
          onDuplicateScene={handleDuplicateScene}
          onMoveScene={handleMoveScene}
          onGenerateAutonomous={handleGenerateAutonomous}
          onBuildCompleteVideo={handleBuildCompleteVideo}
          onParseScript={handleParseScript}
          pipelineStages={pipelineStages}
          isLabsRunning={isLabsRunning}
          labsError={labsError}
          isGenerating={isGenerating}
          batchQueue={batchQueue}
          onAddBatchItem={handleAddBatchItem}
          onLoadBatchItem={handleLoadBatchItem}
          onOpenCostModal={() => setIsCostModalOpen(true)}
          onOpenExportModal={() => setIsExportModalOpen(true)}
          settings={studioSettings}
          onSaveSettings={handleSaveSettings}
          onResetSettings={handleResetSettings}
          brandKit={brandKit}
          onSaveBrandKit={handleSaveBrandKit}
          onAppendOutro={handleAppendOutro}
          onApplyWatermark={handleApplyWatermark}
          onLoadProject={handleLoadProject}
          onNewProject={handleNewProject}
          onLoadSample={handleLoadSample}
        />

        {/* Video Player Canvas View */}
        <PlayerView
          project={project}
          isPlaying={isPlaying}
          currentTime={currentTime}
          onTogglePlay={handleTogglePlay}
          onSeek={handleSeek}
          onSnapshot={handleSnapshot}
          watermarkEnabled={studioSettings.watermarkEnabled}
          watermarkText={studioSettings.watermarkText}
          brandKit={brandKit}
        />

        <SceneInspector
          scene={project.scenes[selectedSceneIndex]}
          selectedSceneIndex={selectedSceneIndex}
          sceneCount={project.scenes.length}
          onSelectScene={setSelectedSceneIndex}
          onUpdateScene={handleUpdateScene}
        />
      </div>

      {/* Bottom 3-Track Timeline */}
      <Timeline
        project={project}
        currentTime={currentTime}
        onSeek={handleSeek}
        onSelectScene={setSelectedSceneIndex}
        onAddScene={() => handleAddScene()}
        onDeleteScene={handleDeleteScene}
        onUpdateSceneDuration={handleUpdateSceneDuration}
      />

      {/* Cost Comparison Modal */}
      <CostComparisonModal
        isOpen={isCostModalOpen}
        onClose={() => setIsCostModalOpen(false)}
      />

      {/* Video Export Progress & Download Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        renderState={renderState}
        onStartExport={handleStartExport}
        onCancelExport={handleCancelExport}
        project={project}
        settings={studioSettings}
        brandKit={brandKit}
      />
    </div>
  );
}
