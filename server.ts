import express from "express";
import { chmod, readFile, rename, writeFile } from "node:fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: "15mb" }));

// Initialize GoogleGenAI client
let apiKey = process.env.GEMINI_API_KEY || "";
let ai: GoogleGenAI | null = null;
// Audio TTS requires v1beta (@google/genai 3.0+ defaults to v1).
let audioAi: GoogleGenAI | null = null;

const configureGemini = (key: string) => {
  apiKey = key;
  process.env.GEMINI_API_KEY = key;
  ai = key
    ? new GoogleGenAI({
        apiKey: key,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      })
    : null;
  audioAi = key
    ? new GoogleGenAI({
        apiKey: key,
        apiVersion: "v1beta",
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      })
    : null;
};

configureGemini(apiKey);

// Simple per-IP rate limit so a public URL cannot drain your Gemini / stock API quota.
app.set("trust proxy", 1);
const rateHits = new Map<string, { count: number; resetAt: number }>();
app.use(["/api/gemini", "/api/tts", "/api/stock"], (req, res, next) => {
  const now = Date.now();
  if (rateHits.size > 5000) rateHits.clear();
  const key = req.ip || "unknown";
  let hit = rateHits.get(key);
  if (!hit || now > hit.resetAt) {
    hit = { count: 0, resetAt: now + 60_000 };
    rateHits.set(key, hit);
  }
  if (++hit.count > 40) {
    return res.status(429).json({ success: false, error: "Too many requests. Please wait a minute." });
  }
  next();
});

const ALLOWED_BANGLA_VOICES = new Set(["Charon", "Kore", "Puck", "Fenrir", "Zephyr"]);
const ALLOWED_BANGLA_DIALECTS = new Set(["bn-BD", "bn-IN"]);

function hasBanglaScript(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

// Fallback high-quality script & storyboard builder for 100% offline or instant generation
const FALLBACK_TEMPLATES: Record<string, any> = {
  "space-black-holes": {
    title: "What Happens When You Fall Into a Black Hole?",
    hook: "If you fell into a supermassive black hole, you wouldn't notice the moment you crossed the point of no return.",
    targetDurationSec: 28,
    category: "Science & Space",
    musicMood: "ambient",
    aspectRatio: "9:16",
    scenes: [
      {
        id: "s1",
        sceneNumber: 1,
        durationSec: 5,
        narration: "If you crossed the event horizon of a supermassive black hole, you wouldn't instantly die.",
        captionHighlightKeywords: ["event horizon", "supermassive", "die"],
        visualPrompt: "Cosmic silhouette of a black hole with glowing golden accretion disk bending spacetime",
        visualTheme: "cosmos",
        stockSearchTerms: ["black hole", "galaxy space", "astronomy"],
        cameraMotion: "zoomIn",
        overlayEffect: "vignette",
        sfx: "whoosh",
        calloutTitle: "POINT OF NO RETURN",
        calloutStat: "Speed of Light Exceeded"
      },
      {
        id: "s2",
        sceneNumber: 2,
        durationSec: 6,
        narration: "Spacetime bends so intensely that time literally slows down for outside observers watching you.",
        captionHighlightKeywords: ["slows down", "spacetime", "observers"],
        visualPrompt: "Warped gravitational lensing twisting distant star clusters in neon violet rays",
        visualTheme: "abstractRays",
        stockSearchTerms: ["gravitational lens", "nebula space", "quantum physics"],
        cameraMotion: "panRight",
        overlayEffect: "lightLeaks",
        sfx: "impact",
        calloutTitle: "TIME DILATION",
        calloutStat: "Infinite Stoppage"
      },
      {
        id: "s3",
        sceneNumber: 3,
        durationSec: 6,
        narration: "To people back on Earth, your image would freeze in red redshift, lingering forever.",
        captionHighlightKeywords: ["freeze", "redshift", "forever"],
        visualPrompt: "Frozen glowing holographic avatar fading into deep velvet cosmic darkness",
        visualTheme: "cybergrid",
        stockSearchTerms: ["deep space", "hologram cosmos", "quantum reality"],
        cameraMotion: "dramaticPull",
        overlayEffect: "glitch",
        sfx: "glitch",
        calloutTitle: "REDSHIFT FREEZE",
        calloutStat: "Light Shifts to Zero"
      },
      {
        id: "s4",
        sceneNumber: 4,
        durationSec: 6,
        narration: "Eventually, gravitational tidal forces stretch your atoms into spaghetti before the singularity.",
        captionHighlightKeywords: ["stretch", "spaghetti", "singularity"],
        visualPrompt: "Hyperspace quantum singularity vortex spiraling particles into a central point",
        visualTheme: "aurora",
        stockSearchTerms: ["wormhole", "singularity", "particle physics"],
        cameraMotion: "shakeJump",
        overlayEffect: "filmGrain",
        sfx: "impact",
        calloutTitle: "SPAGHETTIFICATION",
        calloutStat: "Tidal Disruption"
      },
      {
        id: "s5",
        sceneNumber: 5,
        durationSec: 5,
        narration: "Would you dare take a one-way trip into the cosmic unknown? Follow for more space mysteries.",
        captionHighlightKeywords: ["one-way trip", "cosmic unknown", "Follow"],
        visualPrompt: "Cinematic Earth glowing from deep orbit against the star-strewn cosmos",
        visualTheme: "cosmos",
        stockSearchTerms: ["earth from space", "milky way", "astronaut"],
        cameraMotion: "zoomOut",
        overlayEffect: "vignette",
        sfx: "ding",
        calloutTitle: "WHAT WOULD YOU DO?",
        calloutStat: "Share Your Answer"
      }
    ],
    suggestedHashtags: ["#SpaceFacts", "#Astronomy", "#BlackHole", "#ScienceShorts", "#Cosmos"],
    seoDescription: "Explore the mind-bending reality of black hole physics and spaghettification in this automated AI short."
  },
  "psychology-tricks": {
    title: "3 Psychology Tricks That Give You an Unfair Advantage",
    hook: "The FBI uses this exact psychological hack to make anyone instantly open up to them.",
    targetDurationSec: 25,
    category: "Psychology & Life",
    musicMood: "suspense",
    aspectRatio: "9:16",
    scenes: [
      {
        id: "s1",
        sceneNumber: 1,
        durationSec: 5,
        narration: "The FBI uses this subconscious trick to make anyone confess without noticing.",
        captionHighlightKeywords: ["subconscious", "confess", "noticing"],
        visualPrompt: "Dramatic silhouette in neon cyan noir lighting with brain neural networks glowing",
        visualTheme: "cybergrid",
        stockSearchTerms: ["psychology", "detective silhouette", "brain thinking"],
        cameraMotion: "zoomIn",
        overlayEffect: "vignette",
        sfx: "whoosh",
        calloutTitle: "SUBTLE PERSUASION",
        calloutStat: "Rule #1: The Silence Rule"
      },
      {
        id: "s2",
        sceneNumber: 2,
        durationSec: 6,
        narration: "Number one: The Silence Hack. When someone answers poorly, stay silent and keep calm eye contact.",
        captionHighlightKeywords: ["Silence Hack", "stay silent", "eye contact"],
        visualPrompt: "Cinematic clock ticks, geometric sound waves floating in high-contrast monochrome",
        visualTheme: "minimalistGeo",
        stockSearchTerms: ["minimalist architecture", "staring eye", "hourglass"],
        cameraMotion: "panLeft",
        overlayEffect: "filmGrain",
        sfx: "impact",
        calloutTitle: "TACTICAL SILENCE",
        calloutStat: "Awkward Pause = Confession"
      },
      {
        id: "s3",
        sceneNumber: 3,
        durationSec: 7,
        narration: "People hate awkward silence so much that their brain will automatically over-explain the truth.",
        captionHighlightKeywords: ["awkward silence", "over-explain", "truth"],
        visualPrompt: "Neural synapses pulsing electric blue sparks through a holographic glass mind",
        visualTheme: "aurora",
        stockSearchTerms: ["neuroscience", "human brain glowing", "thoughts"],
        cameraMotion: "zoomIn",
        overlayEffect: "lightLeaks",
        sfx: "glitch",
        calloutTitle: "PRESSURE RELEASE",
        calloutStat: "Brain Overcompensates"
      },
      {
        id: "s4",
        sceneNumber: 4,
        durationSec: 7,
        narration: "Use this wisely, and save this video before it disappears from your feed.",
        captionHighlightKeywords: ["Use this wisely", "save this video", "feed"],
        visualPrompt: "Sleek glowing key opening a golden digital lock in dark cyber space",
        visualTheme: "cybergrid",
        stockSearchTerms: ["golden lock", "mastery", "secret knowledge"],
        cameraMotion: "dramaticPull",
        overlayEffect: "vignette",
        sfx: "ding",
        calloutTitle: "SAVE FOR LATER",
        calloutStat: "Try It Tomorrow"
      }
    ],
    suggestedHashtags: ["#PsychologyHacks", "#Mindset", "#BodyLanguage", "#HumanBehavior", "#ViralShorts"],
    seoDescription: "3 powerful psychological techniques used by hostage negotiators to detect lies and build instant rapport."
  },
  "tech-news": {
    title: "How Submarine Cables Actually Power the Global Web",
    hook: "Ninety-nine percent of all international internet traffic doesn't travel through satellites. It travels through deep ocean glass threads.",
    targetDurationSec: 26,
    category: "Tech & Cyber",
    musicMood: "synthwave",
    aspectRatio: "9:16",
    scenes: [
      {
        id: "s1",
        sceneNumber: 1,
        durationSec: 6,
        narration: "Ninety-nine percent of the internet does not travel through space satellites. It travels through deep sea fiber optic glass.",
        captionHighlightKeywords: ["Ninety-nine percent", "satellites", "fiber optic"],
        visualPrompt: "Glowing fiber optic cable under dark ocean abyss pulsing laser beams",
        visualTheme: "deepOcean",
        stockSearchTerms: ["fiber optic", "underwater cable", "deep ocean"],
        cameraMotion: "zoomIn",
        overlayEffect: "glitch",
        sfx: "whoosh",
        calloutTitle: "TECH REALITY CHECK",
        calloutStat: "99% Of Global Data"
      },
      {
        id: "s2",
        sceneNumber: 2,
        durationSec: 7,
        narration: "Over 800,000 miles of cables lie unmonitored on the seabed, vulnerable to shark bites and submarine sabotage.",
        captionHighlightKeywords: ["800,000 miles", "shark bites", "sabotage"],
        visualPrompt: "Global cyber grid map lighting up underwater transcontinental cables in cyan laser lines",
        visualTheme: "cybergrid",
        stockSearchTerms: ["cyber map", "digital world", "network servers"],
        cameraMotion: "panRight",
        overlayEffect: "glitch",
        sfx: "impact",
        calloutTitle: "800,000 MILES",
        calloutStat: "Thin As Garden Hoses"
      },
      {
        id: "s3",
        sceneNumber: 3,
        durationSec: 7,
        narration: "If just three major cable junctions were severed tomorrow, the entire modern banking system would instantly collapse.",
        captionHighlightKeywords: ["three junctions", "severed", "collapse"],
        visualPrompt: "Futuristic digital financial terminal glowing red warning indicators in cyber noir",
        visualTheme: "cybergrid",
        stockSearchTerms: ["data center servers", "cyber security", "financial trading"],
        cameraMotion: "shakeJump",
        overlayEffect: "glitch",
        sfx: "glitch",
        calloutTitle: "SYSTEM FRAGILITY",
        calloutStat: "Instant Global Blackout"
      },
      {
        id: "s4",
        sceneNumber: 4,
        durationSec: 6,
        narration: "Follow for more daily tech breakthroughs and hidden infrastructure secrets.",
        captionHighlightKeywords: ["Follow for more", "infrastructure", "secrets"],
        visualPrompt: "Futuristic fiber optic light streaming at the speed of light into holographic user interface",
        visualTheme: "abstractRays",
        stockSearchTerms: ["light speed", "quantum technology", "future computer"],
        cameraMotion: "zoomOut",
        overlayEffect: "lightLeaks",
        sfx: "ding",
        calloutTitle: "STAY AHEAD",
        calloutStat: "Follow For Daily Tech"
      }
    ],
    suggestedHashtags: ["#TechNews", "#CyberSecurity", "#InternetInfrastructure", "#AIAndTech", "#Engineering"],
    seoDescription: "The fragile reality of undersea internet cables powering global communications."
  },
  "stoic-mindset": {
    title: "Marcus Aurelius's Rule for Unshakeable Peace",
    hook: "You have power over your mind, not outside events. The moment you realize this, nobody can ever manipulate you.",
    targetDurationSec: 25,
    category: "Philosophy",
    musicMood: "ambient",
    aspectRatio: "9:16",
    scenes: [
      {
        id: "s1",
        sceneNumber: 1,
        durationSec: 6,
        narration: "Marcus Aurelius ruled the greatest empire on Earth, yet his secret was mastering his own inner voice.",
        captionHighlightKeywords: ["Marcus Aurelius", "greatest empire", "inner voice"],
        visualPrompt: "Marble bust of Roman Emperor in dramatic chiaroscuro golden light",
        visualTheme: "vintageFilm",
        stockSearchTerms: ["statue", "roman empire", "marble bust"],
        cameraMotion: "zoomIn",
        overlayEffect: "filmGrain",
        sfx: "whoosh",
        calloutTitle: "THE EMPEROR'S RULE",
        calloutStat: "Master The Mind"
      },
      {
        id: "s2",
        sceneNumber: 2,
        durationSec: 6,
        narration: "When someone insults or betrays you, remember: their cruelty is their wound, not yours.",
        captionHighlightKeywords: ["insults", "betrays", "their wound"],
        visualPrompt: "Geometric golden ratio spiral glowing over calm still water reflection",
        visualTheme: "minimalistGeo",
        stockSearchTerms: ["zen calm water", "still lake", "meditation"],
        cameraMotion: "panLeft",
        overlayEffect: "lightLeaks",
        sfx: "impact",
        calloutTitle: "EMOTIONAL IMMUNITY",
        calloutStat: "Refuse To Be Hurt"
      },
      {
        id: "s3",
        sceneNumber: 3,
        durationSec: 7,
        narration: "Choose not to feel harmed, and you haven't been harmed. Stand like a rock the waves continually break upon.",
        captionHighlightKeywords: ["Choose not to feel", "stand like a rock", "waves"],
        visualPrompt: "Ancient cliff standing firm against crashing ocean waves at golden sunset",
        visualTheme: "deepOcean",
        stockSearchTerms: ["ocean cliff", "storm sea rock", "ancient wisdom"],
        cameraMotion: "dramaticPull",
        overlayEffect: "vignette",
        sfx: "sparkle",
        calloutTitle: "UNSHAKEABLE STRENGTH",
        calloutStat: "The Rock in the Sea"
      },
      {
        id: "s4",
        sceneNumber: 4,
        durationSec: 6,
        narration: "Save this reminder for the next time life tests your patience. Stay grounded.",
        captionHighlightKeywords: ["Save this reminder", "tests your patience", "Stay grounded"],
        visualPrompt: "Cosmic radiant aurora illuminating ancient temple pillars",
        visualTheme: "aurora",
        stockSearchTerms: ["temple pillar", "starry night", "stoicism"],
        cameraMotion: "zoomOut",
        overlayEffect: "vignette",
        sfx: "ding",
        calloutTitle: "SAVE FOR LATER",
        calloutStat: "Daily Stoic Practice"
      }
    ],
    suggestedHashtags: ["#Stoicism", "#MarcusAurelius", "#PhilosophyShorts", "#InnerPeace", "#MindsetDaily"],
    seoDescription: "Ancient Stoic philosophy wisdom for modern resilience."
  },
  "bangla-space-mystery": {
    title: "ব্ল্যাক হোলের ভেতর পড়লে কী ঘটবে?",
    hook: "আপনি যদি একটি সুপারম্যাসিভ ব্ল্যাক হোলের ভেতরে পড়ে যান, তবে মৃত্যুর মুহূর্তটি আপনি বুঝতেই পারবেন না।",
    targetDurationSec: 28,
    category: "Science & Space",
    musicMood: "ambient",
    aspectRatio: "9:16",
    language: "bn",
    scenes: [
      {
        id: "bs1",
        sceneNumber: 1,
        durationSec: 6,
        narration: "আপনি যদি একটি ব্ল্যাক হোলের ইভেন্ট হরাইজন পার করেন, তবে সাথে সাথে কিছুই বুঝতে পারবেন না।",
        captionHighlightKeywords: ["ব্ল্যাক হোল", "ইভেন্ট হরাইজন"],
        visualPrompt: "Cosmic silhouette of a supermassive black hole with glowing golden accretion disk",
        visualTheme: "cosmos",
        stockSearchTerms: ["black hole", "galaxy space", "cosmos"],
        cameraMotion: "zoomIn",
        overlayEffect: "vignette",
        sfx: "whoosh",
        calloutTitle: "ফেরার আর পথ নেই",
        calloutStat: "অসীম মহাকর্ষ বল"
      },
      {
        id: "bs2",
        sceneNumber: 2,
        durationSec: 6,
        narration: "মহাকর্ষ এতটাই তীব্র যে বাইরের দর্শকের কাছে আপনার সময় ধীরে ধীরে থেমে যেতে থাকবে।",
        captionHighlightKeywords: ["মহাকর্ষ", "সময়", "থেমে"],
        visualPrompt: "Warped gravitational lensing bending starlight in deep violet space",
        visualTheme: "abstractRays",
        stockSearchTerms: ["nebula", "time warp", "deep space"],
        cameraMotion: "panRight",
        overlayEffect: "lightLeaks",
        sfx: "impact",
        calloutTitle: "সময়ের ধীরগতি",
        calloutStat: "এক সেকেন্ড যেন শতাব্দী"
      },
      {
        id: "bs3",
        sceneNumber: 3,
        durationSec: 8,
        narration: "পৃথিবী থেকে কেউ দেখলে মনে হবে আপনি লালচে আলোয় চিরদিনের জন্য জমে গেছেন।",
        captionHighlightKeywords: ["পৃথিবী", "লালচে আলোয়", "জমে গেছেন"],
        visualPrompt: "Frozen holographic figure fading into redshifted velvet darkness",
        visualTheme: "cybergrid",
        stockSearchTerms: ["redshift", "universe", "quantum"],
        cameraMotion: "dramaticPull",
        overlayEffect: "glitch",
        sfx: "glitch",
        calloutTitle: "রেডশিফট ফ্রিজ",
        calloutStat: "আলোর তরঙ্গ প্রসারণ"
      },
      {
        id: "bs4",
        sceneNumber: 4,
        durationSec: 8,
        narration: "মহাকাশের এমন আরও অজানা রহস্য জানতে এখনই ফলো করুন, আর কমেন্টে লিখুন আপনি কী ভাবেন।",
        captionHighlightKeywords: ["অজানা রহস্য", "ফলো করুন", "কমেন্টে"],
        visualPrompt: "Glowing blue Earth floating in deep orbit surrounded by stars",
        visualTheme: "aurora",
        stockSearchTerms: ["earth from space", "milky way", "stars"],
        cameraMotion: "zoomOut",
        overlayEffect: "vignette",
        sfx: "ding",
        calloutTitle: "আপনি কী ভাবেন?",
        calloutStat: "কমেন্টে জানান"
      }
    ],
    suggestedHashtags: ["#বাংলাবিজ্ঞান", "#ব্ল্যাকহোল", "#মহাকাশ", "#BanglaFacts", "#Shorts"],
    seoDescription: "ব্ল্যাক হোলের ভেতরে পড়লে পদার্থবিজ্ঞানের নিয়ম কীভাবে বদলে যায়, জানুন বাংলায়।"
  }
};

// Optional free stock media API keys (kept strictly server-side)
const pexelsApiKey = process.env.PEXELS_API_KEY || "";
const pixabayApiKey = process.env.PIXABAY_API_KEY || "";

// API: Check status & AI Studio availability
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(apiKey),
    hasPexels: Boolean(pexelsApiKey),
    hasPixabay: Boolean(pixabayApiKey),
    timestamp: new Date().toISOString(),
  });
});

const isLocalManagementRequest = (req: express.Request) => {
  if (req.headers["x-forwarded-for"] || req.headers.forwarded) return false;
  const remoteAddress = req.socket.remoteAddress?.replace(/^::ffff:/, "");
  return remoteAddress === "127.0.0.1" || remoteAddress === "::1";
};

const envFilePath = path.join(__dirname, ".env");

app.put("/api/settings/gemini-key", async (req, res) => {
  if (!isLocalManagementRequest(req)) {
    return res.status(403).json({ success: false, error: "API key settings are available only from this machine." });
  }
  const key = typeof req.body?.apiKey === "string" ? req.body.apiKey.trim() : "";
  if (!key || key.length > 2048 || /[\r\n\0]/.test(key)) {
    return res.status(400).json({ success: false, error: "Enter a valid Gemini API key." });
  }

  try {
    let envContents = "";
    try {
      envContents = await readFile(envFilePath, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }

    const updatedLines = envContents
      .split(/\r?\n/)
      .filter((line) => !/^\s*(?:export\s+)?GEMINI_API_KEY\s*=/.test(line));
    while (updatedLines.length && updatedLines[updatedLines.length - 1] === "") updatedLines.pop();
    updatedLines.push(`GEMINI_API_KEY=${JSON.stringify(key)}`);
    const tempPath = `${envFilePath}.tmp`;
    await writeFile(tempPath, `${updatedLines.join("\n")}\n`, { mode: 0o600 });
    await chmod(tempPath, 0o600);
    await rename(tempPath, envFilePath);
    configureGemini(key);
    return res.json({ success: true, hasApiKey: true });
  } catch (error) {
    console.error("Could not save Gemini API key:", error);
    return res.status(500).json({ success: false, error: "Could not securely save the API key." });
  }
});

app.delete("/api/settings/gemini-key", async (req, res) => {
  if (!isLocalManagementRequest(req)) {
    return res.status(403).json({ success: false, error: "API key settings are available only from this machine." });
  }

  try {
    let envContents = "";
    try {
      envContents = await readFile(envFilePath, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }

    const updatedLines = envContents
      .split(/\r?\n/)
      .filter((line) => !/^\s*(?:export\s+)?GEMINI_API_KEY\s*=/.test(line));
    while (updatedLines.length && updatedLines[updatedLines.length - 1] === "") updatedLines.pop();
    const tempPath = `${envFilePath}.tmp`;
    await writeFile(tempPath, updatedLines.length ? `${updatedLines.join("\n")}\n` : "", { mode: 0o600 });
    await chmod(tempPath, 0o600);
    await rename(tempPath, envFilePath);
    configureGemini("");
    delete process.env.GEMINI_API_KEY;
    return res.json({ success: true, hasApiKey: false });
  } catch (error) {
    console.error("Could not remove Gemini API key:", error);
    return res.status(500).json({ success: false, error: "Could not remove the API key." });
  }
});

// API: Auto Stock Video / Photo Search (Pexels / Pixabay server-side proxy)
app.get("/api/stock/search", async (req, res) => {
  const rawQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const mediaType = req.query.type === "photo" ? "photo" : "video";
  const orientation =
    req.query.orientation === "portrait" || req.query.orientation === "square"
      ? req.query.orientation
      : "landscape";

  if (!rawQuery) {
    return res.status(400).json({
      success: false,
      error: "Please enter a search keyword.",
      items: [],
    });
  }

  const query = rawQuery.slice(0, 100);

  if (!pexelsApiKey && !pixabayApiKey) {
    return res.json({
      success: false,
      configured: false,
      provider: null,
      message:
        "Add PEXELS_API_KEY or PIXABAY_API_KEY in Settings > Secrets to enable live stock footage search.",
      items: [],
    });
  }

  try {
    // Prefer Pexels when available
    if (pexelsApiKey) {
      const endpoint =
        mediaType === "video"
          ? `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=8&orientation=${orientation}`
          : `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=8&orientation=${orientation}`;

      const apiRes = await fetch(endpoint, {
        headers: { Authorization: pexelsApiKey },
      });
      if (!apiRes.ok) {
        throw new Error(`Pexels API returned HTTP ${apiRes.status}`);
      }
      const data: any = await apiRes.json();

      const items =
        mediaType === "video"
          ? (data.videos || []).map((v: any) => {
              const files: any[] = Array.isArray(v.video_files) ? v.video_files : [];
              const preferred =
                files.find((f) => f.quality === "hd" && f.width <= 1920) ||
                files.find((f) => f.quality === "sd") ||
                files[0];
              return {
                id: `pexels-v-${v.id}`,
                type: "video" as const,
                provider: "Pexels",
                title: query,
                url: preferred?.link || "",
                thumb: v.image || "",
                durationSec: Math.min(20, Math.max(3, Math.round(Number(v.duration) || 6))),
                author: v.user?.name || "Pexels",
              };
            }).filter((i: any) => Boolean(i.url))
          : (data.photos || []).map((p: any) => ({
              id: `pexels-p-${p.id}`,
              type: "image" as const,
              provider: "Pexels",
              title: p.alt || query,
              url: p.src?.large2x || p.src?.large || p.src?.original || "",
              thumb: p.src?.medium || p.src?.small || "",
              author: p.photographer || "Pexels",
            })).filter((i: any) => Boolean(i.url));

      return res.json({ success: true, configured: true, provider: "Pexels", items });
    }

    // Fallback to Pixabay
    const pbEndpoint =
      mediaType === "video"
        ? `https://pixabay.com/api/videos/?key=${encodeURIComponent(pixabayApiKey)}&q=${encodeURIComponent(query)}&per_page=8`
        : `https://pixabay.com/api/?key=${encodeURIComponent(pixabayApiKey)}&q=${encodeURIComponent(query)}&image_type=photo&per_page=8`;

    const pbRes = await fetch(pbEndpoint);
    if (!pbRes.ok) {
      throw new Error(`Pixabay API returned HTTP ${pbRes.status}`);
    }
    const pbData: any = await pbRes.json();

    const items =
      mediaType === "video"
        ? (pbData.hits || []).map((v: any) => {
            const vid = v.videos?.medium || v.videos?.small || v.videos?.large;
            return {
              id: `pixabay-v-${v.id}`,
              type: "video" as const,
              provider: "Pixabay",
              title: v.tags || query,
              url: vid?.url || "",
              thumb: vid?.thumbnail || "",
              durationSec: Math.min(20, Math.max(3, Math.round(Number(v.duration) || 6))),
              author: v.user || "Pixabay",
            };
          }).filter((i: any) => Boolean(i.url))
        : (pbData.hits || []).map((p: any) => ({
            id: `pixabay-p-${p.id}`,
            type: "image" as const,
            provider: "Pixabay",
            title: p.tags || query,
            url: p.largeImageURL || p.webformatURL || "",
            thumb: p.webformatURL || p.previewURL || "",
            author: p.user || "Pixabay",
          })).filter((i: any) => Boolean(i.url));

    return res.json({ success: true, configured: true, provider: "Pixabay", items });
  } catch (error: any) {
    console.error("Stock search error:", error);
    return res.status(502).json({
      success: false,
      configured: true,
      error: error?.message || "Stock footage search failed.",
      items: [],
    });
  }
});

// In-memory cache & rate-limit cooldown for free-tier Bangla neural TTS (10 req/day)
const banglaTtsCache = new Map<
  string,
  { audioBase64: string; durationEstimateSec: number; voice: string; dialect: string }
>();
const MAX_BANGLA_TTS_CACHE = 40;
let banglaTtsCooldownUntil = 0;

function parseRetryAfterSec(message: string): number {
  const hMatch = message.match(/(\d+)h/);
  const mMatch = message.match(/(\d+)m/);
  const sMatch = message.match(/(\d+)s/);
  const total =
    (hMatch ? parseInt(hMatch[1], 10) * 3600 : 0) +
    (mMatch ? parseInt(mMatch[1], 10) * 60 : 0) +
    (sMatch ? parseInt(sMatch[1], 10) : 0);
  if (total > 0) return Math.min(total, 12 * 3600);
  return 15 * 60;
}

// API: Dedicated Bangla Neural Voice Engine (Gemini 3.8 Flash Lite TTS)
app.post("/api/tts/bangla", async (req, res) => {
  const {
    text,
    voice = "Charon",
    dialect = "bn-BD",
    style = "Clear, expressive, natural Bengali narrator with authentic pronunciation and engaging rhythm",
  } = req.body ?? {};

  if (typeof text !== "string" || !text.trim()) {
    return res.status(400).json({
      success: false,
      error: "Please provide non-empty Bangla text to synthesize.",
    });
  }

  const trimmedText = text.trim();
  if (trimmedText.length > 2000) {
    return res.status(400).json({
      success: false,
      error: "Text is too long (maximum 2,000 characters per synthesis).",
    });
  }

  if (!audioAi) {
    return res.json({
      success: false,
      fallback: "browser",
      rateLimited: false,
      message: "GEMINI_API_KEY is not configured. Using browser Bangla voice fallback.",
    });
  }

  const safeVoice = ALLOWED_BANGLA_VOICES.has(voice) ? voice : "Charon";
  const safeDialect = ALLOWED_BANGLA_DIALECTS.has(dialect) ? dialect : "bn-BD";
  const dialectHint =
    safeDialect === "bn-BD"
      ? "Standard Bangladeshi Bengali (Dhaka accent, প্রমিত বাংলা)."
      : "Standard West Bengal Bengali (Kolkata accent, প্রমিত বাংলা).";
  const safeStyle =
    typeof style === "string" && style.trim()
      ? `${style.trim().slice(0, 260)}. ${dialectHint}`
      : `Natural, crisp Bengali narration. ${dialectHint}`;

  const cacheKey = `${safeVoice}::${safeDialect}::${safeStyle.slice(0, 120)}::${trimmedText}`;
  const cached = banglaTtsCache.get(cacheKey);
  if (cached) {
    return res.json({
      success: true,
      cached: true,
      model: "gemini-3.8-flash-lite-tts",
      voice: cached.voice,
      dialect: cached.dialect,
      mimeType: "audio/wav",
      audioBase64: cached.audioBase64,
      durationEstimateSec: cached.durationEstimateSec,
    });
  }

  // Respect cooldown so exhausted free-tier quota doesn't spam upstream 429 errors
  if (Date.now() < banglaTtsCooldownUntil) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((banglaTtsCooldownUntil - Date.now()) / 1000)
    );
    return res.json({
      success: false,
      rateLimited: true,
      fallback: "browser",
      retryAfterSec,
      message:
        "Free Bangla neural TTS daily limit reached (10/day). Using unlimited browser Bangla voice automatically.",
    });
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text: trimmedText,
          annotations: [
            {
              type: "speech_metadata",
              style: safeStyle,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: safeDialect,
            voice: safeVoice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      return res.json({
        success: false,
        fallback: "browser",
        message: "Bangla voice model returned an empty audio response. Using browser Bangla voice.",
      });
    }

    // Approximate duration from WAV byte size (24kHz, 16-bit mono = 48,000 bytes/sec, 44-byte header)
    const wavBytes = Buffer.from(audio.data, "base64").length;
    const durationEstimateSec = Math.max(1, Number(((wavBytes - 44) / 48000).toFixed(2)));

    if (banglaTtsCache.size >= MAX_BANGLA_TTS_CACHE) {
      const oldestKey = banglaTtsCache.keys().next().value;
      if (oldestKey) banglaTtsCache.delete(oldestKey);
    }
    banglaTtsCache.set(cacheKey, {
      audioBase64: audio.data,
      durationEstimateSec,
      voice: safeVoice,
      dialect: safeDialect,
    });

    return res.json({
      success: true,
      model: "gemini-3.8-flash-lite-tts",
      voice: safeVoice,
      dialect: safeDialect,
      mimeType: "audio/wav",
      audioBase64: audio.data,
      durationEstimateSec,
    });
  } catch (error: any) {
    const errMsg = String(error?.message || "");
    const isRateLimited =
      error?.status === 429 ||
      /rate limit|too_many_requests|quota/i.test(errMsg);

    if (isRateLimited) {
      const retryAfterSec = parseRetryAfterSec(errMsg);
      banglaTtsCooldownUntil = Date.now() + retryAfterSec * 1000;
      console.warn(
        `Bangla TTS free-tier quota reached; cooling down for ${Math.ceil(retryAfterSec / 60)}m and using browser voice fallback.`
      );
      return res.json({
        success: false,
        rateLimited: true,
        fallback: "browser",
        retryAfterSec,
        message:
          "Free Bangla neural TTS daily limit reached (10/day). Switched automatically to unlimited browser Bangla voice.",
      });
    }

    console.warn("Bangla TTS fallback triggered:", errMsg || "Unknown error");
    return res.json({
      success: false,
      fallback: "browser",
      message: "Neural Bangla voice is temporarily unavailable. Using browser Bangla voice fallback.",
    });
  }
});

// API: Generate fully automated storyboard & script via Gemini 3.8 Flash
app.post("/api/gemini/generate-storyboard", async (req, res) => {
  const {
    prompt,
    durationSec = 30,
    aspectRatio = "9:16",
    category = "Educational",
    voiceTone = "Engaging & Confident",
    captionStyle = "hormozi",
    language,
    presetKey,
  } = req.body;

  // If a preset template matches or API key isn't provided, use built-in templates smoothly
  if (presetKey && FALLBACK_TEMPLATES[presetKey]?.scenes?.length) {
    return res.json({
      success: true,
      source: "preset",
      storyboard: FALLBACK_TEMPLATES[presetKey],
    });
  }

  const isBangla = language === "bn" || hasBanglaScript(prompt || "");

  // If no Gemini API key is configured, build a creative algorithmic response from prompt
  if (!ai) {
    console.log("No GEMINI_API_KEY present; synthesizing high-retention fallback storyboard.");
    const synthesized = synthesizeCreativeFallback(
      prompt || (isBangla ? "মহাকাশের অজানা রহস্য" : "Fascinating Secrets of Modern Technology"),
      durationSec,
      aspectRatio,
      isBangla ? "bn" : "en"
    );
    return res.json({
      success: true,
      source: "algorithmic-engine",
      storyboard: synthesized,
    });
  }

  try {
    const sceneCount = durationSec <= 20 ? 3 : durationSec <= 35 ? 4 : durationSec <= 50 ? 5 : 6;
    const languageRule = isBangla
      ? `LANGUAGE REQUIREMENT (CRITICAL): Write title, hook, narration, captionHighlightKeywords, calloutTitle, calloutStat, suggestedHashtags, and seoDescription strictly in natural, fluent, spoken Bangla (বাংলা লিপি). Keep visualPrompt, stockSearchTerms, visualTheme, cameraMotion, overlayEffect, sfx, and musicMood in English.`
      : `Write the script in natural, engaging English.`;

    const systemInstruction = `You are the lead director of an AI Autonomous Viral Video Studio.
Your mission is to generate an intensely engaging, hook-driven, retention-optimized video script and visual storyboard for a Short/Reel/Video.
${languageRule}
Rules:
1. Scene 1 must be an immediate psychological hook (first 3 seconds).
2. The narration must be punchy, spoken rhythmically, and natural for text-to-speech.
3. Each scene should specify:
   - durationSec (roughly 4-8 seconds each, totaling approximately ${durationSec}s)
   - narration (clear, dramatic voiceover text)
   - captionHighlightKeywords (1-3 power words to light up in bright colors on screen)
   - visualPrompt (cinematic visual direction in English)
   - visualTheme (one of: 'cosmos', 'cybergrid', 'abstractRays', 'vintageFilm', 'aurora', 'deepOcean', 'minimalistGeo')
   - stockSearchTerms (array of 2-3 precise English search keywords for royalty-free photography)
   - cameraMotion (one of: 'zoomIn', 'zoomOut', 'panLeft', 'panRight', 'dramaticPull', 'shakeJump')
   - overlayEffect (one of: 'filmGrain', 'vignette', 'glitch', 'lightLeaks', 'none')
   - sfx (one of: 'whoosh', 'impact', 'glitch', 'sparkle', 'ding')
   - calloutTitle (short 2-4 word bold headline)
   - calloutStat (short punchy stat or badge)
Tone: ${voiceTone}. Target Category: ${category}. Aspect Ratio: ${aspectRatio}. Caption style: ${captionStyle}.`;

    const userPrompt = `Create a complete viral automated video storyboard for the topic: "${prompt || (isBangla ? 'বিজ্ঞান ও মহাকাশের অজানা রহস্য' : 'Mind-Blowing Scientific Discoveries')}" with approximately ${durationSec} seconds duration across ${sceneCount} scenes.`;

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction: systemInstruction,
      input: userPrompt,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            hook: { type: "string" },
            targetDurationSec: { type: "number" },
            category: { type: "string" },
            musicMood: { type: "string" },
            aspectRatio: { type: "string" },
            scenes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  sceneNumber: { type: "integer" },
                  durationSec: { type: "number" },
                  narration: { type: "string" },
                  captionHighlightKeywords: {
                    type: "array",
                    items: { type: "string" },
                  },
                  visualPrompt: { type: "string" },
                  visualTheme: { type: "string" },
                  stockSearchTerms: {
                    type: "array",
                    items: { type: "string" },
                  },
                  cameraMotion: { type: "string" },
                  overlayEffect: { type: "string" },
                  sfx: { type: "string" },
                  calloutTitle: { type: "string" },
                  calloutStat: { type: "string" },
                },
                required: ["id", "sceneNumber", "durationSec", "narration", "captionHighlightKeywords", "visualPrompt", "visualTheme", "cameraMotion"],
              },
            },
            suggestedHashtags: {
              type: "array",
              items: { type: "string" },
            },
            seoDescription: { type: "string" },
          },
          required: ["title", "hook", "targetDurationSec", "category", "musicMood", "aspectRatio", "scenes"],
        },
      },
      store: false,
    });

    const textOutput = interaction.output_text?.trim();
    if (!textOutput) {
      throw new Error("Empty response received from Gemini API");
    }

    const parsedStoryboard = JSON.parse(textOutput);
    // Ensure ids are unique and preserve resolved language
    parsedStoryboard.language = isBangla ? "bn" : "en";
    parsedStoryboard.scenes = (parsedStoryboard.scenes || []).map((sc: any, idx: number) => ({
      ...sc,
      id: sc.id || `scene-${idx + 1}-${Date.now()}`,
      sceneNumber: idx + 1,
    }));

    return res.json({
      success: true,
      source: "gemini-helium",
      storyboard: parsedStoryboard,
    });
  } catch (error: any) {
    console.error("Gemini storyboard error:", error);
    // Graceful fallback so user never encounters a blank screen or broken workflow
    const fallback = synthesizeCreativeFallback(
      prompt || (isBangla ? "এআই প্রযুক্তির ভবিষ্যৎ" : "Automated AI Marvels"),
      durationSec,
      aspectRatio,
      isBangla ? "bn" : "en"
    );
    return res.json({
      success: true,
      source: "algorithmic-fallback",
      storyboard: fallback,
      warning: error?.message || "Switched to local generation engine",
    });
  }
});

// Helper: Synthesize rich dynamic storyboards if offline or when quick generating
function synthesizeCreativeFallback(
  userTopic: string,
  durationSec: number = 30,
  aspectRatio: string = "9:16",
  language: "en" | "bn" = "en"
): any {
  const isBangla = language === "bn" || hasBanglaScript(userTopic);
  const cleanTopic =
    userTopic.trim() ||
    (isBangla ? "কৃত্রিম বুদ্ধিমত্তার ভবিষ্যৎ" : "The Future of Artificial Intelligence");
  const numScenes = durationSec <= 20 ? 3 : durationSec <= 35 ? 4 : 5;
  const sceneDuration = Math.round(durationSec / numScenes);

  const themes = ["cosmos", "cybergrid", "abstractRays", "aurora", "deepOcean", "minimalistGeo"];
  const motions = ["zoomIn", "panRight", "dramaticPull", "panLeft", "zoomOut"];
  const overlays = ["vignette", "lightLeaks", "filmGrain", "glitch", "none"];
  const sfxList = ["whoosh", "impact", "glitch", "sparkle", "ding"];

  const scenes = [];
  for (let i = 0; i < numScenes; i++) {
    const isFirst = i === 0;
    const isLast = i === numScenes - 1;

    let narration = "";
    let callout = "";
    let stat = "";
    let highlights: string[] = [];

    if (isBangla) {
      if (isFirst) {
        narration = `বেশিরভাগ মানুষই জানেন না, ${cleanTopic} সম্পর্কে এই অবিশ্বাস্য তথ্যটি সত্যিই অস্তিত্বশীল।`;
        callout = "অজানা সত্য";
        stat = "চমকে দেওয়া তথ্য";
        highlights = ["অবিশ্বাস্য", "সত্যিই"];
      } else if (isLast) {
        narration = `${cleanTopic} নিয়ে এমন আরও ভিডিও পেতে এখনই ফলো করুন। আপনার মতামত কমেন্টে জানান।`;
        callout = "আপনার মতামত কী?";
        stat = "কমেন্টে লিখুন";
        highlights = ["ফলো করুন", "কমেন্টে"];
      } else {
        narration = `গবেষকরা যখন এই বিষয়ের গভীর তথ্য বিশ্লেষণ করলেন, তখন পুরো ধারণাটিই সম্পূর্ণ বদলে গেল।`;
        callout = `তথ্য পর্ব ${i}`;
        stat = `নতুন আবিষ্কার #${i}`;
        highlights = ["গবেষকরা", "বদলে গেল"];
      }
    } else if (isFirst) {
      narration = `Most people have no idea this fact about ${cleanTopic} actually exists.`;
      callout = "THE UNKNOWN TRUTH";
      stat = "Mind-Blowing Discovery";
      highlights = ["no idea", "actually exists"];
    } else if (isLast) {
      narration = `Follow for more automated insights into ${cleanTopic}. What would you do in this scenario?`;
      callout = "WHAT DO YOU THINK?";
      stat = "Drop A Comment Below";
      highlights = ["Follow for more", "scenario"];
    } else {
      narration = `When scientists and researchers analyzed the underlying data, the outcome broke conventional theories entirely.`;
      callout = `DISCOVERY PHASE ${i}`;
      stat = `Paradigm Shift #${i}`;
      highlights = ["analyzed", "conventional theories"];
    }

    scenes.push({
      id: `scene-${i + 1}-${Date.now()}`,
      sceneNumber: i + 1,
      durationSec: sceneDuration,
      narration,
      captionHighlightKeywords: highlights,
      visualPrompt: `High definition cinematic shot illustrating ${cleanTopic} in futuristic depth`,
      visualTheme: themes[i % themes.length],
      stockSearchTerms: isBangla
        ? ["technology", "abstract light", "future"]
        : [cleanTopic.split(" ")[0] || "technology", "abstract light", "future"],
      cameraMotion: motions[i % motions.length],
      overlayEffect: overlays[i % overlays.length],
      sfx: sfxList[i % sfxList.length],
      calloutTitle: callout,
      calloutStat: stat,
    });
  }

  return {
    title: isBangla ? `${cleanTopic} এর অজানা সত্য` : `The Truth About ${cleanTopic}`,
    hook: scenes[0]?.narration || cleanTopic,
    targetDurationSec: durationSec,
    category: isBangla ? "Bangla Knowledge" : "General Knowledge & Tech",
    musicMood: "synthwave",
    aspectRatio: aspectRatio,
    language: isBangla ? "bn" : "en",
    scenes: scenes,
    suggestedHashtags: isBangla
      ? ["#বাংলাভিডিও", "#তথ্য", "#BanglaShorts", "#AutoStudioAI"]
      : ["#Curiosity", "#ViralShorts", "#DailyKnowledge", "#AIStudio"],
    seoDescription: isBangla
      ? `${cleanTopic} নিয়ে অটোমেটেড বাংলা ভিডিও।`
      : `A fully automated exploration of ${cleanTopic} generated with zero API costs.`,
  };
}

// API: Free-tier AI Script Writer (gemini-helium via Interactions API)
function buildOfflineScript(topic: string, isBangla: boolean): string {
  if (isBangla) {
    return [
      `${topic} নিয়ে আজকের গল্পে আমরা একটি গুরুত্বপূর্ণ প্রশ্নের মুখোমুখি হই।`,
      "শুরুতে পরিস্থিতি সহজ মনে হলেও, একটি কঠিন সিদ্ধান্ত সবকিছু বদলে দিতে পারে।",
      "ধৈর্য ধরে সত্য ও সঠিক পথ বেছে নেওয়াই এই গল্পের মূল শিক্ষা।",
      "শেষ পর্যন্ত অভিজ্ঞতা আমাদের মনে করিয়ে দেয়—আশা হারালে চলবে না, ভালো সিদ্ধান্তের মূল্য আছে।",
      "আপনার জীবনে এই শিক্ষাটি কীভাবে কাজে লাগবে? ভাবুন, আর মতামত জানান।",
    ].join(" ");
  }

  return [
    `Today, we look at ${topic} through one important question.`,
    "At first, the situation may seem simple, but one difficult choice can change everything.",
    "Patience and choosing what is right are the central lessons of this story.",
    "The experience reminds us not to lose hope and that thoughtful decisions matter.",
    "How could this lesson apply to your life? Think about it and share your view.",
  ].join(" ");
}

function buildOfflineSeo(
  title: string,
  script: string,
  category: string,
  isBangla: boolean
) {
  const cleanTitle = String(title || "").trim();
  const firstLine = String(script || "")
    .split(/(?<=[।.!?])\s+/)[0]
    ?.trim();
  const baseTitle = cleanTitle || firstLine || (isBangla ? "আজকের গল্প" : "Today's Story");
  const categoryTag = String(category || "")
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "");
  const hashtags = isBangla
    ? ["#বাংলাগল্প", "#শিক্ষণীয়গল্প", "#BanglaShorts", "#Shorts", ...(categoryTag ? [`#${categoryTag}`] : [])]
    : ["#Story", "#LifeLessons", "#Shorts", ...(categoryTag ? [`#${categoryTag}`] : [])];

  return {
    titles: [
      baseTitle,
      isBangla ? `${baseTitle} থেকে কী শিখব?` : `What Can We Learn from ${baseTitle}?`,
      isBangla ? `${baseTitle}—একটি শিক্ষণীয় গল্প` : `${baseTitle}: A Short Story`,
      isBangla ? `এই গল্পের শিক্ষা জানেন?` : `The Lesson Behind This Story`,
      isBangla ? `শেষটা বদলে দেবে আপনার ভাবনা` : `A Story That May Change Your Perspective`,
    ],
    description: String(script || baseTitle).slice(0, 1200),
    hashtags,
    hookScore: 50,
    hookTip: isBangla
      ? "শুরুতেই গল্পের মূল প্রশ্ন বা দ্বন্দ্বটি স্পষ্ট করে বলুন।"
      : "Open with the story's central question or conflict.",
  };
}

function canUseOfflineFallback(error: any): boolean {
  return (
    error?.status === 429 ||
    error?.status === 503 ||
    /quota|rate.?limit|overloaded|temporarily unavailable/i.test(
      String(error?.message || "")
    )
  );
}

app.post("/api/gemini/write-script", async (req, res) => {
  const { topic = "", durationSec = 30, language = "en", tone = "Engaging & Cinematic" } = req.body ?? {};
  const cleanTopic = String(topic).trim();
  if (!cleanTopic) {
    return res.status(400).json({ success: false, error: "Please enter a video topic first." });
  }
  const isBangla = language === "bn" || hasBanglaScript(cleanTopic);

  if (!ai) {
    return res.json({
      success: true,
      source: "offline-fallback",
      script: buildOfflineScript(cleanTopic, isBangla),
      language: isBangla ? "bn" : "en",
    });
  }

  try {
    const wordTarget = durationSec <= 20 ? 45 : durationSec <= 35 ? 75 : durationSec <= 50 ? 110 : 145;
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction: isBangla
        ? `You are an elite viral short-form video scriptwriter. Write ONLY the spoken narration script in crisp, natural, cinematic Bengali (বাংলা লিপি), approximately ${wordTarget} words. Start with an irresistible 3-second hook and end with a memorable closing line. Do not include stage directions or markdown.`
        : `You are an elite viral short-form video scriptwriter. Write ONLY the spoken narration script in crisp, natural, cinematic English, approximately ${wordTarget} words. Start with an irresistible 3-second hook and end with a memorable closing line. Do not include stage directions or markdown.`,
      input: `Topic: ${cleanTopic}\nTone: ${tone}\nTarget duration: ${durationSec} seconds`,
      generation_config: { thinking_level: "low" },
      store: false,
    });

    const script = interaction.output_text?.trim();
    if (!script) {
      return res.status(502).json({ success: false, error: "AI returned an empty script." });
    }
    return res.json({ success: true, source: "gemini", script, language: isBangla ? "bn" : "en" });
  } catch (error: any) {
    console.error("Script writer error:", error);
    if (canUseOfflineFallback(error)) {
      return res.json({
        success: true,
        source: "offline-fallback",
        script: buildOfflineScript(cleanTopic, isBangla),
        language: isBangla ? "bn" : "en",
        warning: "Gemini quota/service unavailable; used the local offline script template.",
      });
    }
    return res.status(error?.status === 429 ? 429 : 500).json({
      success: false,
      error: error?.message || "Failed to generate script.",
    });
  }
});

// API: CapCut AI Labs-style Script-to-Scenes & AI Film Director (gemini-helium)
const ALLOWED_THEMES = new Set([
  "cosmos", "cybergrid", "abstractRays", "vintageFilm", "aurora", "deepOcean", "minimalistGeo",
]);
const ALLOWED_MOTIONS = new Set([
  "zoomIn", "zoomOut", "panLeft", "panRight", "dramaticPull", "shakeJump", "slowTiltUp", "orbitDrift",
]);
const ALLOWED_OVERLAYS = new Set([
  "filmGrain", "vignette", "glitch", "lightLeaks", "none",
]);
const ALLOWED_GRADES = new Set([
  "none", "cinematic", "noir", "warm", "cyber", "moody",
]);
const ALLOWED_SFX = new Set([
  "whoosh", "impact", "glitch", "sparkle", "ding", "none",
]);
const ALLOWED_MUSIC = new Set([
  "synthwave", "lofi", "suspense", "epic", "upbeat", "ambient", "silent",
]);
const ALLOWED_TRANSITIONS = new Set([
  "none", "fade", "zoomFlash", "slideLeft", "slideRight", "glitchCut", "wipeUp", "blurDissolve",
]);
const ALLOWED_FRAMINGS = new Set([
  "full", "letterbox", "cinemaScope", "roundedCinema", "polaroid",
]);
const ALLOWED_TONES = new Set([
  "documentary", "suspense", "energetic", "emotional", "calm", "dramatic",
]);

function detectThemeFromText(text: string): string {
  const q = text.toLowerCase();
  if (/space|star|black hole|galaxy|planet|time|মহাকাশ|তারা|ব্ল্যাক হোল|গ্রহ|সময়|চাঁদ/.test(q)) return "cosmos";
  if (/ocean|sea|ship|water|rain|river|island|সমুদ্র|জাহাজ|মহাসাগর|পানি|বৃষ্টি|আটলান্টিক/.test(q)) return "deepOcean";
  if (/tech|ai|cyber|code|internet|robot|phone|future|প্রযুক্তি|এআই|ইন্টারনেট|কম্পিউটার|রোবট/.test(q)) return "cybergrid";
  if (/history|ancient|old|century|past|king|secret|ইতিহাস|প্রাচীন|শতাব্দী|সাল|রহস্য|গল্প|রাজা/.test(q)) return "vintageFilm";
  if (/dream|magic|sky|light|aurora|energy|স্বপ্ন|আলো|আকাশ|ম্যাজিক|শক্তি/.test(q)) return "aurora";
  if (/shock|twist|truth|never|dead|lost|অদৃশ্য|উধাও|সত্য|চমক|ভয়/.test(q)) return "abstractRays";
  return "minimalistGeo";
}

function buildLocalDirectorStoryboard(opts: {
  script: string;
  isBangla: boolean;
  aspectRatio: string;
  colorGrade: string;
  voiceTonePref: string;
  musicMoodPref: string;
  transitionPref: string;
  framingPref: string;
}) {
  const {
    script,
    isBangla,
    aspectRatio,
    colorGrade,
    voiceTonePref,
    musicMoodPref,
    transitionPref,
    framingPref,
  } = opts;

  const rawSentences = script
    .split(/(?<=[।.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const chunks: string[] = [];
  if (rawSentences.length >= 3) {
    rawSentences.slice(0, 8).forEach((s) => chunks.push(s));
  } else {
    const words = script.split(/\s+/).filter(Boolean);
    const targetScenes = Math.max(3, Math.min(6, Math.ceil(words.length / 12)));
    const perScene = Math.max(4, Math.ceil(words.length / targetScenes));
    for (let i = 0; i < words.length && chunks.length < 8; i += perScene) {
      chunks.push(words.slice(i, i + perScene).join(" "));
    }
  }

  const motions = ["zoomIn", "panRight", "dramaticPull", "slowTiltUp", "orbitDrift", "zoomOut"];
  const transitions = ["fade", "blurDissolve", "zoomFlash", "wipeUp", "glitchCut", "slideLeft"];
  const overlays = ["vignette", "filmGrain", "lightLeaks", "vignette", "glitch", "vignette"];
  const sfxList = ["whoosh", "impact", "sparkle", "impact", "glitch", "ding"];
  const tones = ["suspense", "documentary", "dramatic", "suspense", "emotional", "dramatic"];

  const safeFraming =
    framingPref !== "auto" && ALLOWED_FRAMINGS.has(framingPref)
      ? framingPref
      : "letterbox";
  const isMystery = /রহস্য|অদৃশ্য|উধাও|ভুতুড়ে|অজানা|mystery|secret|missing|ghost/i.test(script);
  const safeMusic =
    musicMoodPref !== "auto" && ALLOWED_MUSIC.has(musicMoodPref)
      ? musicMoodPref
      : isMystery
      ? "suspense"
      : "ambient";

  const firstWords = chunks[0]?.split(/\s+/).slice(0, 6).join(" ") || (isBangla ? "নতুন ভিডিও" : "New Video");
  const narratorId = "char-narrator";

  const scenes = chunks.map((line, i) => {
    const words = line.split(/\s+/).filter(Boolean);
    const durationSec = Math.max(
      4,
      Math.min(12, Math.ceil(words.length / (isBangla ? 2.15 : 2.55) + 0.9))
    );
    const theme = detectThemeFromText(line);
    const keywords = words
      .filter((w) => w.length >= 3)
      .sort((a, b) => b.length - a.length)
      .slice(0, 3);

    return {
      id: `local-s-${i + 1}-${Date.now()}`,
      sceneNumber: i + 1,
      durationSec,
      narration: line,
      captionHighlightKeywords: keywords,
      visualPrompt: `Cinematic ${aspectRatio} ${theme} atmospheric scene illustrating: ${line.slice(0, 90)}`,
      visualTheme: theme,
      stockSearchTerms: [theme, isMystery ? "dark mystery fog" : "cinematic atmospheric"],
      characterId: narratorId,
      cameraMotion: motions[i % motions.length],
      transition:
        transitionPref !== "auto" && ALLOWED_TRANSITIONS.has(transitionPref)
          ? transitionPref
          : transitions[i % transitions.length],
      framing: safeFraming,
      voiceTone:
        voiceTonePref !== "auto" && ALLOWED_TONES.has(voiceTonePref)
          ? voiceTonePref
          : tones[i % tones.length],
      overlayEffect: overlays[i % overlays.length],
      colorGrade: ALLOWED_GRADES.has(colorGrade) ? colorGrade : "moody",
      sfx: sfxList[i % sfxList.length],
      calloutTitle: isBangla ? `দৃশ্য ${i + 1}` : `SCENE ${i + 1}`,
      calloutStat: keywords[0] || (isBangla ? "রহস্যের রাজ্যে স্বাগতম" : "Key Moment"),
      directorNote: isBangla
        ? "স্ক্রিপ্ট অনুযায়ী অটো-সিঙ্ক করা মুভিং ভিজ্যুয়াল, ট্রানজিশন ও ভয়েস টোন।"
        : "Auto-synced moving visual, transition, and voice tone matched to script.",
    };
  });

  const totalDuration = scenes.reduce((sum, s) => sum + s.durationSec, 0);

  return {
    title: firstWords.replace(/[।.!?]+$/, ""),
    hook: chunks[0] || firstWords,
    category: isMystery ? (isBangla ? "রহস্য ও ইতিহাস" : "Mystery & History") : (isBangla ? "তথ্য ও গল্প" : "Story & Facts"),
    musicMood: safeMusic,
    musicVolume: 0.22,
    globalFraming: safeFraming,
    aspectRatio,
    targetDurationSec: totalDuration,
    language: isBangla ? "bn" : "en",
    characters: [
      {
        id: narratorId,
        name: isBangla ? "রহস্যরাজ" : "Narrator",
        role: isBangla ? "কথক" : "Host",
        appearance: "Atmospheric silhouetted storyteller in golden rim light",
        outfit: "Dark cinematic cloak",
        emoji: isMystery ? "🗝️" : "🎬",
        accentColor: "#eab308",
      },
    ],
    scenes,
    suggestedHashtags: isBangla
      ? ["#RohosyorajOfficial", "#BanglaMystery", "#BanglaShorts", "#রহস্য", "#UnknownFacts"]
      : ["#Shorts", "#Mystery", "#StoryTime", "#Facts"],
    seoDescription: `${chunks.slice(0, 2).join(" ")}\n\n${isBangla ? "আরও গল্প জানতে সাবস্ক্রাইব করুন!" : "Subscribe for more stories!"}`,
  };
}

app.post("/api/gemini/script-to-scenes", async (req, res) => {
  const {
    script = "",
    aspectRatio = "9:16",
    language,
    colorGrade = "cinematic",
    voiceTonePref = "auto",
    musicMoodPref = "auto",
    transitionPref = "auto",
    framingPref = "auto",
    directorCommand = "",
  } = req.body ?? {};
  const cleanScript = String(script).trim();
  if (!cleanScript) {
    return res.status(400).json({ success: false, error: "Please paste or write a script first." });
  }
  const isBangla = language === "bn" || hasBanglaScript(cleanScript);

  const fallbackOptions = {
    script: cleanScript,
    isBangla,
    aspectRatio,
    colorGrade,
    voiceTonePref,
    musicMoodPref,
    transitionPref,
    framingPref,
  };

  if (!ai) {
    return res.json({
      success: true,
      engine: "local-director",
      language: isBangla ? "bn" : "en",
      storyboard: buildLocalDirectorStoryboard(fallbackOptions),
    });
  }

  try {
    const cleanCommand = String(directorCommand || "").trim().slice(0, 400);
    const systemInstruction = `You are a fast AI Film Director converting a script into a JSON storyboard.
${isBangla ? "Keep title, hook, narration, calloutTitle, calloutStat, captionHighlightKeywords, character name/role, directorNote, suggestedHashtags, seoDescription in crisp Bangla (বাংলা). Keep visualPrompt, stockSearchTerms, visualTheme, cameraMotion, transition, framing, voiceTone, overlayEffect, sfx, musicMood, colorGrade in English." : "Keep all fields in cinematic English."}
Rules:
- Split the script faithfully into 3-6 concise scenes (~10-22 words each).
- visualTheme MUST be one of: cosmos, cybergrid, abstractRays, vintageFilm, aurora, deepOcean, minimalistGeo.
- cameraMotion MUST be one of: zoomIn, zoomOut, panLeft, panRight, dramaticPull, shakeJump, slowTiltUp, orbitDrift.
- transition MUST be one of: fade, zoomFlash, slideLeft, slideRight, glitchCut, wipeUp, blurDissolve, none.
- framing MUST be one of: full, letterbox, cinemaScope, roundedCinema, polaroid.
- voiceTone MUST be one of: documentary, suspense, energetic, emotional, calm, dramatic.
- overlayEffect MUST be one of: filmGrain, vignette, glitch, lightLeaks, none.
- sfx MUST be one of: whoosh, impact, glitch, sparkle, ding, none.
- musicMood MUST be one of: synthwave, lofi, suspense, epic, upbeat, ambient.
${transitionPref !== "auto" ? `- Prefer transition '${transitionPref}'.` : ""}
${framingPref !== "auto" ? `- Use framing '${framingPref}'.` : ""}
${voiceTonePref !== "auto" ? `- Prefer voiceTone '${voiceTonePref}'.` : ""}
${musicMoodPref !== "auto" ? `- Set musicMood '${musicMoodPref}'.` : ""}
${cleanCommand ? `- Director command: ${cleanCommand}` : ""}`;

    const aiPromise = ai.interactions.create({
      model: "gemini-3.5-flash-lite",
      system_instruction: systemInstruction,
      input: `AspectRatio: ${aspectRatio}, ColorGrade: ${colorGrade}\nScript:\n${cleanScript}`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            hook: { type: "string" },
            category: { type: "string" },
            musicMood: { type: "string" },
            musicVolume: { type: "number" },
            characters: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  name: { type: "string" },
                  role: { type: "string" },
                  appearance: { type: "string" },
                  outfit: { type: "string" },
                  emoji: { type: "string" },
                  accentColor: { type: "string" },
                },
                required: ["id", "name", "role", "emoji", "accentColor"],
              },
            },
            scenes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  sceneNumber: { type: "integer" },
                  durationSec: { type: "number" },
                  narration: { type: "string" },
                  captionHighlightKeywords: { type: "array", items: { type: "string" } },
                  visualPrompt: { type: "string" },
                  visualTheme: { type: "string" },
                  stockSearchTerms: { type: "array", items: { type: "string" } },
                  characterId: { type: "string" },
                  cameraMotion: { type: "string" },
                  transition: { type: "string" },
                  framing: { type: "string" },
                  voiceTone: { type: "string" },
                  overlayEffect: { type: "string" },
                  colorGrade: { type: "string" },
                  sfx: { type: "string" },
                  calloutTitle: { type: "string" },
                  calloutStat: { type: "string" },
                  directorNote: { type: "string" },
                },
                required: [
                  "id",
                  "sceneNumber",
                  "durationSec",
                  "narration",
                  "captionHighlightKeywords",
                  "visualPrompt",
                  "visualTheme",
                  "cameraMotion",
                  "transition",
                  "framing",
                  "voiceTone",
                ],
              },
            },
            suggestedHashtags: { type: "array", items: { type: "string" } },
            seoDescription: { type: "string" },
          },
          required: ["title", "hook", "category", "musicMood", "characters", "scenes"],
        },
      },
      store: false,
    });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("AI scene generation timed out after 20s")), 20000)
    );

    const interaction = await Promise.race([aiPromise, timeoutPromise]);
    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      throw new Error("AI returned an empty storyboard.");
    }
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
      throw new Error("AI returned zero scenes.");
    }

    const normalizedScenes = parsed.scenes.map((sc: any, i: number) => {
      const words = String(sc.narration || "").trim().split(/\s+/).filter(Boolean).length;
      const estimatedSec = Math.ceil(words / (isBangla ? 2.15 : 2.55) + 0.8);
      const rawDuration = Number(sc.durationSec) || estimatedSec;
      const safeDuration = Math.max(3, Math.min(14, Math.max(rawDuration, Math.min(12, estimatedSec))));

      return {
        ...sc,
        id: sc.id || `scene-${i + 1}-${Date.now()}`,
        sceneNumber: i + 1,
        durationSec: Math.round(safeDuration),
        visualTheme: ALLOWED_THEMES.has(sc.visualTheme)
          ? sc.visualTheme
          : detectThemeFromText(String(sc.narration || sc.visualPrompt || "")),
        cameraMotion: ALLOWED_MOTIONS.has(sc.cameraMotion) ? sc.cameraMotion : "zoomIn",
        overlayEffect: ALLOWED_OVERLAYS.has(sc.overlayEffect) ? sc.overlayEffect : "vignette",
        sfx: ALLOWED_SFX.has(sc.sfx) ? sc.sfx : "whoosh",
        transition:
          transitionPref !== "auto" && ALLOWED_TRANSITIONS.has(transitionPref)
            ? transitionPref
            : ALLOWED_TRANSITIONS.has(sc.transition)
            ? sc.transition
            : i === 0
            ? "fade"
            : "zoomFlash",
        framing:
          framingPref !== "auto" && ALLOWED_FRAMINGS.has(framingPref)
            ? framingPref
            : ALLOWED_FRAMINGS.has(sc.framing)
            ? sc.framing
            : "full",
        voiceTone:
          voiceTonePref !== "auto" && ALLOWED_TONES.has(voiceTonePref)
            ? voiceTonePref
            : ALLOWED_TONES.has(sc.voiceTone)
            ? sc.voiceTone
            : "documentary",
        colorGrade: ALLOWED_GRADES.has(sc.colorGrade)
          ? sc.colorGrade
          : ALLOWED_GRADES.has(colorGrade)
          ? colorGrade
          : "cinematic",
      };
    });

    const totalDuration = normalizedScenes.reduce(
      (sum: number, s: any) => sum + (Number(s.durationSec) || 5),
      0
    );
    const safeMusicVolume = Math.max(
      0.1,
      Math.min(0.32, Number(parsed.musicVolume) || 0.2)
    );
    const safeMusicMood =
      musicMoodPref !== "auto" && ALLOWED_MUSIC.has(musicMoodPref)
        ? musicMoodPref
        : ALLOWED_MUSIC.has(parsed.musicMood)
        ? parsed.musicMood
        : "ambient";

    return res.json({
      success: true,
      engine: "gemini-3.5-flash-lite",
      language: isBangla ? "bn" : "en",
      storyboard: {
        ...parsed,
        musicMood: safeMusicMood,
        musicVolume: safeMusicVolume,
        globalFraming: framingPref !== "auto" ? framingPref : normalizedScenes[0]?.framing || "full",
        aspectRatio,
        targetDurationSec: totalDuration || 30,
        language: isBangla ? "bn" : "en",
        characters: (parsed.characters || []).map((c: any, i: number) => ({
          ...c,
          id: c.id || `char-${i + 1}`,
          appearance: c.appearance || c.role || "Story narrator",
          outfit: c.outfit || "Cinematic attire",
          accentColor: /^#[0-9a-fA-F]{6}$/.test(c.accentColor || "") ? c.accentColor : "#eab308",
        })),
        scenes: normalizedScenes,
      },
    });
  } catch (error: any) {
    console.warn(
      "Script-to-scenes using instant local director fallback:",
      String(error?.message || "Unknown error")
    );
    return res.json({
      success: true,
      engine: "local-director",
      language: isBangla ? "bn" : "en",
      storyboard: buildLocalDirectorStoryboard(fallbackOptions),
    });
  }
});

// API: AI SEO & Viral Hook Generator (gemini-helium)
app.post("/api/gemini/generate-seo", async (req, res) => {
  const { title = "", script = "", category = "General", language = "en" } = req.body ?? {};
  const isBangla = language === "bn" || hasBanglaScript(`${title} ${script}`);

  if (!ai) {
    return res.json({
      success: true,
      source: "offline-fallback",
      seo: buildOfflineSeo(title, script, category, isBangla),
    });
  }

  try {
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction: `You are a viral YouTube Shorts, TikTok & Instagram Reels SEO strategist.
${isBangla ? "Write titles, description, hashtags, and hookTip in natural Bangla (বাংলা লিপি). Mix 2-3 English tech/discovery hashtags where helpful." : "Write everything in punchy, high-CTR English."}
Provide exactly 5 high-CTR titles, an SEO-rich description, 8 relevant hashtags starting with #, a realistic hookScore (0-100), and one sharp hookTip.`,
      input: `Title: ${title}\nCategory: ${category}\nScript:\n${String(script).slice(0, 1500)}`,
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            titles: { type: "array", items: { type: "string" } },
            description: { type: "string" },
            hashtags: { type: "array", items: { type: "string" } },
            hookScore: { type: "integer" },
            hookTip: { type: "string" },
          },
          required: ["titles", "description", "hashtags", "hookScore", "hookTip"],
        },
      },
      store: false,
    });

    const jsonText = interaction.output_text?.trim();
    if (!jsonText) {
      return res.status(502).json({ success: false, error: "AI returned empty SEO data." });
    }
    return res.json({ success: true, source: "gemini", seo: JSON.parse(jsonText) });
  } catch (error: any) {
    console.error("SEO generator error:", error);
    if (canUseOfflineFallback(error)) {
      return res.json({
        success: true,
        source: "offline-fallback",
        seo: buildOfflineSeo(title, script, category, isBangla),
        warning: "Gemini quota/service unavailable; generated local SEO suggestions.",
      });
    }
    return res.status(error?.status === 429 ? 429 : 500).json({
      success: false,
      error: error?.message || "Failed to generate SEO package.",
    });
  }
});

// Development and production Vite handler
async function startServer() {
  const isProduction =
    process.env.NODE_ENV === "production" || process.env.npm_lifecycle_event === "start";
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, "dist")));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AutoStudio AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
