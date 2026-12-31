import { ExportQuality, StudioSettings } from "../types/studio";

const STORAGE_KEY = "autostudio_settings_v1";

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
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
};

export function loadStudioSettings(): StudioSettings {
  if (typeof window === "undefined") return DEFAULT_STUDIO_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STUDIO_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_STUDIO_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_STUDIO_SETTINGS;
  }
}

export function saveStudioSettings(settings: StudioSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetStudioSettings(): StudioSettings {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return DEFAULT_STUDIO_SETTINGS;
}

export function getExportBitrate(quality: ExportQuality): number {
  switch (quality) {
    case "standard":
      return 4_000_000;
    case "ultra":
      return 12_000_000;
    case "high":
    default:
      return 8_000_000;
  }
}
