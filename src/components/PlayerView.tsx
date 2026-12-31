import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Camera,
  Layers,
  Sparkles,
} from "lucide-react";
import { BrandKit, VideoProject } from "../types/studio";
import { audioEngine } from "../services/audioEngine";
import {
  getCanvasDimensions,
  preloadImage,
  preloadVideo,
  renderStudioFrame,
} from "../services/visualEngine";
import {
  containsBangla,
  generateBanglaSpeech,
  getVoiceToneRate,
  getVoiceToneStylePrompt,
} from "../services/banglaVoice";

interface PlayerViewProps {
  project: VideoProject;
  isPlaying: boolean;
  currentTime: number;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onSnapshot: (dataUrl: string) => void;
  watermarkEnabled?: boolean;
  watermarkText?: string;
  brandKit?: BrandKit;
}

export const PlayerView: React.FC<PlayerViewProps> = ({
  project,
  isPlaying,
  currentTime,
  onTogglePlay,
  onSeek,
  onSnapshot,
  watermarkEnabled = true,
  watermarkText = "AutoStudio AI",
  brandKit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState(0);

  const totalDuration = Math.max(
    1,
    project.scenes.reduce((acc, s) => acc + s.durationSec, 0)
  );

  // Determine current active scene based on currentTime
  let accumulatedTime = 0;
  let currentSceneIndex = 0;
  let sceneProgress = 0;

  for (let i = 0; i < project.scenes.length; i++) {
    const s = project.scenes[i];
    if (currentTime >= accumulatedTime && currentTime <= accumulatedTime + s.durationSec) {
      currentSceneIndex = i;
      sceneProgress = (currentTime - accumulatedTime) / s.durationSec;
      break;
    }
    accumulatedTime += s.durationSec;
  }

  // Preload images, imported video clips, and optional brand logo
  useEffect(() => {
    project.scenes.forEach((scene) => {
      if (scene.videoUrl) {
        preloadVideo(scene.videoUrl).catch(() => {});
      }
      if (scene.imageUrl) {
        preloadImage(scene.imageUrl).catch(() => {});
      }
    });
    if (brandKit?.logoUrl) {
      preloadImage(brandKit.logoUrl).catch(() => {});
    }
  }, [project.scenes, brandKit?.logoUrl]);

  // Audio synchronization when playing changes or scene changes
  const lastSceneRef = useRef<number>(-1);
  const usingNeuralAudioRef = useRef<boolean>(false);

  useEffect(() => {
    let cancelled = false;

    if (isPlaying) {
      audioEngine.setDuckingEnabled(project.bgmDucking !== false);
      audioEngine.setMusicVolume(isMuted ? 0 : project.musicVolume);
      if (project.customBgmUrl) {
        audioEngine.startCustomMusic(project.customBgmUrl).then((ok) => {
          if (!ok && !cancelled) audioEngine.startMusic(project.musicMood);
        });
      } else {
        audioEngine.startMusic(project.musicMood);
      }

      const currentScene = project.scenes[currentSceneIndex];
      if (currentScene && lastSceneRef.current !== currentSceneIndex) {
        lastSceneRef.current = currentSceneIndex;
        if (!isMuted && currentScene.sfx && currentScene.sfx !== "none") {
          audioEngine.playSFX(currentScene.sfx);
        }

        const words = currentScene.narration.trim().split(/\s+/);
        setActiveWordIdx(0);
        usingNeuralAudioRef.current = false;

        if (!isMuted) {
          const isBanglaScene =
            project.language === "bn" || containsBangla(currentScene.narration);
          const useGeminiBangla =
            isBanglaScene && (project.voiceEngine || "gemini-bangla") === "gemini-bangla";

          const speakWithBrowserFallback = () => {
            if (cancelled) return;
            audioEngine.speak(
              currentScene.narration,
              project.voiceName,
              project.voiceRate,
              project.voicePitch,
              (_charIdx, spokenWord) => {
                const cleanSpoken = spokenWord
                  .toLowerCase()
                  .replace(/[^\p{L}\p{N}]/gu, "");
                if (!cleanSpoken) return;
                const idx = words.findIndex((w) =>
                  w.toLowerCase().includes(cleanSpoken)
                );
                if (idx !== -1) setActiveWordIdx(idx);
              },
              undefined,
              isBanglaScene ? project.banglaDialect || "bn-BD" : undefined
            );
          };

          const sceneVoiceRate = getVoiceToneRate(
            project.voiceRate,
            currentScene.voiceTone
          );
          const sceneStylePrompt = getVoiceToneStylePrompt(
            currentScene.voiceTone,
            project.banglaStyle
          );

          const uploadedOrNeuralUrl =
            currentScene.customAudioUrl || currentScene.audioDataUrl;

          if (uploadedOrNeuralUrl) {
            usingNeuralAudioRef.current = true;
            audioEngine
              .playAudioUrl(
                uploadedOrNeuralUrl,
                currentScene.customAudioUrl ? 1.0 : sceneVoiceRate,
                project.voiceVolume ?? 1.0,
                (progress) => {
                  if (!cancelled && words.length > 0) {
                    setActiveWordIdx(
                      Math.min(words.length - 1, Math.floor(progress * words.length))
                    );
                  }
                }
              )
              .catch(() => {
                usingNeuralAudioRef.current = false;
                speakWithBrowserFallback();
              });
          } else if (useGeminiBangla) {
            usingNeuralAudioRef.current = true;
            generateBanglaSpeech({
              text: currentScene.narration,
              voice: project.banglaVoice || "Charon",
              dialect: project.banglaDialect || "bn-BD",
              style: sceneStylePrompt,
            })
              .then((res) => {
                if (cancelled) return;
                return audioEngine.playAudioUrl(
                  res.dataUrl,
                  sceneVoiceRate,
                  project.voiceVolume ?? 1.0,
                  (progress) => {
                    if (!cancelled && words.length > 0) {
                      setActiveWordIdx(
                        Math.min(words.length - 1, Math.floor(progress * words.length))
                      );
                    }
                  }
                );
              })
              .catch(() => {
                usingNeuralAudioRef.current = false;
                speakWithBrowserFallback();
              });
          } else {
            speakWithBrowserFallback();
          }
        }
      }
    } else {
      audioEngine.stopMusic();
      audioEngine.stopSpeech();
      lastSceneRef.current = -1;
      usingNeuralAudioRef.current = false;
    }

    return () => {
      cancelled = true;
      audioEngine.stopMusic();
      audioEngine.stopSpeech();
    };
  }, [
    isPlaying,
    currentSceneIndex,
    isMuted,
    project.musicMood,
    project.language,
    project.voiceEngine,
    project.banglaVoice,
    project.banglaDialect,
    project.banglaStyle,
    project.voiceName,
    project.voiceRate,
    project.voicePitch,
    project.musicVolume,
    project.voiceVolume,
    project.bgmDucking,
    project.customBgmUrl,
  ]);

  // Render loop to canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { width, height } = getCanvasDimensions(project.aspectRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scene = project.scenes[currentSceneIndex] || project.scenes[0];
    if (!scene) return;

    const words = scene.narration.trim().split(/\s+/);
    const computedWordIdx = isPlaying
      ? activeWordIdx
      : Math.min(words.length - 1, Math.floor(sceneProgress * words.length));

    const sceneCharacter = scene.characterId
      ? project.characters?.find((c) => c.id === scene.characterId)
      : undefined;

    renderStudioFrame({
      ctx,
      width,
      height,
      scene,
      sceneProgress,
      activeWordIndex: computedWordIdx,
      captionStyle: project.captionStyle,
      elapsedTimeSec: currentTime,
      character: sceneCharacter,
      colorGrade: project.globalColorGrade || "none",
      letterbox: Boolean(project.letterbox),
      framing: project.globalFraming,
      isPlaying,
      watermarkEnabled,
      watermarkText,
      brandLogoUrl: brandKit?.showLogoOverlay ? brandKit.logoUrl : undefined,
      brandLogoPosition: brandKit?.logoPosition,
      brandAccentColor: brandKit?.accentColor,
    });
  }, [project, currentSceneIndex, sceneProgress, activeWordIdx, currentTime, isPlaying, watermarkEnabled, watermarkText, brandKit]);

  // Take Snapshot
  const handleSnapshotClick = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    onSnapshot(dataUrl);
  }, [onSnapshot]);

  // Fullscreen
  const handleFullscreen = () => {
    if (containerRef.current) {
      if (!document.fullscreenElement) {
        containerRef.current.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  const currentScene = project.scenes[currentSceneIndex] || project.scenes[0];

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 flex flex-col items-center justify-center p-4 md:p-6 bg-zinc-950 overflow-hidden select-none"
    >
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none absolute w-[420px] h-[420px] rounded-full bg-indigo-600/10 blur-[110px]" />

      {/* Main Video Viewport Frame */}
      <div className="relative flex flex-col items-center max-h-full max-w-full z-10">
        {/* Aspect Ratio Box Wrapper */}
        <div
          className={`group relative rounded-2xl overflow-hidden shadow-2xl shadow-black/80 ring-1 ring-zinc-700/60 bg-black flex items-center justify-center ${
            project.aspectRatio === "9:16"
              ? "h-[50vh] sm:h-[54vh] md:h-[56vh] aspect-[9/16]"
              : project.aspectRatio === "1:1"
              ? "h-[46vh] sm:h-[50vh] aspect-square"
              : "w-full max-w-[660px] aspect-[16/9]"
          }`}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full object-contain cursor-pointer"
            onClick={onTogglePlay}
          />

          {/* Top Info Overlays */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur border border-white/10 text-[10px] font-semibold text-white">
              <Layers className="w-3 h-3 text-indigo-400" />
              Scene {currentSceneIndex + 1}/{project.scenes.length}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur border border-white/10 text-[10px] font-semibold text-zinc-200 uppercase">
              <Sparkles className="w-3 h-3 text-purple-400" />
              {project.aspectRatio} • {project.captionStyle}
            </span>
          </div>

          {/* Center Play Overlay when Paused */}
          {!isPlaying && (
            <button
              onClick={onTogglePlay}
              className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/35 transition-colors cursor-pointer"
              aria-label="Play video"
            >
              <div className="h-14 w-14 rounded-full bg-white/95 text-zinc-950 flex items-center justify-center shadow-2xl transition-transform hover:scale-105">
                <Play className="w-6 h-6 fill-zinc-950 translate-x-0.5" />
              </div>
            </button>
          )}

          {/* Bottom Scrim Controls */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent pt-8 pb-3 px-3 flex items-center justify-between gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex items-center gap-1.5">
              <button
                onClick={onTogglePlay}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                title={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-white" />
                )}
              </button>
              <button
                onClick={() => onSeek(0)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Restart"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] text-zinc-200 px-1.5">
                {formatTime(currentTime)} / {formatTime(totalDuration)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? (
                  <VolumeX className="w-3.5 h-3.5 text-red-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={handleSnapshotClick}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Save Cover PNG"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleFullscreen}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Fullscreen"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Active Narration Pill */}
        {currentScene?.narration && (
          <div className="mt-3 max-w-xl px-4 py-1.5 rounded-full bg-zinc-900/90 border border-zinc-800 text-[11px] text-zinc-300 text-center truncate">
            {currentScene.narration}
          </div>
        )}
      </div>
    </div>
  );
};
