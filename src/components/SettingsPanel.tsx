import React, { useEffect, useState } from "react";
import {
  Settings,
  Save,
  RotateCcw,
  CheckCircle2,
  Film,
  Volume2,
  Type,
  ShieldCheck,
  SlidersHorizontal,
  KeyRound,
  Eye,
  EyeOff,
  Trash2,
} from "lucide-react";
import {
  AspectRatio,
  BanglaDialect,
  CaptionStyle,
  ColorGrade,
  ExportQuality,
  StudioSettings,
  VoiceEngineMode,
} from "../types/studio";

interface SettingsPanelProps {
  settings: StudioSettings;
  onSaveSettings: (next: StudioSettings) => void;
  onResetSettings: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onSaveSettings,
  onResetSettings,
}) => {
  const [draft, setDraft] = useState<StudioSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean | null>(null);
  const [apiKeyBusy, setApiKeyBusy] = useState(false);
  const [apiKeyError, setApiKeyError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not check the API connection.");
        return response.json();
      })
      .then((health: { hasApiKey?: boolean }) => {
        if (active) setApiKeyConfigured(Boolean(health.hasApiKey));
      })
      .catch(() => {
        if (active) setApiKeyError("Could not check the server connection.");
      });
    return () => {
      active = false;
    };
  }, []);

  const saveApiKey = async () => {
    setApiKeyBusy(true);
    setApiKeyError("");
    try {
      const response = await fetch("/api/settings/gemini-key", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: apiKeyDraft }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not save the API key.");
      }
      setApiKeyDraft("");
      setShowApiKey(false);
      setApiKeyConfigured(true);
    } catch (error) {
      setApiKeyError(error instanceof Error ? error.message : "Could not save the API key.");
    } finally {
      setApiKeyBusy(false);
    }
  };

  const removeApiKey = async () => {
    setApiKeyBusy(true);
    setApiKeyError("");
    try {
      const response = await fetch("/api/settings/gemini-key", { method: "DELETE" });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not remove the API key.");
      }
      setApiKeyConfigured(false);
      setApiKeyDraft("");
    } catch (error) {
      setApiKeyError(error instanceof Error ? error.message : "Could not remove the API key.");
    } finally {
      setApiKeyBusy(false);
    }
  };

  const update = <K extends keyof StudioSettings>(
    key: K,
    value: StudioSettings[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setSavedNotice(false);
  };

  const handleSave = () => {
    onSaveSettings(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleReset = () => {
    onResetSettings();
    setDraft({
      watermarkEnabled: true,
      watermarkText: "AutoStudio AI",
      defaultLanguage: "en",
      defaultAspectRatio: "9:16",
      defaultCaptionStyle: "hormozi",
      defaultColorGrade: "cinematic",
      defaultLetterbox: false,
      defaultBanglaDialect: "bn-BD",
      defaultVoiceEngine: "gemini-bangla",
      defaultMusicVolume: 0.22,
      defaultVoiceVolume: 1.0,
      defaultVoiceRate: 1.0,
      exportQuality: "high",
      autoApplySmartVoice: true,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Settings className="w-4 h-4 text-indigo-400" />
          Studio Settings
        </div>
        <p className="text-[11px] text-zinc-400 mt-1">
          Save your default watermark, video style, voice, audio, and export
          preferences right in this studio.
        </p>
      </div>

      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
          <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
          Gemini API Key
        </div>
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Paste your Google Gemini API key here. It is sent only to this
          app&apos;s local server and saved in the private, git-ignored{" "}
          <code className="text-zinc-300">.env</code> file; it is never stored
          in browser storage.
        </p>
        <div className="flex items-center gap-2 text-[10px]">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span className={apiKeyConfigured ? "text-emerald-300" : "text-zinc-400"}>
            {apiKeyConfigured === null
              ? "Checking connection…"
              : apiKeyConfigured
                ? "Gemini key is configured"
                : "No Gemini key configured"}
          </span>
        </div>
        <div className="relative">
          <input
            type={showApiKey ? "text" : "password"}
            value={apiKeyDraft}
            onChange={(event) => setApiKeyDraft(event.target.value)}
            placeholder="Paste Gemini API key"
            autoComplete="new-password"
            spellCheck={false}
            aria-label="Gemini API key"
            className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2.5 py-2 pr-9 text-xs text-white outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => setShowApiKey((visible) => !visible)}
            aria-label={showApiKey ? "Hide API key" : "Show API key"}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
          >
            {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={saveApiKey}
            disabled={apiKeyBusy || !apiKeyDraft.trim()}
            className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            {apiKeyBusy ? "Saving…" : "Save API Key"}
          </button>
          {apiKeyConfigured && (
            <button
              type="button"
              onClick={removeApiKey}
              disabled={apiKeyBusy}
              className="px-3 py-2 rounded-lg border border-red-500/40 text-red-300 hover:bg-red-500/10 disabled:opacity-50 text-[11px] font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {apiKeyError && (
          <p role="alert" className="text-[11px] text-red-300">{apiKeyError}</p>
        )}
      </div>

      {/* Brand & Watermark */}
      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
          <Type className="w-3.5 h-3.5 text-fuchsia-400" />
          Brand &amp; Watermark
        </div>

        <label className="flex items-center justify-between text-xs cursor-pointer">
          <span className="text-zinc-300">Show Corner Watermark</span>
          <input
            type="checkbox"
            checked={draft.watermarkEnabled}
            onChange={(e) => update("watermarkEnabled", e.target.checked)}
            className="accent-indigo-500"
          />
        </label>

        {draft.watermarkEnabled && (
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Watermark Text / Channel Name
            </label>
            <input
              type="text"
              value={draft.watermarkText}
              onChange={(e) => update("watermarkText", e.target.value)}
              placeholder="@YourChannel"
              maxLength={40}
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2.5 py-1.5 text-xs text-white outline-none focus:border-indigo-500"
            />
          </div>
        )}
      </div>

      {/* Video Defaults */}
      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
          <Film className="w-3.5 h-3.5 text-cyan-400" />
          Video Defaults
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Language
            </label>
            <select
              value={draft.defaultLanguage}
              onChange={(e) =>
                update("defaultLanguage", e.target.value as "en" | "bn")
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="en">English</option>
              <option value="bn">বাংলা (Bangla)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Aspect Ratio
            </label>
            <select
              value={draft.defaultAspectRatio}
              onChange={(e) =>
                update("defaultAspectRatio", e.target.value as AspectRatio)
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="9:16">9:16 (Shorts/Reels)</option>
              <option value="16:9">16:9 (YouTube)</option>
              <option value="1:1">1:1 (Square)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Caption Style
            </label>
            <select
              value={draft.defaultCaptionStyle}
              onChange={(e) =>
                update("defaultCaptionStyle", e.target.value as CaptionStyle)
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="hormozi">Hormozi Bold</option>
              <option value="cinema">Cinema Sub</option>
              <option value="cyber">Cyber Glow</option>
              <option value="pill">Modern Pill</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Color Grade
            </label>
            <select
              value={draft.defaultColorGrade}
              onChange={(e) =>
                update("defaultColorGrade", e.target.value as ColorGrade)
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="cinematic">Cinematic</option>
              <option value="noir">Noir B&amp;W</option>
              <option value="warm">Warm Film</option>
              <option value="cyber">Cyber Neon</option>
              <option value="moody">Moody Dark</option>
              <option value="none">Original</option>
            </select>
          </div>
        </div>

        <label className="flex items-center justify-between text-xs cursor-pointer">
          <span className="text-zinc-300">Default Cinema Letterbox</span>
          <input
            type="checkbox"
            checked={draft.defaultLetterbox}
            onChange={(e) => update("defaultLetterbox", e.target.checked)}
            className="accent-cyan-500"
          />
        </label>
      </div>

      {/* Voice & Audio Defaults */}
      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
          <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
          Voice &amp; Audio Defaults
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Bangla Dialect
            </label>
            <select
              value={draft.defaultBanglaDialect}
              onChange={(e) =>
                update("defaultBanglaDialect", e.target.value as BanglaDialect)
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="bn-BD">বাংলাদেশ (bn-BD)</option>
              <option value="bn-IN">পশ্চিমবঙ্গ (bn-IN)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
              Voice Engine
            </label>
            <select
              value={draft.defaultVoiceEngine}
              onChange={(e) =>
                update("defaultVoiceEngine", e.target.value as VoiceEngineMode)
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="gemini-bangla">Neural AI</option>
              <option value="browser">Browser TTS</option>
            </select>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-zinc-400">Default Speech Rate</span>
            <span className="font-mono text-zinc-200">
              {draft.defaultVoiceRate.toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min={0.75}
            max={1.35}
            step={0.05}
            value={draft.defaultVoiceRate}
            onChange={(e) =>
              update("defaultVoiceRate", parseFloat(e.target.value))
            }
            className="w-full accent-emerald-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-zinc-400">Default Music Volume</span>
            <span className="font-mono text-zinc-200">
              {Math.round(draft.defaultMusicVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={0.6}
            step={0.02}
            value={draft.defaultMusicVolume}
            onChange={(e) =>
              update("defaultMusicVolume", parseFloat(e.target.value))
            }
            className="w-full accent-indigo-500"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-zinc-400">Default Voice Volume</span>
            <span className="font-mono text-zinc-200">
              {Math.round(draft.defaultVoiceVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.2}
            max={1.0}
            step={0.05}
            value={draft.defaultVoiceVolume}
            onChange={(e) =>
              update("defaultVoiceVolume", parseFloat(e.target.value))
            }
            className="w-full accent-emerald-500"
          />
        </div>

        <label className="flex items-center justify-between text-xs cursor-pointer">
          <span className="text-zinc-300">Auto-match Smart Voice</span>
          <input
            type="checkbox"
            checked={draft.autoApplySmartVoice}
            onChange={(e) => update("autoApplySmartVoice", e.target.checked)}
            className="accent-indigo-500"
          />
        </label>
      </div>

      {/* Export Quality */}
      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
          Export Quality
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: "standard", label: "Standard", sub: "4 Mbps" },
              { id: "high", label: "High", sub: "8 Mbps" },
              { id: "ultra", label: "Ultra", sub: "12 Mbps" },
            ] as { id: ExportQuality; label: string; sub: string }[]
          ).map((q) => (
            <button
              key={q.id}
              onClick={() => update("exportQuality", q.id)}
              className={`py-2 px-1 rounded-lg border text-center cursor-pointer transition-all ${
                draft.exportQuality === q.id
                  ? "bg-amber-500/20 border-amber-500/60 text-white"
                  : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <div className="text-[11px] font-semibold">{q.label}</div>
              <div className="text-[9px] text-zinc-400">{q.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={handleSave}
          className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          Save Settings
        </button>
        <button
          onClick={handleReset}
          className="px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-medium flex items-center gap-1 cursor-pointer"
          title="Reset defaults"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Studio settings saved &amp; applied to your project!</span>
        </div>
      )}
    </div>
  );
};
