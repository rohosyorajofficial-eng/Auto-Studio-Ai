import { BrandKit, VideoProject, StudioSettings } from "../types/studio";
import { getExportBitrate } from "./studioSettings";
import { audioEngine } from "./audioEngine";
import {
  getCanvasDimensions,
  preloadImage,
  preloadVideo,
  renderStudioFrame,
} from "./visualEngine";
import {
  BanglaTtsRateLimitError,
  containsBangla,
  generateBanglaSpeech,
  getVoiceToneRate,
  getVoiceToneStylePrompt,
} from "./banglaVoice";

export interface ExportProgress {
  percent: number;
  currentScene: number;
  totalScenes: number;
  status: string;
}

export class VideoExporter {
  private isExporting = false;

  public async exportVideo(
    project: VideoProject,
    onProgress: (p: ExportProgress) => void,
    settings?: StudioSettings,
    brandKit?: BrandKit
  ): Promise<{ blob: Blob; url: string; filename: string }> {
    this.isExporting = true;

    // Preload all scene images first
    onProgress({
      percent: 5,
      currentScene: 0,
      totalScenes: project.scenes.length,
      status: "Preloading visual assets & fonts...",
    });

    for (const sc of project.scenes) {
      if (sc.videoUrl) {
        try {
          await preloadVideo(sc.videoUrl);
        } catch {
          console.warn("Continuing without video clip for scene", sc.id);
        }
      } else if (sc.imageUrl) {
        try {
          await preloadImage(sc.imageUrl);
        } catch {
          console.warn("Continuing with procedural visual for scene", sc.id);
        }
      }
    }

    if (brandKit?.showLogoOverlay && brandKit.logoUrl) {
      try {
        await preloadImage(brandKit.logoUrl);
      } catch {
        // Continue cleanly without logo overlay if unavailable
      }
    }

    // Initialize Canvas
    const { width, height } = getCanvasDimensions(project.aspectRatio);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;

    // Set up Audio Context and Destination
    audioEngine.init();
    const mediaStreamDest = audioEngine.getMediaStreamDestination();
    const audioTrack = mediaStreamDest ? mediaStreamDest.stream.getAudioTracks()[0] : null;

    // Capture Canvas Stream at 30fps
    const canvasStream = canvas.captureStream(30);
    const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

    if (audioTrack) {
      combinedTracks.push(audioTrack);
    }

    const combinedStream = new MediaStream(combinedTracks);

    // Pick best supported MIME type
    const mimeTypes = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
      "video/mp4",
    ];
    let selectedMime = "";
    for (const mime of mimeTypes) {
      if (MediaRecorder.isTypeSupported(mime)) {
        selectedMime = mime;
        break;
      }
    }

    if (!selectedMime) {
      selectedMime = "video/webm";
    }

    const recorder = new MediaRecorder(combinedStream, {
      mimeType: selectedMime,
      videoBitsPerSecond: getExportBitrate(settings?.exportQuality || "high"),
    });

    const recordedChunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        recordedChunks.push(e.data);
      }
    };

    recorder.start(250);

    // Pre-synthesize Bangla neural audio tracks if needed so they are captured inside the video file
    const sceneAudioUrls: (string | undefined)[] = [];
    const useGeminiBangla =
      (project.voiceEngine || "gemini-bangla") === "gemini-bangla";

    let ttsQuotaExhausted = false;
    for (let i = 0; i < project.scenes.length; i++) {
      const sc = project.scenes[i];
      if (sc.customAudioUrl) {
        sceneAudioUrls.push(sc.customAudioUrl);
      } else if (sc.audioDataUrl) {
        sceneAudioUrls.push(sc.audioDataUrl);
      } else if (
        !ttsQuotaExhausted &&
        useGeminiBangla &&
        (project.language === "bn" || containsBangla(sc.narration))
      ) {
        onProgress({
          percent: Math.round(5 + ((i + 1) / project.scenes.length) * 5),
          currentScene: i + 1,
          totalScenes: project.scenes.length,
          status: `Generating Bangla voiceover for Scene ${i + 1}/${project.scenes.length}...`,
        });
        try {
          const res = await generateBanglaSpeech({
            text: sc.narration,
            voice: project.banglaVoice || "Charon",
            dialect: project.banglaDialect || "bn-BD",
            style: getVoiceToneStylePrompt(sc.voiceTone, project.banglaStyle),
          });
          sceneAudioUrls.push(res.dataUrl);
        } catch (err) {
          if (err instanceof BanglaTtsRateLimitError) {
            ttsQuotaExhausted = true;
          }
          sceneAudioUrls.push(undefined);
        }
      } else {
        sceneAudioUrls.push(undefined);
      }
    }

    // Start background music (custom uploaded track preferred) with auto-ducking enabled by default
    audioEngine.setDuckingEnabled(project.bgmDucking !== false);
    audioEngine.setMusicVolume(project.musicVolume);
    if (project.customBgmUrl) {
      const started = await audioEngine.startCustomMusic(project.customBgmUrl);
      if (!started) {
        audioEngine.startMusic(project.musicMood);
      }
    } else {
      audioEngine.startMusic(project.musicMood);
    }

    // Render scenes sequentially
    const totalDuration = project.scenes.reduce((acc, s) => acc + s.durationSec, 0);
    let cumulativeElapsed = 0;

    for (let sIdx = 0; sIdx < project.scenes.length; sIdx++) {
      const scene = project.scenes[sIdx];
      const sceneDuration = scene.durationSec;
      const sceneStartCumulative = cumulativeElapsed;

      // Play scene Sound Effect
      if (scene.sfx && scene.sfx !== "none") {
        audioEngine.playSFX(scene.sfx);
      }

      // Track active spoken word
      const words = scene.narration.trim().split(/\s+/);
      let activeWordIdx = 0;

      const audioUrl = sceneAudioUrls[sIdx];
      const isBanglaScene =
        project.language === "bn" || containsBangla(scene.narration);

      if (audioUrl) {
        // Play neural WAV directly through Web Audio (captured by MediaRecorder!)
        audioEngine
          .playAudioUrl(
            audioUrl,
            getVoiceToneRate(project.voiceRate, scene.voiceTone),
            project.voiceVolume ?? 1.0,
            (progress) => {
              if (words.length > 0) {
                activeWordIdx = Math.min(
                  words.length - 1,
                  Math.floor(progress * words.length)
                );
              }
            }
          )
          .catch(() => {
            audioEngine.speak(
              scene.narration,
              project.voiceName,
              project.voiceRate,
              project.voicePitch,
              undefined,
              undefined,
              isBanglaScene ? project.banglaDialect || "bn-BD" : undefined
            );
          });
      } else {
        // Speak narration via browser speech synthesis
        audioEngine.speak(
          scene.narration,
          project.voiceName,
          project.voiceRate,
          project.voicePitch,
          (_charIdx, spokenWord) => {
            const cleanSpoken = spokenWord
              .toLowerCase()
              .replace(/[^\p{L}\p{N}]/gu, "");
            if (!cleanSpoken) return;
            const matchIdx = words.findIndex((w) =>
              w.toLowerCase().includes(cleanSpoken)
            );
            if (matchIdx !== -1) {
              activeWordIdx = matchIdx;
            }
          },
          undefined,
          isBanglaScene ? project.banglaDialect || "bn-BD" : undefined
        );
      }

      // Frame loop for this scene's duration
      const startTime = performance.now();
      const sceneDurationMs = sceneDuration * 1000;

      await new Promise<void>((resolve) => {
        const renderLoop = () => {
          if (!this.isExporting) {
            resolve();
            return;
          }

          const elapsedNow = performance.now() - startTime;
          const sceneProgress = Math.min(1.0, elapsedNow / sceneDurationMs);
          const totalElapsed = sceneStartCumulative + elapsedNow / 1000;

          // If speech synthesis boundary isn't supported, estimate active word linearly
          if (activeWordIdx === 0 && words.length > 0) {
            activeWordIdx = Math.min(
              words.length - 1,
              Math.floor(sceneProgress * words.length * 1.1)
            );
          }

          // Render canvas frame
          const sceneCharacter = scene.characterId
            ? project.characters?.find((c) => c.id === scene.characterId)
            : undefined;
          renderStudioFrame({
            ctx,
            width,
            height,
            scene,
            sceneProgress,
            activeWordIndex: activeWordIdx,
            captionStyle: project.captionStyle,
            elapsedTimeSec: totalElapsed,
            character: sceneCharacter,
            colorGrade: project.globalColorGrade || "none",
            letterbox: Boolean(project.letterbox),
            framing: project.globalFraming,
            isPlaying: true,
            watermarkEnabled: settings?.watermarkEnabled ?? true,
            watermarkText: settings?.watermarkText ?? "AutoStudio AI",
            brandLogoUrl: brandKit?.showLogoOverlay ? brandKit.logoUrl : undefined,
            brandLogoPosition: brandKit?.logoPosition,
            brandAccentColor: brandKit?.accentColor,
          });

          // Update Progress
          const overallPercent = Math.min(
            98,
            Math.round(10 + (totalElapsed / totalDuration) * 85)
          );
          onProgress({
            percent: overallPercent,
            currentScene: sIdx + 1,
            totalScenes: project.scenes.length,
            status: `Rendering Scene ${sIdx + 1}/${project.scenes.length}: ${scene.calloutTitle || scene.visualTheme}...`,
          });

          if (elapsedNow < sceneDurationMs) {
            requestAnimationFrame(renderLoop);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(renderLoop);
      });

      // Ensure no lingering narration bleeds into the next scene
      audioEngine.stopSpeech();
      cumulativeElapsed += sceneDuration;
    }

    // Stop music & speech
    audioEngine.stopMusic();
    audioEngine.stopSpeech();

    // Finalize recording
    onProgress({
      percent: 99,
      currentScene: project.scenes.length,
      totalScenes: project.scenes.length,
      status: "Encoding video buffer into container...",
    });

    const finishedPromise = new Promise<{ blob: Blob; url: string; filename: string }>((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: selectedMime });
        const url = URL.createObjectURL(blob);
        const cleanTitle = (project.title || "AutoStudio_Video")
          .trim()
          .replace(/[^\p{L}\p{N}_-]+/gu, "_")
          .replace(/^_+|_+$/g, "")
          .slice(0, 40) || "AutoStudio_Video";
        const ext = selectedMime.includes("mp4") ? "mp4" : "webm";
        const filename = `${cleanTitle}_${project.aspectRatio.replace(":", "x")}.${ext}`;

        onProgress({
          percent: 100,
          currentScene: project.scenes.length,
          totalScenes: project.scenes.length,
          status: "Export complete! Ready for download.",
        });

        resolve({ blob, url, filename });
      };
    });

    recorder.stop();
    return finishedPromise;
  }

  public cancel() {
    this.isExporting = false;
    audioEngine.stopMusic();
    audioEngine.stopSpeech();
  }

  // Generate .SRT Subtitles file
  public static generateSRT(project: VideoProject): string {
    let srt = "";
    let timeAcc = 0;
    let srtIndex = 1;

    project.scenes.forEach((scene) => {
      const words = scene.narration.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        timeAcc += scene.durationSec || 4;
        return;
      }
      const chunkSize = 4;
      const numChunks = Math.ceil(words.length / chunkSize);

      for (let i = 0; i < words.length; i += chunkSize) {
        const chunk = words.slice(i, i + chunkSize).join(" ");
        const chunkDuration = (scene.durationSec || 4) / numChunks;
        const startSec = timeAcc;
        const endSec = timeAcc + chunkDuration;

        srt += `${srtIndex}\n`;
        srt += `${formatTimestamp(startSec, ",")} --> ${formatTimestamp(endSec, ",")}\n`;
        srt += `${chunk}\n\n`;

        timeAcc = endSec;
        srtIndex++;
      }
    });

    return srt;
  }

  // Generate .VTT (WebVTT) Subtitles file
  public static generateVTT(project: VideoProject): string {
    let vtt = "WEBVTT\n\n";
    let timeAcc = 0;

    project.scenes.forEach((scene) => {
      const words = scene.narration.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        timeAcc += scene.durationSec || 4;
        return;
      }
      const chunkSize = 4;
      const numChunks = Math.ceil(words.length / chunkSize);

      for (let i = 0; i < words.length; i += chunkSize) {
        const chunk = words.slice(i, i + chunkSize).join(" ");
        const chunkDuration = (scene.durationSec || 4) / numChunks;
        const startSec = timeAcc;
        const endSec = timeAcc + chunkDuration;

        vtt += `${formatTimestamp(startSec, ".")} --> ${formatTimestamp(endSec, ".")}\n`;
        vtt += `${chunk}\n\n`;

        timeAcc = endSec;
      }
    });

    return vtt;
  }

  // Generate Thumbnail Snapshot
  public static generateThumbnail(
    project: VideoProject,
    settings?: StudioSettings,
    brandKit?: BrandKit
  ): string {
    const { width, height } = getCanvasDimensions(project.aspectRatio);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;

    const firstScene = project.scenes[0] || {
      id: "thumb",
      sceneNumber: 1,
      durationSec: 5,
      narration: project.hook || project.title,
      captionHighlightKeywords: [project.title.split(" ")[0] || "REVEALED"],
      visualPrompt: "Viral cover thumbnail",
      visualTheme: "cosmos",
      cameraMotion: "zoomIn",
      overlayEffect: "vignette",
      sfx: "none",
      calloutTitle: "MUST WATCH",
      calloutStat: "Viral Story",
    };

    const sceneCharacter = firstScene.characterId
      ? project.characters?.find((c) => c.id === firstScene.characterId)
      : undefined;

    renderStudioFrame({
      ctx,
      width,
      height,
      scene: firstScene,
      sceneProgress: 0.4,
      activeWordIndex: 0,
      captionStyle: project.captionStyle,
      elapsedTimeSec: 2.5,
      character: sceneCharacter,
      colorGrade: project.globalColorGrade || "none",
      letterbox: Boolean(project.letterbox),
      framing: project.globalFraming,
      isPlaying: false,
      watermarkEnabled: settings?.watermarkEnabled ?? true,
      watermarkText: settings?.watermarkText ?? "AutoStudio AI",
      brandLogoUrl: brandKit?.showLogoOverlay ? brandKit.logoUrl : undefined,
      brandLogoPosition: brandKit?.logoPosition,
      brandAccentColor: brandKit?.accentColor,
    });

    return canvas.toDataURL("image/png");
  }
}

function formatTimestamp(seconds: number, decimalSep = ","): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  const pad = (n: number, z = 2) => String(n).padStart(z, "0");
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}${decimalSep}${pad(ms, 3)}`;
}
