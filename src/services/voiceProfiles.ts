import { VideoProject, VoiceProfile, VoiceProfileId } from "../types/studio";

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: "deep-space",
    name: "Deep Cosmic Narrator",
    tagline: "Resonant, low-pitch & measured pacing for space, science & cosmic mysteries",
    recommendedCategory: "Science & Space",
    pitch: 0.82,
    rate: 0.95,
    preferredGender: "male",
    preferredKeywords: ["Daniel", "Guy", "Google US English", "George", "David", "Male", "Natural"],
    sampleText: "Deep within the cosmic abyss, the laws of physics collapse into infinite density.",
    badgeColor: "from-blue-500/20 to-indigo-500/20 text-indigo-300 border-indigo-500/30",
    icon: "🌌",
  },
  {
    id: "energetic-tech",
    name: "Fast Tech Anchor",
    tagline: "Punchy, fast-paced & articulate for tech news, cyber trends & AI breakthroughs",
    recommendedCategory: "Tech & Cyber",
    pitch: 1.08,
    rate: 1.20,
    preferredGender: "female",
    preferredKeywords: ["Samantha", "Jenny", "Google US English", "Alex", "Karen", "Natural", "Female"],
    sampleText: "Breaking: AI researchers just achieved instant zero-shot reasoning, disrupting modern computing entirely.",
    badgeColor: "from-cyan-500/20 to-teal-500/20 text-cyan-300 border-cyan-500/30",
    icon: "⚡",
  },
  {
    id: "viral-storyteller",
    name: "Viral Psychological Hook",
    tagline: "Dynamic cadence with suspenseful inflection for psychology, life hacks & true crime",
    recommendedCategory: "Psychology & Life",
    pitch: 0.96,
    rate: 1.12,
    preferredGender: "neutral",
    preferredKeywords: ["Google", "Natural", "Samantha", "Daniel", "Aaron"],
    sampleText: "The FBI discovered that staying completely silent for 4 seconds forces the human brain to confess the truth.",
    badgeColor: "from-purple-500/20 to-pink-500/20 text-purple-300 border-purple-500/30",
    icon: "🧠",
  },
  {
    id: "stoic-calm",
    name: "Stoic & Philosophical",
    tagline: "Grounded, meditative & contemplative pacing for quotes, philosophy & discipline",
    recommendedCategory: "Philosophy",
    pitch: 0.88,
    rate: 0.90,
    preferredGender: "male",
    preferredKeywords: ["Daniel", "Guy", "George", "Google", "Natural"],
    sampleText: "You have power over your mind, not outside events. Realize this, and you will find indestructible strength.",
    badgeColor: "from-amber-500/20 to-orange-500/20 text-amber-300 border-amber-500/30",
    icon: "🏛️",
  },
  {
    id: "hype-commercial",
    name: "Viral Hype & E-Commerce",
    tagline: "High-energy, upbeat & persuasive for viral trends, gadgets & high-converting ads",
    recommendedCategory: "E-Commerce & Ads",
    pitch: 1.15,
    rate: 1.25,
    preferredGender: "female",
    preferredKeywords: ["Samantha", "Jenny", "Victoria", "Google", "Natural"],
    sampleText: "Stop scrolling right now! This new viral gadget is blowing up everyone's feed, and here is why!",
    badgeColor: "from-rose-500/20 to-pink-500/20 text-rose-300 border-rose-500/30",
    icon: "🔥",
  },
];

/**
 * Automatically determine the best Voice Profile based on project Category, Title, or Topic
 */
export function getRecommendedVoiceProfile(
  category: string,
  title?: string,
  prompt?: string
): VoiceProfile {
  const query = `${category} ${title || ""} ${prompt || ""}`.toLowerCase();

  // 1. Science & Space / Astronomy / Cosmic / Physics
  if (
    query.includes("space") ||
    query.includes("black hole") ||
    query.includes("cosmo") ||
    query.includes("astronomy") ||
    query.includes("universe") ||
    query.includes("physics") ||
    query.includes("galaxy") ||
    query.includes("science") ||
    query.includes("quantum") ||
    query.includes("deep sea")
  ) {
    return VOICE_PROFILES.find((p) => p.id === "deep-space")!;
  }

  // 2. Tech / News / Cyber / Coding / AI / Internet
  if (
    query.includes("tech") ||
    query.includes("news") ||
    query.includes("ai") ||
    query.includes("robot") ||
    query.includes("cyber") ||
    query.includes("internet") ||
    query.includes("cable") ||
    query.includes("coding") ||
    query.includes("software") ||
    query.includes("startup") ||
    query.includes("crypto") ||
    query.includes("computing")
  ) {
    return VOICE_PROFILES.find((p) => p.id === "energetic-tech")!;
  }

  // 3. Stoic / Philosophy / Quotes / Wisdom / Mindset
  if (
    query.includes("philosophy") ||
    query.includes("stoic") ||
    query.includes("aurelius") ||
    query.includes("wisdom") ||
    query.includes("discipline") ||
    query.includes("quote") ||
    query.includes("meditat") ||
    query.includes("ancient")
  ) {
    return VOICE_PROFILES.find((p) => p.id === "stoic-calm")!;
  }

  // 4. Products / Ads / Commerce / Gadgets / Viral
  if (
    query.includes("product") ||
    query.includes("gadget") ||
    query.includes("commerce") ||
    query.includes("shop") ||
    query.includes("amazon") ||
    query.includes("deal") ||
    query.includes("trend") ||
    query.includes("challenge")
  ) {
    return VOICE_PROFILES.find((p) => p.id === "hype-commercial")!;
  }

  // 5. Psychology / Life Hacks / True Crime / Mind (Default Viral Storyteller)
  return VOICE_PROFILES.find((p) => p.id === "viral-storyteller")!;
}

/**
 * Finds the best installed SpeechSynthesisVoice in the user's browser matching profile preferences
 */
export function findBestVoiceForProfile(
  profile: VoiceProfile,
  availableVoices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | undefined {
  if (!availableVoices || availableVoices.length === 0) return undefined;

  // Filter english voices
  const enVoices = availableVoices.filter(
    (v) => v.lang.startsWith("en") || v.lang === ""
  );
  const pool = enVoices.length > 0 ? enVoices : availableVoices;

  // 1. Try matching preferred keywords
  for (const keyword of profile.preferredKeywords) {
    const match = pool.find((v) =>
      v.name.toLowerCase().includes(keyword.toLowerCase())
    );
    if (match) return match;
  }

  // 2. Try natural/neural voices
  const natural = pool.find((v) =>
    v.name.toLowerCase().includes("natural") || v.name.toLowerCase().includes("google")
  );
  if (natural) return natural;

  return pool[0];
}

/**
 * Apply smart voice profile to a video project
 */
export function applyVoiceProfileToProject(
  profile: VoiceProfile,
  availableVoices: SpeechSynthesisVoice[],
  prevProject: VideoProject
): VideoProject {
  const matchedVoice = findBestVoiceForProfile(profile, availableVoices);

  return {
    ...prevProject,
    voiceProfileId: profile.id,
    voicePitch: profile.pitch,
    voiceRate: profile.rate,
    voiceName: matchedVoice ? matchedVoice.name : prevProject.voiceName,
  };
}
