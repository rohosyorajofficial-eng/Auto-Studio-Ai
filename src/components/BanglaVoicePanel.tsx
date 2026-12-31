import React, { useState, useRef } from "react";
import {
  Sparkles,
  Play,
  Square,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Volume2,
  Wand2,
} from "lucide-react";
import {
  BanglaDialect,
  BanglaVoiceId,
  Scene,
  VideoProject,
  VoiceEngineMode,
} from "../types/studio";
import {
  BANGLA_SAMPLE_SCRIPTS,
  BANGLA_VOICE_PRESETS,
  BanglaTtsRateLimitError,
  generateBanglaSpeech,
  getRecommendedBanglaPreset,
  getVoiceToneStylePrompt,
} from "../services/banglaVoice";
import { audioEngine } from "../services/audioEngine";

interface BanglaVoicePanelProps {
  project: VideoProject;
  selectedSceneIndex: number;
  onUpdateProject: (updater: (prev: VideoProject) => VideoProject) => void;
  onUpdateScene: (idx: number, updated: Partial<Scene>) => void;
}

export const BanglaVoicePanel: React.FC<BanglaVoicePanelProps> = ({
  project,
  selectedSceneIndex,
  onUpdateProject,
  onUpdateScene,
}) => {
  const currentScene = project.scenes[selectedSceneIndex] || project.scenes[0];
  const dialect: BanglaDialect = project.banglaDialect || "bn-BD";
  const voice: BanglaVoiceId = project.banglaVoice || "Charon";
  const engine: VoiceEngineMode = project.voiceEngine || "gemini-bangla";

  const recommended = getRecommendedBanglaPreset(
    project.category,
    project.title,
    currentScene?.narration
  );

  const [scriptText, setScriptText] = useState(
    currentScene?.narration && /[\u0980-\u09FF]/.test(currentScene.narration)
      ? currentScene.narration
      : BANGLA_SAMPLE_SCRIPTS[0].text
  );
  const [customStyle, setCustomStyle] = useState(
    project.banglaStyle || recommended.stylePrompt
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [isBatchGenerating, setIsBatchGenerating] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const [previewDuration, setPreviewDuration] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    audioEngine.stopSpeech();
    setIsPlayingPreview(false);
  };

  const playUrl = (url: string) => {
    stopPreview();
    const audio = new Audio(url);
    audio.playbackRate = Math.max(0.75, Math.min(1.5, project.voiceRate || 1));
    audio.volume = Math.max(0, Math.min(1, project.voiceVolume ?? 1));
    audio.onended = () => setIsPlayingPreview(false);
    audio.onerror = () => setIsPlayingPreview(false);
    audioRef.current = audio;
    setIsPlayingPreview(true);
    audio.play().catch(() => setIsPlayingPreview(false));
  };

  const handleGenerate = async () => {
    const clean = scriptText.trim();
    if (!clean) {
      setErrorMessage("দয়া করে কিছু বাংলা লেখা লিখুন।");
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);

    if (engine === "browser") {
      stopPreview();
      setIsPlayingPreview(true);
      audioEngine.speak(
        clean,
        project.voiceName,
        project.voiceRate,
        project.voicePitch,
        undefined,
        () => setIsPlayingPreview(false),
        dialect
      );
      setStatusMessage("Playing via browser Bengali voice.");
      return;
    }

    setIsGenerating(true);
    try {
      const res = await generateBanglaSpeech({
        text: clean,
        voice,
        dialect,
        style: customStyle,
      });
      setPreviewAudioUrl(res.dataUrl);
      setPreviewDuration(res.durationSec);
      setStatusMessage(
        res.cached
          ? `Loaded cached ${res.voice} audio (~${res.durationSec.toFixed(1)}s)`
          : `Generated ${res.voice} neural audio (~${res.durationSec.toFixed(1)}s)`
      );
      playUrl(res.dataUrl);
    } catch (err) {
      if (err instanceof BanglaTtsRateLimitError) {
        setStatusMessage(
          "ফ্রি নিউরাল ভয়েসের আজকের কোটা (১০টি/দিন) শেষ — ব্রাউজার বাংলা ভয়েসে চালানো হচ্ছে।"
        );
        audioEngine.speak(
          clean,
          project.voiceName,
          project.voiceRate || 1.0,
          project.voicePitch || 1.0,
          undefined,
          undefined,
          dialect
        );
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : "Bangla voice generation failed."
        );
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyToCurrentScene = () => {
    if (!currentScene) return;
    onUpdateScene(selectedSceneIndex, {
      narration: scriptText.trim() || currentScene.narration,
      audioDataUrl: previewAudioUrl || currentScene.audioDataUrl,
      audioDurationSec: previewDuration || currentScene.audioDurationSec,
      durationSec: previewDuration
        ? Math.max(currentScene.durationSec, Math.ceil(previewDuration + 0.5))
        : currentScene.durationSec,
    });
    onUpdateProject((prev) => ({
      ...prev,
      language: "bn",
      voiceEngine: engine,
      banglaDialect: dialect,
      banglaVoice: voice,
      banglaStyle: customStyle,
    }));
    setStatusMessage(`Applied to Scene ${selectedSceneIndex + 1}!`);
  };

  const handleDownloadWav = () => {
    if (!previewAudioUrl) return;
    const a = document.createElement("a");
    a.href = previewAudioUrl;
    a.download = `bangla_voice_${voice}_${dialect}.wav`;
    a.click();
  };

  const handleVoiceAllScenes = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsBatchGenerating(true);
    let done = 0;

    try {
      for (let i = 0; i < project.scenes.length; i++) {
        const sc = project.scenes[i];
        setStatusMessage(
          `Generating Scene ${i + 1} of ${project.scenes.length}...`
        );
        const res = await generateBanglaSpeech({
          text: sc.narration,
          voice,
          dialect,
          style: getVoiceToneStylePrompt(sc.voiceTone, customStyle),
        });
        onUpdateScene(i, {
          audioDataUrl: res.dataUrl,
          audioDurationSec: res.durationSec,
          durationSec: Math.max(sc.durationSec, Math.ceil(res.durationSec + 0.5)),
        });
        done++;
      }
      onUpdateProject((prev) => ({
        ...prev,
        language: "bn",
        voiceEngine: "gemini-bangla",
        banglaDialect: dialect,
        banglaVoice: voice,
        banglaStyle: customStyle,
      }));
      setStatusMessage(`All ${done} scenes voiced with ${voice}!`);
    } catch (err) {
      if (err instanceof BanglaTtsRateLimitError) {
        setStatusMessage(
          done > 0
            ? `${done}টি সিনে নিউরাল ভয়েস যুক্ত হয়েছে; বাকিগুলোর জন্য ব্রাউজার বাংলা ভয়েস ব্যবহার হবে।`
            : "ফ্রি নিউরাল ভয়েসের আজকের কোটা (১০টি/দিন) শেষ — এখন ব্রাউজার বাংলা ভয়েস অটো ব্যবহার হবে।"
        );
      } else {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Batch Bangla voice generation failed."
        );
      }
    } finally {
      setIsBatchGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Banner Header */}
      <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-indigo-500/15 border border-emerald-500/30">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              Bangla Voice Engine
            </h3>
          </div>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            বাংলা TTS
          </span>
        </div>
        <p className="text-[11px] text-zinc-300/90 leading-relaxed">
          Natural AI voiceovers for Bangladesh &amp; West Bengal Bengali scripts,
          synced directly into preview and video export.
        </p>
      </div>

      {/* Engine & Dialect Controls */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
            Voice Engine
          </label>
          <div className="flex p-1 rounded-lg bg-zinc-900 border border-zinc-800">
            <button
              onClick={() =>
                onUpdateProject((p) => ({ ...p, voiceEngine: "gemini-bangla" }))
              }
              className={`flex-1 py-1.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
                engine === "gemini-bangla"
                  ? "bg-emerald-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Neural AI
            </button>
            <button
              onClick={() =>
                onUpdateProject((p) => ({ ...p, voiceEngine: "browser" }))
              }
              className={`flex-1 py-1.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
                engine === "browser"
                  ? "bg-zinc-700 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Browser
            </button>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
            Dialect
          </label>
          <div className="flex p-1 rounded-lg bg-zinc-900 border border-zinc-800">
            <button
              onClick={() =>
                onUpdateProject((p) => ({ ...p, banglaDialect: "bn-BD" }))
              }
              className={`flex-1 py-1.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
                dialect === "bn-BD"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              বাংলাদেশ
            </button>
            <button
              onClick={() =>
                onUpdateProject((p) => ({ ...p, banglaDialect: "bn-IN" }))
              }
              className={`flex-1 py-1.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
                dialect === "bn-IN"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              পশ্চিমবঙ্গ
            </button>
          </div>
        </div>
      </div>

      {/* Bangla Script Input */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Bangla Script
          </label>
          <button
            onClick={() => {
              if (currentScene?.narration) setScriptText(currentScene.narration);
            }}
            className="text-[10px] text-indigo-400 hover:text-indigo-300 cursor-pointer"
          >
            Load Scene {selectedSceneIndex + 1}
          </button>
        </div>
        <textarea
          value={scriptText}
          onChange={(e) => setScriptText(e.target.value)}
          rows={3}
          placeholder="এখানে বাংলা স্ক্রিপ্ট লিখুন..."
          className="w-full rounded-xl bg-zinc-900 border border-zinc-700/80 focus:border-emerald-500 outline-none p-3 text-sm text-white leading-relaxed resize-none"
          style={{
            fontFamily:
              "'Hind Siliguri', 'Noto Sans Bengali', sans-serif",
          }}
        />
        <div className="flex flex-wrap gap-1.5 mt-2">
          {BANGLA_SAMPLE_SCRIPTS.map((sample) => (
            <button
              key={sample.label}
              onClick={() => setScriptText(sample.text)}
              className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300 transition-colors cursor-pointer"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      {/* Voice Personas */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Bangla Voice Persona
          </label>
          <span className="text-[10px] text-emerald-400">
            Best match: {recommended.nameEn}
          </span>
        </div>
        <div className="space-y-2">
          {BANGLA_VOICE_PRESETS.map((preset) => {
            const isActive = voice === preset.voice;
            const isRec = recommended.id === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => {
                  onUpdateProject((p) => ({
                    ...p,
                    banglaVoice: preset.voice,
                    banglaStyle: preset.stylePrompt,
                    voiceRate: preset.defaultRate,
                    voicePitch: preset.defaultPitch,
                    language: "bn",
                  }));
                  setCustomStyle(preset.stylePrompt);
                }}
                className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isActive
                    ? "bg-emerald-500/15 border-emerald-500/60 shadow-sm"
                    : "bg-zinc-900/80 border-zinc-800 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{preset.icon}</span>
                    <div>
                      <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <span>{preset.nameBn}</span>
                        <span className="text-[10px] text-zinc-400 font-normal">
                          ({preset.nameEn})
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        {preset.tagline}
                      </div>
                    </div>
                  </div>
                  {isRec && (
                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                      Smart
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Delivery Style & Speed */}
      <div className="space-y-3 p-3 rounded-xl bg-zinc-900/70 border border-zinc-800">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
            Delivery Style Prompt
          </label>
          <input
            type="text"
            value={customStyle}
            onChange={(e) => {
              setCustomStyle(e.target.value);
              onUpdateProject((p) => ({ ...p, banglaStyle: e.target.value }));
            }}
            className="w-full rounded-lg bg-zinc-950 border border-zinc-700/80 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-emerald-500"
            placeholder="e.g. Warm, suspenseful documentary narrator"
          />
        </div>
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-zinc-400">Speed</span>
            <span className="font-mono text-zinc-200">
              {(project.voiceRate || 1).toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min={0.75}
            max={1.35}
            step={0.05}
            value={project.voiceRate || 1}
            onChange={(e) =>
              onUpdateProject((p) => ({
                ...p,
                voiceRate: parseFloat(e.target.value),
              }))
            }
            className="w-full accent-emerald-500"
          />
        </div>
      </div>

      {/* Generate Action */}
      <div className="space-y-2">
        <button
          onClick={handleGenerate}
          disabled={isGenerating || isBatchGenerating}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating Bangla Voice...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Generate &amp; Preview Voice
            </>
          )}
        </button>

        {previewAudioUrl && (
          <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-700/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  isPlayingPreview ? stopPreview() : playUrl(previewAudioUrl)
                }
                className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                title={isPlayingPreview ? "Stop" : "Play"}
              >
                {isPlayingPreview ? (
                  <Square className="w-3.5 h-3.5 fill-white" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-white" />
                )}
              </button>
              <div className="text-[11px]">
                <div className="font-semibold text-white">{voice}</div>
                <div className="text-zinc-400">
                  ~{previewDuration.toFixed(1)}s • WAV
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleApplyToCurrentScene}
                className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-medium cursor-pointer"
              >
                Use on S{selectedSceneIndex + 1}
              </button>
              <button
                onClick={handleDownloadWav}
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                title="Download WAV"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <button
          onClick={handleVoiceAllScenes}
          disabled={isGenerating || isBatchGenerating}
          className="w-full py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs font-medium flex items-center justify-center gap-2 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {isBatchGenerating ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Voicing All Scenes...
            </>
          ) : (
            <>
              <Wand2 className="w-3.5 h-3.5 text-emerald-400" />
              Voice All {project.scenes.length} Video Scenes
            </>
          )}
        </button>
      </div>

      {/* Feedback */}
      {statusMessage && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
