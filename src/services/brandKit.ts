import { BrandKit, Scene } from "../types/studio";

const BRAND_STORAGE_KEY = "autostudio_brand_kit_v1";

export const DEFAULT_CHANNEL_LOGO_URL =
  "/assets/aistudio/file_00000000ce8892119f87368293853fdb_4844e265.png";

export const DEFAULT_CHANNEL_DESCRIPTION = `রহস্যের রাজ্যে স্বাগতম! ✨

Rohosyoraj Official চ্যানেলে আপনি পাবেন পৃথিবীর সবচেয়ে অজানা রহস্য, অলৌকিক ঘটনা, প্রাচীন ইতিহাস, মহাকাশের বিস্ময়, সাইকোলজির গোপন তথ্য এবং সত্য ঘটনার ওপর ভিত্তি করে তৈরি রোমাঞ্চকর গল্প।

প্রতিটি ভিডিওতে আমরা চেষ্টা করি নিখুঁত গবেষণা, আকর্ষণীয় ভয়েসওভার ও সিনেমাটিক উপস্থাপনার মাধ্যমে আপনাদের সামনে অজানা জগতের দরজা খুলে দিতে।

🔔 নতুন রহস্যময় ভিডিও সবার আগে পেতে এখনই Subscribe করুন এবং বেল আইকনটি অন করে রাখুন!
💬 পরের ভিডিওতে কোন রহস্য নিয়ে জানতে চান, কমেন্ট করে জানান।

📩 Business & Collaboration: rohosyorajofficial@gmail.com

#RohosyorajOfficial #BanglaMystery #রহস্যেররাজ্যেস্বাগতম #UnknownFacts #BanglaShorts`;

export const DEFAULT_BRAND_KIT: BrandKit = {
  channelName: "Rohosyoraj Official",
  tagline: "রহস্যের রাজ্যে স্বাগতম",
  description: DEFAULT_CHANNEL_DESCRIPTION,
  logoUrl: DEFAULT_CHANNEL_LOGO_URL,
  accentColor: "#eab308",
  showLogoOverlay: true,
  logoPosition: "top-right",
  outroTitle: "ROHOSYORAJ OFFICIAL",
  outroSubtitle: "Subscribe • রহস্যের রাজ্যে স্বাগতম",
  outroNarration:
    "এরকম আরও অজানা রহস্যময় গল্প জানতে এখনই Rohosyoraj Official চ্যানেলটি সাবস্ক্রাইব করুন এবং কমেন্টে আপনার মতামত জানান।",
  outroDurationSec: 5,
  autoAppendOutro: false,
};

export function loadBrandKit(): BrandKit {
  if (typeof window === "undefined") return DEFAULT_BRAND_KIT;
  try {
    const raw = window.localStorage.getItem(BRAND_STORAGE_KEY);
    if (!raw) return DEFAULT_BRAND_KIT;
    const parsed = JSON.parse(raw) as Partial<BrandKit>;
    return { ...DEFAULT_BRAND_KIT, ...parsed };
  } catch {
    return DEFAULT_BRAND_KIT;
  }
}

export function saveBrandKit(kit: BrandKit): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(kit));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetBrandKit(): BrandKit {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(BRAND_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return DEFAULT_BRAND_KIT;
}

export function buildOutroScene(brand: BrandKit, nextSceneNumber: number): Scene {
  return {
    id: `outro-${Date.now()}`,
    sceneNumber: nextSceneNumber,
    durationSec: Math.max(3, Math.min(10, brand.outroDurationSec || 5)),
    narration:
      brand.outroNarration.trim() ||
      "Subscribe for more fascinating mysteries and untold stories!",
    captionHighlightKeywords: [brand.channelName, "Subscribe", "সাবস্ক্রাইব"],
    visualPrompt: "Dark gothic golden mystery portal glowing with stardust",
    visualTheme: "cosmos",
    imageUrl: brand.logoUrl || DEFAULT_CHANNEL_LOGO_URL,
    mediaType: "image",
    cameraMotion: "zoomIn",
    overlayEffect: "vignette",
    transition: "fade",
    sfx: "ding",
    voiceTone: "dramatic",
    calloutTitle: brand.outroTitle || brand.channelName.toUpperCase(),
    calloutStat: brand.outroSubtitle || brand.tagline,
  };
}
