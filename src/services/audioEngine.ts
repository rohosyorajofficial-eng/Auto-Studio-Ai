import { MusicMood, SoundEffectType } from "../types/studio";

class AudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private currentMusicMood: MusicMood = "silent";
  private isMusicPlaying = false;
  private musicIntervalId: any = null;
  private mediaStreamDest: MediaStreamAudioDestinationNode | null = null;
  private activeBufferSource: AudioBufferSourceNode | null = null;
  private customMusicSource: AudioBufferSourceNode | null = null;
  private customMusicToken = 0;
  private bufferProgressRafId: number | null = null;
  private audioBufferCache = new Map<string, AudioBuffer>();
  private currentPlaybackToken = 0;
  private baseMusicVolume = 0.25;
  private duckingEnabled = true;
  private isVoiceActive = false;

  constructor() {
    // AudioContext will be initialized on user interaction to abide by browser autoplay policies
  }

  public init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.mediaStreamDest = this.ctx.createMediaStreamDestination();

      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.voiceGain = this.ctx.createGain();

      this.musicGain.gain.value = 0.25;
      this.sfxGain.gain.value = 0.6;
      this.voiceGain.gain.value = 1.0;

      // Connect to speakers
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.voiceGain.connect(this.ctx.destination);

      // Connect to recording stream
      this.musicGain.connect(this.mediaStreamDest);
      this.sfxGain.connect(this.mediaStreamDest);
      this.voiceGain.connect(this.mediaStreamDest);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  public getAudioContext(): AudioContext | null {
    this.init();
    return this.ctx;
  }

  public getMediaStreamDestination(): MediaStreamAudioDestinationNode | null {
    this.init();
    return this.mediaStreamDest;
  }

  public setMusicVolume(volume: number) {
    this.baseMusicVolume = Math.max(0, Math.min(1, volume));
    this.applyMusicGain();
  }

  public setDuckingEnabled(enabled: boolean) {
    this.duckingEnabled = enabled;
    this.applyMusicGain();
  }

  private duckMusic(active: boolean) {
    this.isVoiceActive = active;
    this.applyMusicGain();
  }

  private applyMusicGain() {
    if (!this.musicGain || !this.ctx) return;
    const duckFactor = this.duckingEnabled && this.isVoiceActive ? 0.3 : 1.0;
    const target = Math.max(0, Math.min(1, this.baseMusicVolume * duckFactor));
    const timeConst = this.isVoiceActive ? 0.08 : 0.35;
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, timeConst);
  }

  public setSfxVolume(volume: number) {
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime, 0.05);
    }
  }

  public setVoiceVolume(volume: number) {
    if (this.voiceGain && this.ctx) {
      this.voiceGain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime, 0.05);
    }
  }

  // Play synthesized Sound Effect (100% Free - Web Audio Synthesis)
  public playSFX(type: SoundEffectType) {
    if (type === "none") return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;

    switch (type) {
      case "whoosh": {
        // White noise filtered sweep
        const bufferSize = this.ctx.sampleRate * 0.4;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = 3.0;
        filter.frequency.setValueAtTime(200, t);
        filter.frequency.exponentialRampToValueAtTime(3200, t + 0.18);
        filter.frequency.exponentialRampToValueAtTime(300, t + 0.38);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.01, t);
        gain.gain.linearRampToValueAtTime(0.7, t + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);

        noise.start(t);
        noise.stop(t + 0.4);
        break;
      }

      case "impact": {
        // Deep sub punch with quick decay
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(140, t);
        osc.frequency.exponentialRampToValueAtTime(35, t + 0.28);

        gain.gain.setValueAtTime(0.9, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(t);
        osc.stop(t + 0.45);
        break;
      }

      case "glitch": {
        // Fast pitch modulation
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(400, t);
        osc.frequency.setValueAtTime(120, t + 0.04);
        osc.frequency.setValueAtTime(880, t + 0.08);
        osc.frequency.setValueAtTime(160, t + 0.12);

        gain.gain.setValueAtTime(0.5, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(t);
        osc.stop(t + 0.2);
        break;
      }

      case "ding": {
        // Bright metallic bell
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc1.type = "sine";
        osc2.type = "sine";
        osc1.frequency.setValueAtTime(1760, t); // A6
        osc2.frequency.setValueAtTime(2640, t); // E7

        gain.gain.setValueAtTime(0.6, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.sfxGain);

        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + 0.8);
        osc2.stop(t + 0.8);
        break;
      }

      case "sparkle": {
        // Arpeggiated high chime
        const notes = [1318, 1567, 1975, 2349];
        notes.forEach((freq, idx) => {
          if (!this.ctx || !this.sfxGain) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const startT = t + idx * 0.04;

          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, startT);

          gain.gain.setValueAtTime(0.3, startT);
          gain.gain.exponentialRampToValueAtTime(0.001, startT + 0.25);

          osc.connect(gain);
          gain.connect(this.sfxGain);

          osc.start(startT);
          osc.stop(startT + 0.25);
        });
        break;
      }
    }
  }

  // Dynamic Procedural Background Music Generator (100% Free)
  public startMusic(mood: MusicMood) {
    this.stopMusic();
    if (mood === "silent") return;

    this.init();
    if (!this.ctx || !this.musicGain) return;

    this.currentMusicMood = mood;
    this.isMusicPlaying = true;

    // Pattern step engine
    let step = 0;
    const bpm = mood === "upbeat" ? 128 : mood === "synthwave" ? 116 : mood === "lofi" ? 82 : mood === "suspense" ? 90 : 100;
    const intervalMs = (60 / bpm / 2) * 1000; // 8th notes

    this.musicIntervalId = setInterval(() => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicGain) return;
      this.playProceduralMusicStep(mood, step);
      step = (step + 1) % 32;
    }, intervalMs);
  }

  public async startCustomMusic(url: string): Promise<boolean> {
    this.stopMusic();
    this.init();
    if (!this.ctx || !this.musicGain) return false;

    const token = ++this.customMusicToken;
    this.isMusicPlaying = true;
    try {
      let buffer = this.audioBufferCache.get(url);
      if (!buffer) {
        const res = await fetch(url);
        const ab = await res.arrayBuffer();
        buffer = await this.ctx.decodeAudioData(ab.slice(0));
        this.audioBufferCache.set(url, buffer);
      }
      if (token !== this.customMusicToken || !this.isMusicPlaying || !this.ctx || !this.musicGain) {
        return false;
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(this.musicGain);
      this.customMusicSource = source;
      this.applyMusicGain();
      source.start(0);
      return true;
    } catch (err) {
      console.warn("Failed to play custom BGM track:", err);
      this.isMusicPlaying = false;
      return false;
    }
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    this.customMusicToken++;
    if (this.musicIntervalId) {
      clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
    if (this.customMusicSource) {
      try {
        this.customMusicSource.stop();
        this.customMusicSource.disconnect();
      } catch {
        // Ignore already-stopped errors
      }
      this.customMusicSource = null;
    }
  }

  private playProceduralMusicStep(mood: MusicMood, step: number) {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;

    // Generate chords, bassline, and drum percussions based on genre
    switch (mood) {
      case "synthwave": {
        // Bassline on every 8th note
        const bassNotes = [55, 55, 65.4, 65.4, 73.4, 73.4, 49, 49]; // A1, C2, D2, G1
        const chordIndex = Math.floor(step / 8) % 4;
        const currentBass = bassNotes[chordIndex * 2 + (step % 2)];

        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        const bassFilter = this.ctx.createBiquadFilter();

        bassOsc.type = "sawtooth";
        bassOsc.frequency.setValueAtTime(currentBass, t);

        bassFilter.type = "lowpass";
        bassFilter.frequency.setValueAtTime(800, t);
        bassFilter.frequency.exponentialRampToValueAtTime(150, t + 0.18);

        bassGain.gain.setValueAtTime(0.2, t);
        bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

        bassOsc.connect(bassFilter);
        bassFilter.connect(bassGain);
        bassGain.connect(this.musicGain);

        bassOsc.start(t);
        bassOsc.stop(t + 0.2);

        // Hi-hat on offbeats
        if (step % 2 === 1) {
          this.triggerSubtleHat(t);
        }
        break;
      }

      case "lofi": {
        // Soft electric piano style chord on every 4 steps
        if (step % 4 === 0) {
          const lofiChords = [
            [261.6, 329.6, 392.0, 493.9], // Cmaj7
            [220.0, 261.6, 329.6, 392.0], // Am7
            [174.6, 220.0, 261.6, 329.6], // Fmaj7
            [196.0, 246.9, 293.7, 349.2], // G7
          ];
          const chord = lofiChords[Math.floor(step / 8) % 4];
          chord.forEach((freq) => {
            if (!this.ctx || !this.musicGain) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, t);

            filter.type = "lowpass";
            filter.frequency.setValueAtTime(700, t);

            gain.gain.setValueAtTime(0.04, t);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.musicGain);

            osc.start(t);
            osc.stop(t + 0.9);
          });
        }
        break;
      }

      case "suspense": {
        // Deep drone and pulse
        if (step % 8 === 0) {
          const droneOsc = this.ctx.createOscillator();
          const droneGain = this.ctx.createGain();
          const droneFilter = this.ctx.createBiquadFilter();

          droneOsc.type = "sawtooth";
          droneOsc.frequency.setValueAtTime(43.65, t); // F1

          droneFilter.type = "lowpass";
          droneFilter.frequency.setValueAtTime(250, t);

          droneGain.gain.setValueAtTime(0.001, t);
          droneGain.gain.linearRampToValueAtTime(0.18, t + 0.4);
          droneGain.gain.exponentialRampToValueAtTime(0.001, t + 1.8);

          droneOsc.connect(droneFilter);
          droneFilter.connect(droneGain);
          droneGain.connect(this.musicGain);

          droneOsc.start(t);
          droneOsc.stop(t + 1.8);
        }
        break;
      }

      case "epic": {
        // Cinematic brass-like chord swells + deep timpani pulse
        const epicChords = [
          [110.0, 164.81, 220.0, 261.63], // Am
          [87.31, 130.81, 174.61, 220.0], // F
          [130.81, 196.0, 261.63, 329.63], // C
          [98.0, 146.83, 196.0, 246.94], // G
        ];
        if (step % 8 === 0) {
          const chord = epicChords[Math.floor(step / 8) % epicChords.length];
          chord.forEach((freq) => {
            if (!this.ctx || !this.musicGain) return;
            const osc = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const gain = this.ctx.createGain();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(freq, t);
            filter.type = "lowpass";
            filter.frequency.setValueAtTime(420, t);
            filter.frequency.exponentialRampToValueAtTime(950, t + 0.65);
            filter.frequency.exponentialRampToValueAtTime(320, t + 1.5);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.06, t + 0.35);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 1.55);
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.musicGain);
            osc.start(t);
            osc.stop(t + 1.6);
          });
        }
        if (step % 4 === 0 || step % 8 === 6) {
          // Deep orchestral timpani hit
          const kick = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          kick.type = "sine";
          kick.frequency.setValueAtTime(95, t);
          kick.frequency.exponentialRampToValueAtTime(36, t + 0.25);
          gain.gain.setValueAtTime(0.28, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
          kick.connect(gain);
          gain.connect(this.musicGain);
          kick.start(t);
          kick.stop(t + 0.34);
        }
        break;
      }

      case "upbeat": {
        // Energetic bright arpeggio + clean four-on-the-floor kick & hat
        const arp = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 440.0, 523.25];
        const freq = arp[step % arp.length];
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 0.18);

        if (step % 2 === 0) {
          const kick = this.ctx.createOscillator();
          const kGain = this.ctx.createGain();
          kick.type = "sine";
          kick.frequency.setValueAtTime(135, t);
          kick.frequency.exponentialRampToValueAtTime(48, t + 0.1);
          kGain.gain.setValueAtTime(0.2, t);
          kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
          kick.connect(kGain);
          kGain.connect(this.musicGain);
          kick.start(t);
          kick.stop(t + 0.14);
        } else {
          this.triggerSubtleHat(t);
        }
        break;
      }

      case "ambient":
      default: {
        // Cosmic ambient pad
        if (step % 8 === 0) {
          const padNotes = [196.0, 293.66, 392.0]; // G3, D4, G4
          padNotes.forEach((freq) => {
            if (!this.ctx || !this.musicGain) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, t);

            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.05, t + 0.3);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 1.6);

            osc.connect(gain);
            gain.connect(this.musicGain);

            osc.start(t);
            osc.stop(t + 1.6);
          });
        }
        break;
      }
    }
  }

  private triggerSubtleHat(t: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = "square";
    osc.frequency.setValueAtTime(7500, t);

    filter.type = "highpass";
    filter.frequency.setValueAtTime(6000, t);

    gain.gain.setValueAtTime(0.03, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(t);
    osc.stop(t + 0.04);
  }

  // --- Voiceover & Speech Synthesis Manager (Neural WAV + Free Browser Speech) ---
  public getAllVoices(): SpeechSynthesisVoice[] {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return [];
    }
    return window.speechSynthesis.getVoices();
  }

  public getVoices(): SpeechSynthesisVoice[] {
    const all = this.getAllVoices();
    // Prioritize English voices, neural/natural where available
    return all.filter((v) => v.lang.startsWith("en") || v.lang === "");
  }

  public getBanglaVoices(): SpeechSynthesisVoice[] {
    const all = this.getAllVoices();
    return all.filter(
      (v) =>
        v.lang.toLowerCase().startsWith("bn") ||
        v.name.toLowerCase().includes("bangla") ||
        v.name.toLowerCase().includes("bengali")
    );
  }

  /**
   * Plays a WAV/MP3 data URL or object URL directly through Web Audio API so it is
   * heard on speakers AND captured into the MediaRecorder video export stream.
   */
  public async playAudioUrl(
    url: string,
    rate = 1.0,
    volume = 1.0,
    onProgress?: (progress: number, elapsedSec: number, durationSec: number) => void,
    onEnd?: () => void
  ): Promise<number> {
    this.stopSpeech();
    this.init();
    if (!this.ctx || !this.voiceGain) {
      if (onEnd) onEnd();
      return 0;
    }

    const token = ++this.currentPlaybackToken;

    let buffer = this.audioBufferCache.get(url);
    if (!buffer) {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      buffer = await this.ctx.decodeAudioData(arrayBuffer.slice(0));
      this.audioBufferCache.set(url, buffer);
    }

    // Cancelled while decoding
    if (token !== this.currentPlaybackToken || !this.ctx || !this.voiceGain) {
      return 0;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const safeRate = Math.max(0.7, Math.min(1.5, rate));
    source.playbackRate.value = safeRate;
    this.voiceGain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime, 0.02);

    source.connect(this.voiceGain);
    this.activeBufferSource = source;

    const effectiveDurationSec = buffer.duration / safeRate;
    const startCtxTime = this.ctx.currentTime;

    if (onProgress) {
      const tick = () => {
        if (token !== this.currentPlaybackToken || !this.ctx) return;
        const elapsed = Math.max(0, this.ctx.currentTime - startCtxTime);
        const progress = Math.min(1, elapsed / Math.max(0.1, effectiveDurationSec));
        onProgress(progress, elapsed, effectiveDurationSec);
        if (progress < 1 && this.activeBufferSource === source) {
          this.bufferProgressRafId = requestAnimationFrame(tick);
        }
      };
      this.bufferProgressRafId = requestAnimationFrame(tick);
    }

    source.onended = () => {
      if (this.activeBufferSource === source) {
        this.activeBufferSource = null;
      }
      if (this.bufferProgressRafId !== null) {
        cancelAnimationFrame(this.bufferProgressRafId);
        this.bufferProgressRafId = null;
      }
      if (token === this.currentPlaybackToken) {
        this.duckMusic(false);
        if (onEnd) onEnd();
      }
    };

    this.duckMusic(true);
    source.start(0);
    return effectiveDurationSec;
  }

  public speak(
    text: string,
    voiceName?: string,
    rate = 1.05,
    pitch = 1.0,
    onBoundary?: (charIndex: number, word: string) => void,
    onEnd?: () => void,
    lang?: string
  ): SpeechSynthesisUtterance | null {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      if (onEnd) onEnd();
      return null;
    }

    this.stopSpeech();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = Math.max(0.7, Math.min(1.5, rate));
    utterance.pitch = Math.max(0.7, Math.min(1.4, pitch));
    if (lang) {
      utterance.lang = lang;
    }

    const allVoices = this.getAllVoices();
    const isBanglaLang = (lang || "").toLowerCase().startsWith("bn") || /[\u0980-\u09FF]/.test(text);

    if (voiceName) {
      const match = allVoices.find((v) => v.name === voiceName);
      if (match) {
        utterance.voice = match;
      }
    }

    if (!utterance.voice && isBanglaLang) {
      const bnVoices = this.getBanglaVoices();
      const preferredBn =
        (lang && bnVoices.find((v) => v.lang.toLowerCase() === lang.toLowerCase())) ||
        bnVoices.find((v) => v.name.toLowerCase().includes("google")) ||
        bnVoices[0];
      if (preferredBn) {
        utterance.voice = preferredBn;
        utterance.lang = preferredBn.lang;
      } else {
        utterance.lang = lang || "bn-BD";
      }
    } else if (!utterance.voice && allVoices.length > 0) {
      const enVoices = this.getVoices();
      const preferred = enVoices.find(
        (v) =>
          v.name.includes("Natural") ||
          v.name.includes("Google") ||
          v.name.includes("Samantha") ||
          v.name.includes("Daniel")
      );
      if (preferred) utterance.voice = preferred;
    }

    // Word boundary event for dynamic karaoke captions
    utterance.onboundary = (e) => {
      if (e.name === "word") {
        const textBefore = text.slice(e.charIndex);
        const match = textBefore.match(/^\S+/);
        const word = match ? match[0] : "";
        if (onBoundary) {
          onBoundary(e.charIndex, word);
        }
      }
    };

    utterance.onend = () => {
      this.duckMusic(false);
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      console.warn("Speech synthesis notice:", e);
      this.duckMusic(false);
      if (onEnd) onEnd();
    };

    this.duckMusic(true);
    window.speechSynthesis.speak(utterance);
    return utterance;
  }

  public stopSpeech() {
    this.currentPlaybackToken++;
    this.duckMusic(false);

    if (this.bufferProgressRafId !== null) {
      cancelAnimationFrame(this.bufferProgressRafId);
      this.bufferProgressRafId = null;
    }

    if (this.activeBufferSource) {
      try {
        this.activeBufferSource.onended = null;
        this.activeBufferSource.stop();
        this.activeBufferSource.disconnect();
      } catch {
        // Ignore already-stopped source errors
      }
      this.activeBufferSource = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioEngine = new AudioEngine();
