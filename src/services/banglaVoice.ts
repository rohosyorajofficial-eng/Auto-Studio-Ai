import {
  BanglaDialect,
  BanglaVoiceId,
  BanglaVoicePreset,
  Scene,
  VoiceTone,
} from "../types/studio";

export const VOICE_TONE_STYLE_MAP: Record<VoiceTone, string> = {
  documentary:
    "Authoritative, deep, informative Bengali documentary narrator with clear measured pacing and resonant tone",
  suspense:
    "Low, tense, mysterious Bengali voice with slow suspenseful pauses and subtle dramatic whisper energy",
  energetic:
    "High-energy, enthusiastic, upbeat Bengali creator voice with lively momentum and bright articulation",
  emotional:
    "Warm, heartfelt, deeply expressive Bengali storyteller with gentle pauses and emotional nuance",
  calm:
    "Soft, soothing, peaceful Bengali voice with slow steady cadence and serene clarity",
  dramatic:
    "Bold, cinematic, powerful Bengali movie-trailer delivery with commanding emphasis on key words",
};

export const VOICE_TONE_RATE_FACTOR: Record<VoiceTone, number> = {
  documentary: 0.98,
  suspense: 0.92,
  energetic: 1.08,
  emotional: 0.94,
  calm: 0.9,
  dramatic: 0.96,
};

export function getVoiceToneStylePrompt(
  tone?: VoiceTone,
  fallbackStyle?: string
): string {
  if (tone && VOICE_TONE_STYLE_MAP[tone]) {
    return fallbackStyle
      ? `${VOICE_TONE_STYLE_MAP[tone]}. Base voice character: ${fallbackStyle}`
      : VOICE_TONE_STYLE_MAP[tone];
  }
  return fallbackStyle || VOICE_TONE_STYLE_MAP.documentary;
}

export function getVoiceToneRate(baseRate: number, tone?: VoiceTone): number {
  const factor = tone ? VOICE_TONE_RATE_FACTOR[tone] ?? 1.0 : 1.0;
  return Math.max(0.75, Math.min(1.35, Number((baseRate * factor).toFixed(2))));
}

export function containsBangla(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

export const BANGLA_VOICE_PRESETS: BanglaVoicePreset[] = [
  {
    id: "bn-deep-mystery",
    voice: "Charon",
    nameBn: "রহস্যময় কণ্ঠ",
    nameEn: "Deep Documentary",
    tagline: "গম্ভীর ও রোমাঞ্চকর কণ্ঠ — বিজ্ঞান, মহাকাশ ও অজানা রহস্যের জন্য সেরা",
    recommendedCategory: "Science & Space",
    stylePrompt:
      "Deep, calm, authoritative Bengali documentary narrator with suspenseful pauses and resonant warmth",
    defaultRate: 0.96,
    defaultPitch: 0.92,
    sampleText:
      "মহাকাশের গভীর অন্ধকারে এমন এক রহস্য লুকিয়ে আছে, যা জানলে আপনার পুরো ধারণা বদলে যাবে।",
    icon: "🌌",
  },
  {
    id: "bn-news-anchor",
    voice: "Kore",
    nameBn: "সংবাদ উপস্থাপক",
    nameEn: "News & Tech Anchor",
    tagline: "স্পষ্ট ও দ্রুত উচ্চারণ — টেক নিউজ, এআই ও ব্রেকিং আপডেটের জন্য",
    recommendedCategory: "Tech & Cyber",
    stylePrompt:
      "Crisp, confident, articulate Bengali news anchor delivering breaking tech updates with clear diction",
    defaultRate: 1.08,
    defaultPitch: 1.02,
    sampleText:
      "নমস্কার, আজকের বড় খবর: নতুন এআই প্রযুক্তি সম্পূর্ণ বদলে দিচ্ছে আমাদের দৈনন্দিন কাজের ধরন।",
    icon: "⚡",
  },
  {
    id: "bn-storyteller",
    voice: "Puck",
    nameBn: "গল্পকার",
    nameEn: "Warm Storyteller",
    tagline: "আবেগপূর্ণ ও প্রাণবন্ত কথন — মনোবিজ্ঞান, গল্প ও শর্টস ভিডিওর জন্য",
    recommendedCategory: "Psychology & Life",
    stylePrompt:
      "Expressive, warm, engaging Bengali storyteller with natural conversational rhythm and curiosity",
    defaultRate: 1.02,
    defaultPitch: 1.0,
    sampleText:
      "আপনি কি জানেন? মাত্র চার সেকেন্ড চুপ থাকলেই একজন মানুষ নিজের মনের আসল কথা বলে ফেলতে বাধ্য হয়।",
    icon: "🧠",
  },
  {
    id: "bn-stoic",
    voice: "Fenrir",
    nameBn: "দার্শনিক",
    nameEn: "Calm Wisdom",
    tagline: "শান্ত, গভীর ও প্রজ্ঞাপূর্ণ — দর্শন, অনুপ্রেরণা ও জীবনের বাণীর জন্য",
    recommendedCategory: "Philosophy",
    stylePrompt:
      "Slow, thoughtful, grounded Bengali philosopher speaking calmly with quiet authority and wisdom",
    defaultRate: 0.92,
    defaultPitch: 0.9,
    sampleText:
      "বাইরের পরিস্থিতির ওপর আপনার নিয়ন্ত্রণ নেই, কিন্তু নিজের মনের ওপর আপনার পূর্ণ অধিকার আছে।",
    icon: "🏛️",
  },
  {
    id: "bn-energetic",
    voice: "Zephyr",
    nameBn: "প্রাণবন্ত ক্রিয়েটর",
    nameEn: "Bright & Energetic",
    tagline: "উচ্ছ্বসিত ও আকর্ষণীয় — ভাইরাল ট্রেন্ড, রিভিউ ও প্রোমো ভিডিওর জন্য",
    recommendedCategory: "E-Commerce & Trends",
    stylePrompt:
      "Upbeat, cheerful, energetic Bengali social media creator with lively enthusiasm and punchy delivery",
    defaultRate: 1.1,
    defaultPitch: 1.05,
    sampleText:
      "একদম স্ক্রল করবেন না! আজকের এই দারুণ ট্রিকটি জানলে আপনার প্রতিদিনের কাজ হবে দ্বিগুণ সহজ!",
    icon: "🔥",
  },
];

export const BANGLA_SAMPLE_SCRIPTS = [
  {
    label: "মহাকাশ রহস্য",
    text: "ব্ল্যাক হোলের ভেতরে পড়লে সময় প্রায় থেমে যায়, আর বাইরের পৃথিবী চোখের পলকে এগিয়ে যায় শত শত বছর!",
  },
  {
    label: "টেক আপডেট",
    text: "ইন্টারনেটের নিরানব্বই শতাংশ তথ্য স্যাটেলাইটে নয়, বরং সমুদ্রের তলদেশের ফাইবার অপটিক কেবলের মাধ্যমে চলে।",
  },
  {
    label: "অনুপ্রেরণা",
    text: "প্রতিদিন মাত্র এক শতাংশ উন্নতি করলে, এক বছর শেষে আপনি নিজের ভাবনার চেয়েও অনেক এগিয়ে যাবেন।",
  },
  {
    label: "মনোবিজ্ঞান",
    text: "কেউ কিছু বলার পর তিন সেকেন্ড শান্ত হয়ে তাকিয়ে থাকুন—দেখবেন সে নিজেই আরও গুরুত্বপূর্ণ তথ্য বলে ফেলছে।",
  },
];

export interface BanglaTTSRequest {
  text: string;
  voice?: BanglaVoiceId;
  dialect?: BanglaDialect;
  style?: string;
}

export interface BanglaTTSResponse {
  dataUrl: string;
  audioBase64: string;
  mimeType: string;
  durationSec: number;
  voice: BanglaVoiceId;
  dialect: BanglaDialect;
  model: string;
  cached?: boolean;
}

const COOLDOWN_STORAGE_KEY = "autostudio_bn_tts_cooldown_until";
let clientCooldownUntil = 0;

function readClientCooldown(): number {
  if (clientCooldownUntil > Date.now()) return clientCooldownUntil;
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.sessionStorage.getItem(COOLDOWN_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    if (Number.isFinite(parsed) && parsed > Date.now()) {
      clientCooldownUntil = parsed;
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return 0;
}

function setClientCooldown(retryAfterSec = 900) {
  const until = Date.now() + Math.max(60, retryAfterSec) * 1000;
  clientCooldownUntil = until;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(COOLDOWN_STORAGE_KEY, String(until));
    } catch {
      // Ignore storage errors
    }
  }
}

export function isBanglaTtsRateLimited(): boolean {
  return readClientCooldown() > Date.now();
}

export class BanglaTtsRateLimitError extends Error {
  public retryAfterSec: number;
  constructor(message: string, retryAfterSec = 900) {
    super(message);
    this.name = "BanglaTtsRateLimitError";
    this.retryAfterSec = retryAfterSec;
  }
}

// Client-side cache to avoid redundant API calls during preview & export
const ttsCache = new Map<string, BanglaTTSResponse>();

function makeCacheKey(req: BanglaTTSRequest): string {
  return [
    req.voice || "Charon",
    req.dialect || "bn-BD",
    (req.style || "").trim().slice(0, 120),
    req.text.trim(),
  ].join("::");
}

export function getRecommendedBanglaPreset(
  category: string,
  title?: string,
  prompt?: string
): BanglaVoicePreset {
  const query = `${category} ${title || ""} ${prompt || ""}`.toLowerCase();

  if (
    query.includes("space") ||
    query.includes("science") ||
    query.includes("black hole") ||
    query.includes("মহাকাশ") ||
    query.includes("ব্ল্যাক হোল") ||
    query.includes("বিজ্ঞান") ||
    query.includes("রহস্য")
  ) {
    return BANGLA_VOICE_PRESETS[0];
  }

  if (
    query.includes("tech") ||
    query.includes("news") ||
    query.includes("cyber") ||
    query.includes("ai") ||
    query.includes("টেক") ||
    query.includes("খবর") ||
    query.includes("প্রযুক্তি") ||
    query.includes("ইন্টারনেট")
  ) {
    return BANGLA_VOICE_PRESETS[1];
  }

  if (
    query.includes("philosophy") ||
    query.includes("stoic") ||
    query.includes("দর্শন") ||
    query.includes("অনুপ্রেরণা") ||
    query.includes("মোটিভেশন") ||
    query.includes("বাণী")
  ) {
    return BANGLA_VOICE_PRESETS[3];
  }

  if (
    query.includes("commerce") ||
    query.includes("ad") ||
    query.includes("product") ||
    query.includes("trend") ||
    query.includes("রিভিউ") ||
    query.includes("অফার") ||
    query.includes("ট্রেন্ড")
  ) {
    return BANGLA_VOICE_PRESETS[4];
  }

  return BANGLA_VOICE_PRESETS[2];
}

export async function generateBanglaSpeech(
  req: BanglaTTSRequest
): Promise<BanglaTTSResponse> {
  const cleanText = req.text.trim();
  if (!cleanText) {
    throw new Error("Please enter some Bangla text first.");
  }

  const cacheKey = makeCacheKey(req);
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  if (isBanglaTtsRateLimited()) {
    const remaining = Math.max(
      1,
      Math.ceil((readClientCooldown() - Date.now()) / 1000)
    );
    throw new BanglaTtsRateLimitError(
      "Free Bangla neural TTS daily limit reached (10/day). Using browser Bangla voice automatically.",
      remaining
    );
  }

  const res = await fetch("/api/tts/bangla", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: cleanText,
      voice: req.voice || "Charon",
      dialect: req.dialect || "bn-BD",
      style: req.style || "",
    }),
  });

  const data = await res.json();
  if (data?.rateLimited) {
    setClientCooldown(typeof data.retryAfterSec === "number" ? data.retryAfterSec : 900);
    throw new BanglaTtsRateLimitError(
      data.message ||
        "Free Bangla neural TTS daily limit reached (10/day). Using browser Bangla voice automatically.",
      typeof data.retryAfterSec === "number" ? data.retryAfterSec : 900
    );
  }

  if (!res.ok || !data?.success || !data?.audioBase64) {
    throw new Error(data?.message || data?.error || `Bangla TTS failed (HTTP ${res.status})`);
  }

  const mimeType = data.mimeType || "audio/wav";
  const result: BanglaTTSResponse = {
    dataUrl: `data:${mimeType};base64,${data.audioBase64}`,
    audioBase64: data.audioBase64,
    mimeType,
    durationSec: typeof data.durationEstimateSec === "number" ? data.durationEstimateSec : 4,
    voice: data.voice || req.voice || "Charon",
    dialect: data.dialect || req.dialect || "bn-BD",
    model: data.model || "gemini-3.8-flash-lite-tts",
  };

  ttsCache.set(cacheKey, result);
  return result;
}

export function clearBanglaTTSCache(): void {
  ttsCache.clear();
}

export function getCachedSceneAudio(
  scene: Scene,
  voice: BanglaVoiceId,
  dialect: BanglaDialect,
  style: string
): BanglaTTSResponse | undefined {
  return ttsCache.get(
    makeCacheKey({ text: scene.narration, voice, dialect, style })
  );
}
