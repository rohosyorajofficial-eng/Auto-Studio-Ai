export type AspectRatio = "9:16" | "16:9" | "1:1";

export type StudioSection =
  | "dashboard"
  | "labs"
  | "script"
  | "editor"
  | "voice"
  | "bangla"
  | "scenes"
  | "pipeline"
  | "seo"
  | "batch"
  | "library"
  | "thumbnail"
  | "brand"
  | "cost"
  | "settings";

export type VisualTheme =
  | "cosmos"
  | "cybergrid"
  | "abstractRays"
  | "vintageFilm"
  | "aurora"
  | "deepOcean"
  | "minimalistGeo"
  | "stockPhoto";

export type CameraMotion =
  | "zoomIn"
  | "zoomOut"
  | "panLeft"
  | "panRight"
  | "dramaticPull"
  | "shakeJump"
  | "slowTiltUp"
  | "orbitDrift";

export type ColorGrade =
  | "none"
  | "cinematic"
  | "noir"
  | "warm"
  | "cyber"
  | "moody";

export type VideoTransition =
  | "none"
  | "fade"
  | "zoomFlash"
  | "slideLeft"
  | "slideRight"
  | "glitchCut"
  | "wipeUp"
  | "blurDissolve";

export type VideoFrameStyle =
  | "full"
  | "letterbox"
  | "cinemaScope"
  | "roundedCinema"
  | "polaroid";

export type VoiceTone =
  | "documentary"
  | "suspense"
  | "energetic"
  | "emotional"
  | "calm"
  | "dramatic";

export type OverlayEffect =
  | "filmGrain"
  | "vignette"
  | "glitch"
  | "lightLeaks"
  | "none";

export type SoundEffectType =
  | "whoosh"
  | "impact"
  | "glitch"
  | "sparkle"
  | "ding"
  | "none";

export type MusicMood =
  | "synthwave"
  | "lofi"
  | "suspense"
  | "epic"
  | "upbeat"
  | "ambient"
  | "silent";

export type CaptionStyle =
  | "hormozi"
  | "cinema"
  | "cyber"
  | "pill";

export interface CharacterProfile {
  id: string;
  name: string;
  role: string;
  appearance: string;
  outfit: string;
  emoji: string;
  accentColor: string;
}

export interface SeoPackage {
  titles: string[];
  description: string;
  hashtags: string[];
  hookScore: number;
  hookTip: string;
}

export interface PipelineStage {
  id: "script" | "characters" | "visuals" | "voice" | "captions" | "render";
  label: string;
  labelBn: string;
  status: "idle" | "running" | "done" | "error";
  detail: string;
}

export interface Scene {
  id: string;
  sceneNumber: number;
  durationSec: number;
  narration: string;
  captionHighlightKeywords: string[];
  visualPrompt: string;
  visualTheme: VisualTheme;
  stockSearchTerms?: string[];
  imageUrl?: string;
  videoUrl?: string;
  mediaName?: string;
  mediaType?: "stock" | "video" | "image" | "procedural";
  characterId?: string;
  colorGrade?: ColorGrade;
  letterbox?: boolean;
  transition?: VideoTransition;
  framing?: VideoFrameStyle;
  voiceTone?: VoiceTone;
  directorNote?: string;
  cameraMotion: CameraMotion;
  overlayEffect: OverlayEffect;
  sfx: SoundEffectType;
  calloutTitle?: string;
  calloutStat?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  customAudioUrl?: string;
  customAudioName?: string;
}

export type LanguageCode = "en" | "bn";

export type VoiceEngineMode = "gemini-bangla" | "browser";

export type BanglaDialect = "bn-BD" | "bn-IN";

export type BanglaVoiceId = "Charon" | "Kore" | "Puck" | "Fenrir" | "Zephyr";

export interface BanglaVoicePreset {
  id: string;
  voice: BanglaVoiceId;
  nameBn: string;
  nameEn: string;
  tagline: string;
  recommendedCategory: string;
  stylePrompt: string;
  defaultRate: number;
  defaultPitch: number;
  sampleText: string;
  icon: string;
}

export type VoiceProfileId =
  | "deep-space"
  | "energetic-tech"
  | "viral-storyteller"
  | "stoic-calm"
  | "hype-commercial";

export interface VoiceProfile {
  id: VoiceProfileId;
  name: string;
  tagline: string;
  recommendedCategory: string;
  pitch: number;
  rate: number;
  preferredGender: "male" | "female" | "neutral";
  preferredKeywords: string[];
  sampleText: string;
  badgeColor: string;
  icon: string;
}

export interface VideoProject {
  id: string;
  title: string;
  hook: string;
  targetDurationSec: number;
  category: string;
  musicMood: MusicMood;
  aspectRatio: AspectRatio;
  captionStyle: CaptionStyle;
  language?: LanguageCode;
  voiceEngine?: VoiceEngineMode;
  banglaDialect?: BanglaDialect;
  banglaVoice?: BanglaVoiceId;
  banglaStyle?: string;
  voiceProfileId?: VoiceProfileId;
  voiceName: string;
  voiceRate: number;
  voicePitch: number;
  musicVolume: number;
  voiceVolume: number;
  bgmDucking?: boolean;
  customBgmUrl?: string;
  customBgmName?: string;
  globalColorGrade?: ColorGrade;
  letterbox?: boolean;
  globalFraming?: VideoFrameStyle;
  directorCommand?: string;
  rawScript?: string;
  characters?: CharacterProfile[];
  seo?: SeoPackage;
  scenes: Scene[];
  suggestedHashtags: string[];
  seoDescription: string;
}

export interface BatchQueueItem {
  id: string;
  topic: string;
  category: string;
  durationSec: number;
  aspectRatio: AspectRatio;
  status: "queued" | "generating" | "ready" | "failed";
  progress: number;
  project?: VideoProject;
  createdTime: string;
}

export interface RenderState {
  isRendering: boolean;
  progress: number; // 0 to 100
  currentScene: number;
  totalScenes: number;
  statusMessage: string;
  downloadUrl: string | null;
  videoBlob: Blob | null;
  warnings?: string[];
}

export type ExportQuality = "standard" | "high" | "ultra";

export interface StudioSettings {
  watermarkEnabled: boolean;
  watermarkText: string;
  defaultLanguage: LanguageCode;
  defaultAspectRatio: AspectRatio;
  defaultCaptionStyle: CaptionStyle;
  defaultColorGrade: ColorGrade;
  defaultLetterbox: boolean;
  defaultBanglaDialect: BanglaDialect;
  defaultVoiceEngine: VoiceEngineMode;
  defaultMusicVolume: number;
  defaultVoiceVolume: number;
  defaultVoiceRate: number;
  exportQuality: ExportQuality;
  autoApplySmartVoice: boolean;
}

export type LogoPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export interface BrandKit {
  channelName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  accentColor: string;
  showLogoOverlay: boolean;
  logoPosition: LogoPosition;
  outroTitle: string;
  outroSubtitle: string;
  outroNarration: string;
  outroDurationSec: number;
  autoAppendOutro: boolean;
}

export interface SavedProjectEntry {
  id: string;
  title: string;
  category: string;
  aspectRatio: AspectRatio;
  language: LanguageCode;
  sceneCount: number;
  durationSec: number;
  updatedAt: string;
  project: VideoProject;
}
