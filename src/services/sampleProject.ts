import { VideoProject } from "../types/studio";
import { DEFAULT_CHANNEL_LOGO_URL } from "./brandKit";

/**
 * Flagship Bangla Mystery Sample crafted specifically for
 * "Rohosyoraj Official — রহস্যের রাজ্যে স্বাগতম".
 */
export const ROHOSYORAJ_SAMPLE_PROJECT: VideoProject = {
  id: "rohosyoraj-sample-mary-celeste",
  title: "রহস্যময় মেরি সেলেস্ট: সবাই কোথায় অদৃশ্য হয়ে গিয়েছিল?",
  hook: "১৮৭২ সালে আটলান্টিক মহাসাগরে এমন একটি জাহাজ ভেসে বেড়াতে দেখা যায়, যেখানে খাবার ও পানি সবই ছিল—কিন্তু একজন মানুষও ছিল না!",
  targetDurationSec: 34,
  category: "Mystery & History",
  musicMood: "suspense",
  aspectRatio: "9:16",
  captionStyle: "hormozi",
  language: "bn",
  voiceEngine: "gemini-bangla",
  banglaDialect: "bn-BD",
  banglaVoice: "Charon",
  banglaStyle:
    "Speak in a deep, gripping, mysterious Bengali documentary storyteller tone with dramatic pauses.",
  voiceProfileId: "viral-storyteller",
  voiceName: "",
  voiceRate: 0.96,
  voicePitch: 0.86,
  musicVolume: 0.24,
  voiceVolume: 1.0,
  bgmDucking: true,
  globalColorGrade: "moody",
  letterbox: true,
  globalFraming: "letterbox",
  directorCommand:
    "Dark gothic mystery pacing for Rohosyoraj Official with suspense swells, dramatic cuts, and golden highlights.",
  rawScript:
    "১৮৭২ সালের ডিসেম্বর। আটলান্টিক মহাসাগরে ভেসে ছিল এক রহস্যময় জাহাজ—মেরি সেলেস্ট। ভেতরে সবার খাবার, পানি আর মূল্যবান মালপত্র অক্ষত ছিল। কিন্তু ক্যাপ্টেন ব্রিগস, তাঁর পরিবার আর পুরো ক্রু—কেউই সেখানে ছিল না! কোনো ঝড়ের চিহ্ন নেই, কোনো লড়াইয়ের দাগও নেই। এমনকি টেবিলের ওপর চায়ের কাপ তখনও রাখা ছিল। প্রায় দেড়শ বছর পার হয়ে গেছে, তবুও আজও কেউ জানে না মেরি সেলেস্টের মানুষগুলো আসলে কোথায় হারিয়ে গিয়েছিল। এরকম আরও অজানা রহস্য জানতে এখনই Rohosyoraj Official চ্যানেলটি সাবস্ক্রাইব করুন!",
  characters: [
    {
      id: "char-narrator",
      name: "রহস্যরাজ",
      role: "Mystery Host",
      appearance: "Shadowy storyteller silhouette lit by golden moonlight",
      outfit: "Dark gothic cloak",
      emoji: "🗝️",
      accentColor: "#eab308",
    },
    {
      id: "char-briggs",
      name: "ক্যাপ্টেন ব্রিগস",
      role: "Missing Captain",
      appearance: "19th-century sea captain looking into heavy ocean fog",
      outfit: "Classic navy wool coat",
      emoji: "🧭",
      accentColor: "#38bdf8",
    },
  ],
  scenes: [
    {
      id: "rr-s1",
      sceneNumber: 1,
      durationSec: 6,
      narration:
        "১৮৭২ সালে আটলান্টিক মহাসাগরে ভেসে ছিল এক রহস্যময় জাহাজ—মেরি সেলেস্ট!",
      captionHighlightKeywords: ["১৮৭২", "রহস্যময়", "মেরি সেলেস্ট!"],
      visualPrompt:
        "Dark misty Atlantic ocean waves beneath an ominous midnight sky",
      visualTheme: "deepOcean",
      imageUrl:
        "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1200&q=80",
      mediaType: "stock",
      characterId: "char-narrator",
      cameraMotion: "zoomIn",
      overlayEffect: "vignette",
      transition: "fade",
      voiceTone: "suspense",
      sfx: "whoosh",
      calloutTitle: "১৮৭২ • আটলান্টিক",
      calloutStat: "মেরি সেলেস্ট রহস্য",
      directorNote: "Open slow and atmospheric to hook viewers in 2 seconds.",
    },
    {
      id: "rr-s2",
      sceneNumber: 2,
      durationSec: 6,
      narration:
        "জাহাজের ভেতরে খাবার, পানি আর মূল্যবান মালপত্র—সবকিছুই একদম অক্ষত ছিল।",
      captionHighlightKeywords: ["খাবার", "পানি", "অক্ষত"],
      visualPrompt:
        "Moody vintage shadows drifting across misty ancient pine woods",
      visualTheme: "vintageFilm",
      imageUrl:
        "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=1200&q=80",
      mediaType: "stock",
      cameraMotion: "panRight",
      overlayEffect: "filmGrain",
      transition: "blurDissolve",
      voiceTone: "documentary",
      sfx: "impact",
      calloutTitle: "সবকিছু অক্ষত",
      calloutStat: "৬ মাসের খাবার মজুত",
      directorNote: "Keep steady pacing to build quiet disbelief.",
    },
    {
      id: "rr-s3",
      sceneNumber: 3,
      durationSec: 6,
      narration:
        "কিন্তু ক্যাপ্টেন ব্রিগস, তাঁর পরিবার আর পুরো ক্রু—একজন মানুষও সেখানে ছিল না!",
      captionHighlightKeywords: ["ক্যাপ্টেন ব্রিগস", "একজন মানুষও", "ছিল না!"],
      visualPrompt:
        "Empty stormy ocean horizon glowing faintly under eerie twilight",
      visualTheme: "deepOcean",
      imageUrl:
        "https://images.unsplash.com/photo-1439405326854-014607f694d7?auto=format&fit=crop&w=1200&q=80",
      mediaType: "stock",
      characterId: "char-briggs",
      cameraMotion: "dramaticPull",
      overlayEffect: "lightLeaks",
      transition: "zoomFlash",
      voiceTone: "dramatic",
      sfx: "impact",
      calloutTitle: "সবাই অদৃশ্য!",
      calloutStat: "১০ জন মানুষের কোনো চিহ্ন নেই",
      directorNote: "Snap transition flash to land the core twist.",
    },
    {
      id: "rr-s4",
      sceneNumber: 4,
      durationSec: 6,
      narration:
        "কোনো ঝড়ের চিহ্ন নেই, লড়াইয়ের দাগও নেই—শুধু একটি লাইফবোট রহস্যজনকভাবে উধাও।",
      captionHighlightKeywords: ["ঝড়ের চিহ্ন", "লাইফবোট", "উধাও"],
      visualPrompt:
        "Eerie aurora glow across a dark cold night sky over frozen water",
      visualTheme: "aurora",
      imageUrl:
        "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1200&q=80",
      mediaType: "stock",
      cameraMotion: "slowTiltUp",
      overlayEffect: "glitch",
      transition: "glitchCut",
      voiceTone: "suspense",
      sfx: "glitch",
      calloutTitle: "একটাই সূত্র",
      calloutStat: "উধাও লাইফবোট",
      directorNote: "Subtle glitch cut heightens the unsolved eerie vibe.",
    },
    {
      id: "rr-s5",
      sceneNumber: 5,
      durationSec: 5,
      narration:
        "দেড়শ বছর পার হয়ে গেছে, তবুও মেরি সেলেস্টের আসল সত্যটি আজও এক অজানা রহস্য।",
      captionHighlightKeywords: ["দেড়শ বছর", "আসল সত্যটি", "অজানা রহস্য"],
      visualPrompt:
        "Deep infinite cosmos filled with golden and blue stardust",
      visualTheme: "cosmos",
      imageUrl:
        "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1200&q=80",
      mediaType: "stock",
      cameraMotion: "orbitDrift",
      overlayEffect: "vignette",
      transition: "wipeUp",
      voiceTone: "emotional",
      sfx: "sparkle",
      calloutTitle: "অমীমাংসিত ইতিহাস",
      calloutStat: "১৫০+ বছর ধরে অজানা",
      directorNote: "Soften voice tone for lingering curiosity before outro.",
    },
    {
      id: "rr-s6",
      sceneNumber: 6,
      durationSec: 5,
      narration:
        "এরকম আরও অজানা রহস্যময় গল্প জানতে এখনই Rohosyoraj Official সাবস্ক্রাইব করুন!",
      captionHighlightKeywords: ["Rohosyoraj Official", "সাবস্ক্রাইব"],
      visualPrompt: "Rohosyoraj Official golden mystery emblem",
      visualTheme: "cosmos",
      imageUrl: DEFAULT_CHANNEL_LOGO_URL,
      mediaType: "image",
      cameraMotion: "zoomIn",
      overlayEffect: "vignette",
      transition: "fade",
      voiceTone: "dramatic",
      sfx: "ding",
      calloutTitle: "ROHOSYORAJ OFFICIAL",
      calloutStat: "Subscribe • রহস্যের রাজ্যে স্বাগতম",
      directorNote: "Branded CTA end-card with channel emblem.",
    },
  ],
  suggestedHashtags: [
    "#RohosyorajOfficial",
    "#MaryCeleste",
    "#BanglaMystery",
    "#রহস্যেররাজ্যেস্বাগতম",
    "#BanglaShorts",
    "#UnsolvedMystery",
  ],
  seoDescription:
    "১৮৭২ সালের সবচেয়ে রহস্যময় নিখোঁজ জাহাজ মেরি সেলেস্টের অজানা সত্য! খাবার, পানি সবই অক্ষত ছিল—তাহলে ১০ জন মানুষ কোথায় হারিয়ে গেল?\n\nআরও রহস্যময় গল্প জানতে সাবস্ক্রাইব করুন Rohosyoraj Official!\n#RohosyorajOfficial #BanglaMystery #MaryCeleste",
  seo: {
    titles: [
      "মেরি সেলেস্টের অজানা রহস্য: পুরো জাহাজ থেকে সবাই কোথায় গেল?",
      "১৮৭২ সালের ভুতুড়ে জাহাজ! আজও অমীমাংসিত সবচেয়ে বড় রহস্য",
      "খাবার ছিল, পানি ছিল—কিন্তু একজন মানুষও ছিল না! (Mary Celeste)",
    ],
    description:
      "১৮৭২ সালে আটলান্টিক মহাসাগরে ভেসে ছিল মেরি সেলেস্ট—যার ভেতরে সব কিছু ঠিক থাকলেও একজন মানুষও ছিল না। জানতে পুরো শর্টসটি দেখুন এবং সাবস্ক্রাইব করুন Rohosyoraj Official!",
    hashtags: [
      "#RohosyorajOfficial",
      "#BanglaMystery",
      "#MaryCeleste",
      "#রহস্যেররাজ্যেস্বাগতম",
      "#BanglaShorts",
    ],
    hookScore: 94,
    hookTip:
      "Opening with the exact year + empty-ship contradiction creates immediate curiosity retention.",
  },
};
