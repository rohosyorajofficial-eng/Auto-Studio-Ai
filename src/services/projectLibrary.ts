import { BrandKit, SavedProjectEntry, VideoProject } from "../types/studio";

const LIBRARY_STORAGE_KEY = "autostudio_project_library_v1";
const MAX_SAVED_PROJECTS = 30;

function sanitizeProjectForStorage(project: VideoProject): VideoProject {
  return {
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
}

export function listSavedProjects(): SavedProjectEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLibrary(entries: SavedProjectEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LIBRARY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_SAVED_PROJECTS))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function saveProjectToLibrary(project: VideoProject): SavedProjectEntry[] {
  const sanitized = sanitizeProjectForStorage(project);
  const totalSec = sanitized.scenes.reduce((acc, s) => acc + (s.durationSec || 5), 0);
  const entry: SavedProjectEntry = {
    id: sanitized.id || `proj-${Date.now()}`,
    title: sanitized.title.trim() || "Untitled Video Project",
    category: sanitized.category || "Mystery",
    aspectRatio: sanitized.aspectRatio || "9:16",
    language: sanitized.language || "en",
    sceneCount: sanitized.scenes.length,
    durationSec: totalSec,
    updatedAt: new Date().toISOString(),
    project: { ...sanitized, id: sanitized.id || `proj-${Date.now()}` },
  };

  const existing = listSavedProjects().filter((e) => e.id !== entry.id);
  const updated = [entry, ...existing];
  writeLibrary(updated);
  return updated;
}

export function duplicateProjectInLibrary(id: string): SavedProjectEntry[] {
  const existing = listSavedProjects();
  const target = existing.find((e) => e.id === id);
  if (!target) return existing;
  const copyId = `proj-${Date.now()}`;
  const copyTitle = `${target.title} (Copy)`;
  const copyEntry: SavedProjectEntry = {
    ...target,
    id: copyId,
    title: copyTitle,
    updatedAt: new Date().toISOString(),
    project: {
      ...target.project,
      id: copyId,
      title: copyTitle,
    },
  };
  const updated = [copyEntry, ...existing];
  writeLibrary(updated);
  return updated;
}

export function deleteProjectFromLibrary(id: string): SavedProjectEntry[] {
  const updated = listSavedProjects().filter((e) => e.id !== id);
  writeLibrary(updated);
  return updated;
}

export function createNewProjectTemplate(brand?: BrandKit): VideoProject {
  const id = `proj-${Date.now()}`;
  const channel = brand?.channelName || "Rohosyoraj Official";
  const tagline = brand?.tagline || "রহস্যের রাজ্যে স্বাগতম";
  return {
    id,
    title: "নতুন রহস্যময় ভিডিও",
    hook: "আপনি কি জানেন পৃথিবীতে এমন একটি রহস্য আছে যা আজও বিজ্ঞানীরা সমাধান করতে পারেননি?",
    targetDurationSec: 15,
    category: "Mystery & Facts",
    musicMood: "suspense",
    aspectRatio: "9:16",
    captionStyle: "hormozi",
    language: "bn",
    voiceEngine: "gemini-bangla",
    banglaDialect: "bn-BD",
    banglaVoice: "Charon",
    voiceProfileId: "viral-storyteller",
    voiceName: "",
    voiceRate: 0.96,
    voicePitch: 0.88,
    musicVolume: 0.22,
    voiceVolume: 1.0,
    bgmDucking: true,
    globalColorGrade: "moody",
    scenes: [
      {
        id: `s-${Date.now()}-1`,
        sceneNumber: 1,
        durationSec: 5,
        narration:
          "আপনি কি জানেন পৃথিবীতে এমন একটি দরজা আছে যা আজও কেউ খুলতে পারেনি?",
        captionHighlightKeywords: ["দরজা", "কেউ খুলতে পারেনি"],
        visualPrompt: "Ancient glowing mystery stone gate at midnight",
        visualTheme: "cosmos",
        cameraMotion: "zoomIn",
        overlayEffect: "vignette",
        transition: "fade",
        voiceTone: "suspense",
        sfx: "whoosh",
        calloutTitle: "অজানা রহস্য",
        calloutStat: tagline,
      },
      {
        id: `s-${Date.now()}-2`,
        sceneNumber: 2,
        durationSec: 5,
        narration:
          "ইতিহাসের পাতায় এই ঘটনাটি নিয়ে অসংখ্য থিওরি থাকলেও আসল সত্যটি আজও অজানা।",
        captionHighlightKeywords: ["ইতিহাসের পাতায়", "আসল সত্যটি"],
        visualPrompt: "Moody vintage film mystery shadows",
        visualTheme: "vintageFilm",
        cameraMotion: "panRight",
        overlayEffect: "filmGrain",
        transition: "blurDissolve",
        voiceTone: "documentary",
        sfx: "impact",
        calloutTitle: channel.toUpperCase(),
        calloutStat: "সত্য নাকি কল্পনা?",
      },
    ],
    suggestedHashtags: ["#RohosyorajOfficial", "#BanglaMystery", "#Shorts"],
    seoDescription: brand?.description || "",
  };
}
