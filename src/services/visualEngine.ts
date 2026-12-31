import {
  AspectRatio,
  CameraMotion,
  CaptionStyle,
  CharacterProfile,
  ColorGrade,
  LogoPosition,
  OverlayEffect,
  Scene,
  VideoFrameStyle,
  VideoTransition,
  VisualTheme,
} from "../types/studio";

// Cache for stock / B-roll images
const imageCache: Map<string, HTMLImageElement> = new Map();

export function preloadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (imageCache.has(url)) {
      resolve(imageCache.get(url)!);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    img.onload = () => {
      imageCache.set(url, img);
      resolve(img);
    };
    img.onerror = (err) => {
      console.warn("Failed to load image, will use procedural fallback:", url);
      reject(err);
    };
  });
}

// Cache for imported user video clips (.mp4 / .webm / .mov)
const videoCache: Map<string, HTMLVideoElement> = new Map();

export function preloadVideo(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const existing = videoCache.get(url);
    if (existing) {
      resolve(existing);
      return;
    }
    const video = document.createElement("video");
    video.src = url;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.preload = "auto";
    video.onloadeddata = () => {
      videoCache.set(url, video);
      resolve(video);
    };
    video.onerror = (err) => {
      console.warn("Failed to load imported video clip:", url);
      reject(err);
    };
  });
}

export function getCachedVideo(url: string): HTMLVideoElement | undefined {
  return videoCache.get(url);
}

export function syncVideoToFrame(
  url: string,
  sceneProgress: number,
  isPlaying: boolean
): HTMLVideoElement | null {
  const video = videoCache.get(url);
  if (!video || video.readyState < 2) return null;
  if (isPlaying) {
    if (video.paused) {
      video.play().catch(() => {});
    }
  } else {
    if (!video.paused) video.pause();
    if (Number.isFinite(video.duration) && video.duration > 0) {
      const target = Math.min(
        Math.max(0, sceneProgress * video.duration),
        Math.max(0, video.duration - 0.05)
      );
      if (Math.abs(video.currentTime - target) > 0.12) {
        try {
          video.currentTime = target;
        } catch {
          // Ignore seek errors on unseekable blobs
        }
      }
    }
  }
  return video;
}

export function pickStockPhotoForTheme(
  theme: VisualTheme,
  index: number
): string {
  const list =
    CURATED_STOCK_LIBRARY[theme] ||
    CURATED_STOCK_LIBRARY.cosmos;
  return list[index % list.length];
}

// Curated high-res royalty-free photographic B-roll by theme
export const CURATED_STOCK_LIBRARY: Record<string, string[]> = {
  cosmos: [
    "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1543722530-d2c3201371e7?auto=format&fit=crop&w=1200&q=80",
  ],
  cybergrid: [
    "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
  ],
  deepOcean: [
    "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1439405326854-014607f694d7?auto=format&fit=crop&w=1200&q=80",
  ],
  aurora: [
    "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1200&q=80",
  ],
  vintageFilm: [
    "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1493246507139-91e8fad9978e?auto=format&fit=crop&w=1200&q=80",
  ],
  abstractRays: [
    "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1507499739999-097706ad8914?auto=format&fit=crop&w=1200&q=80",
  ],
  minimalistGeo: [
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
  ],
};

// Canvas Resolution Helper
export function getCanvasDimensions(aspectRatio: AspectRatio) {
  switch (aspectRatio) {
    case "9:16":
      return { width: 1080, height: 1920, displayAspect: "aspect-[9/16]" };
    case "1:1":
      return { width: 1080, height: 1080, displayAspect: "aspect-square" };
    case "16:9":
    default:
      return { width: 1920, height: 1080, displayAspect: "aspect-[16/9]" };
  }
}

// Particle state for procedural animations
interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  color: string;
}

const stars: Star[] = Array.from({ length: 220 }, () => ({
  x: (Math.random() - 0.5) * 2000,
  y: (Math.random() - 0.5) * 2000,
  z: Math.random() * 1000 + 10,
  size: Math.random() * 2 + 1,
  color: Math.random() > 0.3 ? "#ffffff" : Math.random() > 0.5 ? "#38bdf8" : "#f472b6",
}));

/**
 * Main Frame Render Function
 */
export function renderStudioFrame({
  ctx,
  width,
  height,
  scene,
  sceneProgress, // 0.0 to 1.0 within current scene
  activeWordIndex,
  captionStyle,
  elapsedTimeSec,
  character,
  colorGrade = "none",
  letterbox = false,
  framing,
  isPlaying = false,
  watermarkEnabled = true,
  watermarkText = "AutoStudio AI",
  brandLogoUrl,
  brandLogoPosition = "top-right",
  brandAccentColor = "#eab308",
}: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  scene: Scene;
  sceneProgress: number;
  activeWordIndex: number;
  captionStyle: CaptionStyle;
  elapsedTimeSec: number;
  character?: CharacterProfile;
  colorGrade?: ColorGrade;
  letterbox?: boolean;
  framing?: VideoFrameStyle;
  isPlaying?: boolean;
  watermarkEnabled?: boolean;
  watermarkText?: string;
  brandLogoUrl?: string;
  brandLogoPosition?: LogoPosition;
  brandAccentColor?: string;
}) {
  const activeGrade: ColorGrade =
    scene.colorGrade && scene.colorGrade !== "none"
      ? scene.colorGrade
      : colorGrade;
  const activeTransition: VideoTransition = scene.transition || "fade";
  const activeFraming: VideoFrameStyle =
    scene.framing && scene.framing !== "full"
      ? scene.framing
      : framing && framing !== "full"
      ? framing
      : scene.letterbox ?? letterbox
      ? "letterbox"
      : "full";

  // Transition window covers the opening ~14% of the scene (skip when paused at frame 0 so preview stays bright)
  const tWin = 0.14;
  const shouldTransition = activeTransition !== "none" && (isPlaying || sceneProgress > 0.005);
  const tRaw = !shouldTransition ? 1 : Math.min(1, Math.max(0, sceneProgress / tWin));
  const tEase = 1 - Math.pow(1 - tRaw, 3);

  // Clear frame
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);

  ctx.save();

  // Clip wipeUp transition vertically as it reveals
  if (activeTransition === "wipeUp" && tRaw < 1) {
    const revealH = Math.round(height * tEase);
    ctx.beginPath();
    ctx.rect(0, height - revealH, width, revealH);
    ctx.clip();
  }

  // Apply directional slide transitions
  if (activeTransition === "slideLeft" && tRaw < 1) {
    ctx.translate(width * (1 - tEase), 0);
  } else if (activeTransition === "slideRight" && tRaw < 1) {
    ctx.translate(-width * (1 - tEase), 0);
  }

  // Compose color grading filter with brief blurDissolve opening
  const baseFilter = getColorGradeFilter(activeGrade);
  if (activeTransition === "blurDissolve" && tRaw < 1) {
    const blurPx = ((1 - tEase) * 14).toFixed(1);
    ctx.filter = baseFilter === "none" ? `blur(${blurPx}px)` : `${baseFilter} blur(${blurPx}px)`;
  } else {
    ctx.filter = baseFilter;
  }

  // Apply subtle snap-zoom punch for zoomFlash transition
  if (activeTransition === "zoomFlash" && tRaw < 1) {
    const punch = 1 + (1 - tEase) * 0.14;
    ctx.translate(width / 2, height / 2);
    ctx.scale(punch, punch);
    ctx.translate(-width / 2, -height / 2);
  }

  // Apply Camera Motion (Ken Burns Pan / Zoom / Tilt / Orbit)
  applyCameraMotion(ctx, width, height, scene.cameraMotion, sceneProgress);

  // Priority 1: Imported user video clip
  const video = scene.videoUrl
    ? syncVideoToFrame(scene.videoUrl, sceneProgress, isPlaying)
    : null;
  // Priority 2: Stock / uploaded image URL
  const img = scene.imageUrl ? imageCache.get(scene.imageUrl) : null;

  if (video && video.videoWidth > 0 && video.videoHeight > 0) {
    drawCoverMedia(ctx, video, video.videoWidth, video.videoHeight, width, height);
    ctx.fillStyle = "rgba(8, 10, 16, 0.30)";
    ctx.fillRect(0, 0, width, height);
  } else if (img && img.complete && img.width > 0) {
    drawCoverMedia(ctx, img, img.width, img.height, width, height);
    ctx.fillStyle = "rgba(10, 10, 15, 0.42)";
    ctx.fillRect(0, 0, width, height);
  } else {
    renderProceduralBackground(ctx, width, height, scene.visualTheme, sceneProgress, elapsedTimeSec);
  }

  // Restore Camera Motion, transition transforms & color filter
  ctx.restore();

  // Render Cinematic Overlays (Film grain, light leaks, vignette, etc.)
  renderCinematicOverlay(ctx, width, height, scene.overlayEffect, sceneProgress, elapsedTimeSec);

  // Render post-overlay transition flashes / glitch bars / fades
  renderTransitionOverlay(ctx, width, height, activeTransition, tRaw, tEase, elapsedTimeSec);

  // Render Video Frame Style (Full, Letterbox, CinemaScope, Rounded Cinema, Polaroid)
  renderVideoFrame(ctx, width, height, activeFraming);

  // Render Scene Callout Badge / Top Banner if present
  if (scene.calloutTitle || scene.calloutStat) {
    renderCalloutBadge(ctx, width, height, scene.calloutTitle, scene.calloutStat);
  }

  if (character) {
    renderCharacterBadge(ctx, width, height, character, sceneProgress);
  }

  // Render Kinetic Karaoke Captions
  renderKaraokeCaptions({
    ctx,
    width,
    height,
    narration: scene.narration,
    activeWordIndex,
    highlightWords: scene.captionHighlightKeywords || [],
    captionStyle,
    sceneProgress,
  });

  // Render subtle branding badge in corner
  if (watermarkEnabled && watermarkText.trim()) {
    renderBrandingWatermark(ctx, width, height, watermarkText.trim());
  }

  // Render optional circular channel logo badge
  if (brandLogoUrl) {
    renderBrandLogoOverlay(ctx, width, height, brandLogoUrl, brandLogoPosition, brandAccentColor);
  }
}

function getColorGradeFilter(grade: ColorGrade): string {
  switch (grade) {
    case "cinematic":
      return "contrast(1.12) saturate(1.15) brightness(0.96)";
    case "noir":
      return "grayscale(1) contrast(1.3) brightness(0.92)";
    case "warm":
      return "sepia(0.28) saturate(1.25) contrast(1.06)";
    case "cyber":
      return "contrast(1.18) saturate(1.45) hue-rotate(-10deg)";
    case "moody":
      return "contrast(1.15) saturate(0.75) brightness(0.86)";
    case "none":
    default:
      return "none";
  }
}

function renderTransitionOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  transition: VideoTransition,
  tRaw: number,
  tEase: number,
  time: number
) {
  if (tRaw >= 1 || transition === "none") return;

  ctx.save();
  if (transition === "fade") {
    ctx.fillStyle = `rgba(0, 0, 0, ${(1 - tEase) * 0.92})`;
    ctx.fillRect(0, 0, w, h);
  } else if (transition === "zoomFlash") {
    ctx.fillStyle = `rgba(255, 255, 255, ${(1 - tEase) * 0.85})`;
    ctx.fillRect(0, 0, w, h);
  } else if (transition === "glitchCut") {
    const intensity = 1 - tRaw;
    for (let i = 0; i < 6; i++) {
      const bandY = Math.abs(Math.sin(time * 90 + i * 2.1)) * h * 0.88;
      const bandH = 12 + Math.abs(Math.cos(time * 60 + i)) * 34;
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(6, 182, 212, ${intensity * 0.55})`
          : `rgba(236, 72, 153, ${intensity * 0.55})`;
      const offsetX = Math.sin(time * 120 + i * 1.7) * 40 * intensity;
      ctx.fillRect(offsetX, bandY, w, bandH);
    }
    ctx.fillStyle = `rgba(255, 255, 255, ${intensity * 0.25})`;
    ctx.fillRect(0, 0, w, h);
  } else if (transition === "wipeUp") {
    const edgeY = h - Math.round(h * tEase);
    const glow = ctx.createLinearGradient(0, edgeY - 24, 0, edgeY + 24);
    glow.addColorStop(0, "rgba(56, 189, 248, 0)");
    glow.addColorStop(0.5, "rgba(56, 189, 248, 0.7)");
    glow.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, edgeY - 24, w, 48);
  }
  ctx.restore();
}

function renderVideoFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  framing: VideoFrameStyle
) {
  if (framing === "full") return;

  ctx.save();
  if (framing === "letterbox") {
    const barH = Math.round(h * 0.068);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
  } else if (framing === "cinemaScope") {
    const barH = Math.round(h * 0.118);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
    // Subtle hairline cinematic accent
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillRect(0, barH, w, 2);
    ctx.fillRect(0, h - barH - 2, w, 2);
  } else if (framing === "roundedCinema") {
    const pad = Math.round(Math.min(w, h) * 0.036);
    const radius = Math.round(Math.min(w, h) * 0.045);
    ctx.fillStyle = "#05070d";
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, radius);
    ctx.fill("evenodd");
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, radius);
    ctx.stroke();
  } else if (framing === "polaroid") {
    const sidePad = Math.round(w * 0.048);
    const topPad = Math.round(h * 0.048);
    const botPad = Math.round(h * 0.115);
    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(0, 0, w, topPad);
    ctx.fillRect(0, h - botPad, w, botPad);
    ctx.fillRect(0, 0, sidePad, h);
    ctx.fillRect(w - sidePad, 0, sidePad, h);
    ctx.strokeStyle = "rgba(24, 24, 27, 0.18)";
    ctx.lineWidth = 3;
    ctx.strokeRect(sidePad, topPad, w - sidePad * 2, h - topPad - botPad);
  }
  ctx.restore();
}

function renderCharacterBadge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  character: CharacterProfile,
  progress: number
) {
  ctx.save();
  const slide = Math.min(1, progress / 0.15);
  const ease = 1 - Math.pow(1 - slide, 3);
  const padX = Math.round(w * 0.04);
  const boxW = Math.min(Math.round(w * 0.58), 460);
  const boxH = Math.round(Math.min(w, h) * 0.095);
  const x = -boxW * (1 - ease) + padX;
  const y = Math.round(h * 0.54);

  ctx.globalAlpha = ease;
  ctx.fillStyle = "rgba(9, 12, 22, 0.82)";
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, boxH / 2);
  ctx.fill();

  ctx.strokeStyle = character.accentColor || "#38bdf8";
  ctx.lineWidth = 3;
  ctx.stroke();

  const avatarR = Math.round(boxH * 0.36);
  const avatarX = x + boxH / 2;
  const avatarY = y + boxH / 2;
  ctx.fillStyle = `${character.accentColor || "#38bdf8"}33`;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `${Math.round(avatarR * 1.15)}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(character.emoji || "🎬", avatarX, avatarY + 2);

  const textX = avatarX + avatarR + 16;
  ctx.textAlign = "left";
  const isNameBn = hasBanglaChars(character.name);
  ctx.font = isNameBn
    ? `700 ${Math.round(boxH * 0.3)}px 'Hind Siliguri', 'Noto Sans Bengali', sans-serif`
    : `700 ${Math.round(boxH * 0.29)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText(character.name.slice(0, 22), textX, y + boxH * 0.38);

  const isRoleBn = hasBanglaChars(character.role);
  ctx.font = isRoleBn
    ? `500 ${Math.round(boxH * 0.22)}px 'Hind Siliguri', 'Noto Sans Bengali', sans-serif`
    : `500 ${Math.round(boxH * 0.21)}px 'JetBrains Mono', monospace`;
  ctx.fillStyle = character.accentColor || "#38bdf8";
  ctx.fillText(character.role.slice(0, 26), textX, y + boxH * 0.68);

  ctx.restore();
}

// 1. Ken Burns Camera Movements
function applyCameraMotion(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  motion: CameraMotion,
  progress: number
) {
  const cx = width / 2;
  const cy = height / 2;

  let scale = 1.0;
  let translateX = 0;
  let translateY = 0;
  let rotation = 0;

  switch (motion) {
    case "zoomIn":
      scale = 1.0 + progress * 0.22;
      break;
    case "zoomOut":
      scale = 1.25 - progress * 0.22;
      break;
    case "panLeft":
      scale = 1.15;
      translateX = (1 - progress * 2) * 60;
      break;
    case "panRight":
      scale = 1.15;
      translateX = (-1 + progress * 2) * 60;
      break;
    case "dramaticPull":
      scale = 1.05 + Math.sin(progress * Math.PI) * 0.2;
      rotation = (progress - 0.5) * 0.03;
      break;
    case "shakeJump": {
      scale = 1.1;
      const shakeMagnitude = (1 - progress) * 8;
      translateX = Math.sin(progress * 40) * shakeMagnitude;
      translateY = Math.cos(progress * 40) * shakeMagnitude;
      break;
    }
    case "slowTiltUp":
      scale = 1.16;
      translateY = (0.5 - progress) * 80;
      break;
    case "orbitDrift":
      scale = 1.14 + Math.sin(progress * Math.PI) * 0.06;
      translateX = Math.cos(progress * Math.PI * 2) * 35;
      translateY = Math.sin(progress * Math.PI * 2) * 22;
      rotation = Math.sin(progress * Math.PI) * 0.018;
      break;
  }

  ctx.translate(cx + translateX, cy + translateY);
  ctx.scale(scale, scale);
  if (rotation !== 0) ctx.rotate(rotation);
  ctx.translate(-cx, -cy);
}

// Draw image or video cover-fit into canvas
function drawCoverMedia(
  ctx: CanvasRenderingContext2D,
  media: CanvasImageSource,
  srcW: number,
  srcH: number,
  w: number,
  h: number
) {
  const mediaRatio = srcW / srcH;
  const canvasRatio = w / h;
  let sWidth = srcW;
  let sHeight = srcH;
  let sx = 0;
  let sy = 0;

  if (mediaRatio > canvasRatio) {
    sWidth = srcH * canvasRatio;
    sx = (srcW - sWidth) / 2;
  } else {
    sHeight = srcW / canvasRatio;
    sy = (srcH - sHeight) / 2;
  }

  ctx.drawImage(media, sx, sy, sWidth, sHeight, 0, 0, w, h);
}

// 2. Procedural Canvas Generators
function renderProceduralBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: VisualTheme,
  progress: number,
  time: number
) {
  switch (theme) {
    case "cosmos": {
      // Cosmic gradient base
      const grad = ctx.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, Math.max(w, h));
      grad.addColorStop(0, "#1e1b4b");
      grad.addColorStop(0.5, "#0f172a");
      grad.addColorStop(1, "#020617");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 3D Starfield warp
      ctx.save();
      const cx = w / 2;
      const cy = h / 2;
      stars.forEach((star) => {
        star.z -= 4.5;
        if (star.z <= 0) {
          star.z = 1000;
          star.x = (Math.random() - 0.5) * 2000;
          star.y = (Math.random() - 0.5) * 2000;
        }

        const k = 400 / star.z;
        const px = star.x * k + cx;
        const py = star.y * k + cy;

        if (px >= 0 && px <= w && py >= 0 && py <= h) {
          const sz = star.size * k * 0.8;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.5, sz), 0, Math.PI * 2);
          ctx.fillStyle = star.color;
          ctx.fill();

          // Star streak
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - (star.x * k * 0.08), py - (star.y * k * 0.08));
          ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
          ctx.lineWidth = Math.max(0.4, sz * 0.5);
          ctx.stroke();
        }
      });
      ctx.restore();
      break;
    }

    case "cybergrid": {
      // Dark cyber background
      ctx.fillStyle = "#030712";
      ctx.fillRect(0, 0, w, h);

      // Glowing horizon glow
      const horizonY = h * 0.65;
      const hGrad = ctx.createRadialGradient(w / 2, horizonY, 10, w / 2, horizonY, w * 0.7);
      hGrad.addColorStop(0, "rgba(236, 72, 153, 0.45)");
      hGrad.addColorStop(0.6, "rgba(99, 102, 241, 0.2)");
      hGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, 0, w, h);

      // Perspective Grid lines
      ctx.save();
      ctx.strokeStyle = "rgba(6, 182, 212, 0.4)";
      ctx.lineWidth = 2;

      // Vertical perspective lines
      const vanishingX = w / 2;
      for (let x = -w * 0.5; x <= w * 1.5; x += w / 10) {
        ctx.beginPath();
        ctx.moveTo(vanishingX, horizonY);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      // Horizontal moving lines
      const gridOffset = (time * 120) % 80;
      for (let y = horizonY; y <= h; y += 40) {
        const adjustedY = y + gridOffset;
        if (adjustedY <= h) {
          ctx.beginPath();
          ctx.moveTo(0, adjustedY);
          ctx.lineTo(w, adjustedY);
          ctx.stroke();
        }
      }
      ctx.restore();
      break;
    }

    case "deepOcean": {
      // Oceanic depth gradient
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#082f49");
      grad.addColorStop(0.5, "#0f172a");
      grad.addColorStop(1, "#020617");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Floating bioluminescent organisms
      for (let i = 0; i < 18; i++) {
        const ox = (Math.sin(time * 0.5 + i * 1.3) * 0.4 + 0.5) * w;
        const oy = ((time * 30 + i * 110) % h);
        const radius = 15 + Math.sin(time + i) * 8;

        const bioGrad = ctx.createRadialGradient(ox, oy, 2, ox, oy, radius * 2.5);
        bioGrad.addColorStop(0, "rgba(45, 212, 191, 0.8)");
        bioGrad.addColorStop(0.4, "rgba(14, 165, 233, 0.3)");
        bioGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.fillStyle = bioGrad;
        ctx.beginPath();
        ctx.arc(ox, oy, radius * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case "aurora": {
      ctx.fillStyle = "#020617";
      ctx.fillRect(0, 0, w, h);

      // Shifting waves of aurora light
      for (let layer = 0; layer < 3; layer++) {
        ctx.beginPath();
        ctx.moveTo(0, h * 0.2);
        for (let x = 0; x <= w; x += 30) {
          const wave = Math.sin(x * 0.004 + time * 1.5 + layer) * 120 +
                       Math.cos(x * 0.008 - time * 0.8) * 80;
          ctx.lineTo(x, h * 0.35 + wave + layer * 70);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();

        const aGrad = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.7);
        if (layer === 0) {
          aGrad.addColorStop(0, "rgba(52, 211, 153, 0.35)");
          aGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        } else if (layer === 1) {
          aGrad.addColorStop(0, "rgba(96, 165, 250, 0.25)");
          aGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        } else {
          aGrad.addColorStop(0, "rgba(192, 132, 252, 0.2)");
          aGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        }
        ctx.fillStyle = aGrad;
        ctx.fill();
      }
      break;
    }

    case "abstractRays": {
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, w, h);

      // Radiant beams rotating from center
      const cx = w / 2;
      const cy = h / 2;
      const numBeams = 16;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.15);

      for (let i = 0; i < numBeams; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const angle1 = (i / numBeams) * Math.PI * 2;
        const angle2 = ((i + 0.5) / numBeams) * Math.PI * 2;
        const beamDist = Math.max(w, h) * 1.4;

        ctx.lineTo(Math.cos(angle1) * beamDist, Math.sin(angle1) * beamDist);
        ctx.lineTo(Math.cos(angle2) * beamDist, Math.sin(angle2) * beamDist);
        ctx.closePath();

        ctx.fillStyle = i % 2 === 0 ? "rgba(245, 158, 11, 0.08)" : "rgba(217, 70, 239, 0.06)";
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case "vintageFilm": {
      // Warm sepia projector backdrop with subtle flicker, dust specks & vertical film scratches
      const flicker = 0.94 + Math.sin(time * 18) * 0.04;
      const grad = ctx.createRadialGradient(
        w / 2,
        h * 0.45,
        w * 0.05,
        w / 2,
        h * 0.5,
        Math.max(w, h) * 0.85
      );
      grad.addColorStop(0, `rgba(120, 88, 52, ${flicker})`);
      grad.addColorStop(0.55, `rgba(54, 38, 24, ${flicker})`);
      grad.addColorStop(1, "rgba(18, 12, 8, 1)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Vertical film projector scratches
      ctx.save();
      ctx.strokeStyle = "rgba(255, 232, 195, 0.14)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const sx = ((Math.sin(time * 11 + i * 7.3) * 0.5 + 0.5) * w);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + Math.sin(time * 3 + i) * 6, h);
        ctx.stroke();
      }
      // Warm drifting dust motes
      ctx.fillStyle = "rgba(255, 224, 178, 0.25)";
      for (let i = 0; i < 28; i++) {
        const dx = (Math.sin(time * 0.7 + i * 1.9) * 0.5 + 0.5) * w;
        const dy = ((time * 22 + i * 73) % h);
        const r = 1.5 + (i % 3);
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case "minimalistGeo":
    default: {
      // Sophisticated dark slate gradient
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#18181b");
      grad.addColorStop(1, "#09090b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Floating 3D isometric wireframe cube
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(time * 0.3);

      const size = Math.min(w, h) * 0.25;
      ctx.strokeStyle = "rgba(129, 140, 248, 0.35)";
      ctx.lineWidth = 3;

      // Hexagonal isometric cube wireframe
      for (let side = 0; side < 6; side++) {
        const rad = (side / 6) * Math.PI * 2;
        const radNext = ((side + 1) / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(rad) * size, Math.sin(rad) * size);
        ctx.lineTo(Math.cos(radNext) * size, Math.sin(radNext) * size);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(rad) * size, Math.sin(rad) * size);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
  }
}

// 3. Cinematic Overlays
function renderCinematicOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  overlay: OverlayEffect,
  progress: number,
  time: number
) {
  // Always render standard subtle film vignette for focus
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.max(w, h) * 0.85);
  vig.addColorStop(0, "rgba(0, 0, 0, 0)");
  vig.addColorStop(1, "rgba(0, 0, 0, 0.75)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  if (overlay === "filmGrain") {
    // Synthetic subtle film grain
    ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
    for (let i = 0; i < 1500; i++) {
      const gx = Math.random() * w;
      const gy = Math.random() * h;
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  } else if (overlay === "glitch") {
    // Cyberpunk horizontal slice glitch
    if (Math.sin(time * 25) > 0.7) {
      const sliceY = (Math.random() * h * 0.8);
      const sliceH = 20 + Math.random() * 40;
      ctx.fillStyle = "rgba(6, 182, 212, 0.25)";
      ctx.fillRect(0, sliceY, w, sliceH);
      ctx.fillStyle = "rgba(236, 72, 153, 0.25)";
      ctx.fillRect(10, sliceY + 4, w, sliceH);
    }
  } else if (overlay === "lightLeaks") {
    // Warm vintage edge glow
    const leakGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, w * 0.7);
    leakGrad.addColorStop(0, "rgba(251, 146, 60, 0.3)");
    leakGrad.addColorStop(0.5, "rgba(244, 63, 94, 0.15)");
    leakGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = leakGrad;
    ctx.fillRect(0, 0, w, h);
  }
}

// Bengali script detector for crisp canvas font shaping
function hasBanglaChars(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

// 4. Callout Badge / Headline at Top
function renderCalloutBadge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  title?: string,
  stat?: string
) {
  if (!title) return;

  const isTitleBn = hasBanglaChars(title);
  const displayTitle = isTitleBn ? title : title.toUpperCase();

  ctx.save();
  const topY = h * 0.12;

  let fontSize = Math.round(w * (isTitleBn ? 0.04 : 0.038));
  const setBadgeFont = (sz: number) => {
    ctx.font = isTitleBn
      ? `700 ${sz}px 'Hind Siliguri', 'Noto Sans Bengali', sans-serif`
      : `bold ${sz}px 'Plus Jakarta Sans', sans-serif`;
  };
  setBadgeFont(fontSize);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const maxPillW = w * 0.88;
  const paddingX = 28;
  let textWidth = ctx.measureText(displayTitle).width;
  if (textWidth + paddingX * 2 > maxPillW && textWidth > 0) {
    fontSize = Math.max(20, Math.floor(fontSize * ((maxPillW - paddingX * 2) / textWidth)));
    setBadgeFont(fontSize);
    textWidth = ctx.measureText(displayTitle).width;
  }
  const pillW = Math.min(maxPillW, textWidth + paddingX * 2);
  const pillH = Math.max(Math.round(w * 0.072), fontSize + 26);
  const pillX = (w - pillW) / 2;

  // Background pill
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.beginPath();
  ctx.roundRect(pillX, topY, pillW, pillH, pillH / 2);
  ctx.fill();

  // Glowing border
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Title text
  ctx.fillStyle = "#ffffff";
  ctx.fillText(displayTitle, w / 2, topY + pillH / 2);

  // Subtitle / stat badge underneath
  if (stat) {
    const isStatBn = hasBanglaChars(stat);
    ctx.font = isStatBn
      ? `600 ${Math.round(w * 0.028)}px 'Hind Siliguri', 'Noto Sans Bengali', sans-serif`
      : `600 ${Math.round(w * 0.024)}px 'JetBrains Mono', monospace`;
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(stat, w / 2, topY + pillH + 26);
  }

  ctx.restore();
}

// 5. Kinetic Karaoke Subtitles (TikTok / Reels Viral Style)
function renderKaraokeCaptions({
  ctx,
  width,
  height,
  narration,
  activeWordIndex,
  highlightWords,
  captionStyle,
  sceneProgress,
}: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  narration: string;
  activeWordIndex: number;
  highlightWords: string[];
  captionStyle: CaptionStyle;
  sceneProgress: number;
}) {
  if (!narration.trim()) return;

  const rawWords = narration.trim().split(/\s+/);
  if (rawWords.length === 0) return;

  // Group words into short 3-5 word chunks so they stay focused on screen
  const chunkSize = 4;
  const currentChunkIndex = Math.floor(activeWordIndex / chunkSize);
  const chunkStart = currentChunkIndex * chunkSize;
  const chunkWords = rawWords.slice(chunkStart, chunkStart + chunkSize);

  if (chunkWords.length === 0) return;

  ctx.save();

  // Position captions in lower third or middle
  const centerY = height * 0.72;

  const isBangla = hasBanglaChars(narration);
  const bnFont = `'Hind Siliguri', 'Noto Sans Bengali', 'Plus Jakarta Sans', sans-serif`;

  // Font sizing responsive to canvas width
  let baseFontSize = Math.round(width * (isBangla ? 0.062 : 0.065));
  const maxCaptionWidth = width * 0.88;

  const cleanToken = (str: string) =>
    str.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const isKeywordMatch = (word: string) => {
    const cleanedWord = cleanToken(word);
    if (!cleanedWord) return false;
    return highlightWords.some((hw) => {
      const cleanedHw = cleanToken(hw);
      return cleanedHw && (cleanedWord.includes(cleanedHw) || cleanedHw.includes(cleanedWord));
    });
  };

  switch (captionStyle) {
    case "hormozi": {
      // Alex Hormozi style: Massive ultra-bold, active word bounces in neon yellow, thick black stroke
      const setHormoziFont = (sz: number) => {
        ctx.font = isBangla
          ? `800 ${sz}px ${bnFont}`
          : `900 ${sz}px 'Plus Jakarta Sans', sans-serif`;
      };
      setHormoziFont(baseFontSize);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Auto-scale down so long Bangla words never clip past canvas edges
      let wordMetrics = chunkWords.map((word) => {
        const display = isBangla ? word : word.toUpperCase();
        return {
          word: display,
          width: ctx.measureText(display + " ").width,
        };
      });
      let totalWidth = wordMetrics.reduce((acc, m) => acc + m.width, 0);
      if (totalWidth > maxCaptionWidth && totalWidth > 0) {
        baseFontSize = Math.max(26, Math.floor(baseFontSize * (maxCaptionWidth / totalWidth)));
        setHormoziFont(baseFontSize);
        wordMetrics = chunkWords.map((word) => {
          const display = isBangla ? word : word.toUpperCase();
          return {
            word: display,
            width: ctx.measureText(display + " ").width,
          };
        });
        totalWidth = wordMetrics.reduce((acc, m) => acc + m.width, 0);
      }

      let currentX = (width - totalWidth) / 2;

      chunkWords.forEach((word, idx) => {
        const globalWordIdx = chunkStart + idx;
        const isActive = globalWordIdx === activeWordIndex;
        const isHighlight = isKeywordMatch(word);

        ctx.save();

        const m = wordMetrics[idx];
        const wordText = m.word;
        const wordCenterX = currentX + m.width / 2;

        if (isActive) {
          // Bounce effect on active word
          ctx.translate(wordCenterX, centerY);
          ctx.scale(1.15, 1.15);
          ctx.translate(-wordCenterX, -centerY);
        }

        // Heavy dark outline
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = Math.round(baseFontSize * 0.16);
        ctx.lineJoin = "round";
        ctx.miterLimit = 2;
        ctx.strokeText(wordText, wordCenterX, centerY);

        // Fill color: Active is neon yellow, highlight is cyan, rest are pure white
        if (isActive) {
          ctx.fillStyle = "#facc15"; // Neon Yellow
        } else if (isHighlight) {
          ctx.fillStyle = "#22d3ee"; // Neon Cyan
        } else {
          ctx.fillStyle = "#ffffff";
        }
        ctx.fillText(wordText, wordCenterX, centerY);

        ctx.restore();

        currentX += m.width;
      });
      break;
    }

    case "cinema": {
      const sentence = chunkWords.join(" ");
      let sz = Math.round(baseFontSize * (isBangla ? 0.9 : 0.85));
      const setFont = (s: number) => {
        ctx.font = isBangla
          ? `600 ${s}px ${bnFont}`
          : `600 ${s}px 'Plus Jakarta Sans', serif`;
      };
      setFont(sz);
      const measuredW = ctx.measureText(sentence).width;
      if (measuredW > maxCaptionWidth && measuredW > 0) {
        sz = Math.max(24, Math.floor(sz * (maxCaptionWidth / measuredW)));
        setFont(sz);
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 4;

      ctx.fillStyle = "#ffffff";
      ctx.fillText(sentence, width / 2, centerY);
      break;
    }

    case "cyber": {
      const sentence = chunkWords
        .map((w, idx) => {
          const globalWordIdx = chunkStart + idx;
          return globalWordIdx === activeWordIndex ? `[ ${w} ]` : w;
        })
        .join(" ");
      let sz = Math.round(baseFontSize * (isBangla ? 0.84 : 0.8));
      const setFont = (s: number) => {
        ctx.font = isBangla
          ? `700 ${s}px ${bnFont}`
          : `700 ${s}px 'JetBrains Mono', monospace`;
      };
      setFont(sz);
      let textW = ctx.measureText(sentence).width;
      if (textW > maxCaptionWidth - 40 && textW > 0) {
        sz = Math.max(22, Math.floor(sz * ((maxCaptionWidth - 40) / textW)));
        setFont(sz);
        textW = ctx.measureText(sentence).width;
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Dark pill backplate
      ctx.fillStyle = "rgba(3, 7, 18, 0.85)";
      ctx.fillRect((width - textW) / 2 - 20, centerY - sz * 0.78, textW + 40, sz * 1.56);

      ctx.strokeStyle = "#06b6d4";
      ctx.lineWidth = 2;
      ctx.strokeRect((width - textW) / 2 - 20, centerY - sz * 0.78, textW + 40, sz * 1.56);

      ctx.fillStyle = "#67e8f9";
      ctx.fillText(sentence, width / 2, centerY);
      break;
    }

    case "pill":
    default: {
      const line = chunkWords.join(" ");
      let sz = Math.round(baseFontSize * (isBangla ? 0.92 : 0.9));
      const setFont = (s: number) => {
        ctx.font = isBangla
          ? `700 ${s}px ${bnFont}`
          : `800 ${s}px 'Plus Jakarta Sans', sans-serif`;
      };
      setFont(sz);
      let textW = ctx.measureText(line).width;
      const pad = 26;
      if (textW + pad * 2 > maxCaptionWidth && textW > 0) {
        sz = Math.max(24, Math.floor(sz * ((maxCaptionWidth - pad * 2) / textW)));
        setFont(sz);
        textW = ctx.measureText(line).width;
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const pillH = Math.max(64, Math.round(sz * 1.42));

      ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
      ctx.beginPath();
      ctx.roundRect((width - textW) / 2 - pad, centerY - pillH / 2, textW + pad * 2, pillH, 16);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.fillText(line, width / 2, centerY);
      break;
    }
  }

  ctx.restore();
}

// 6. Corner Branding Watermark
function renderBrandingWatermark(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  label = "AutoStudio AI"
) {
  ctx.save();
  ctx.font = `600 ${Math.round(w * 0.02)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.textAlign = "right";
  ctx.fillText(label, w - 30, h - 30);
  ctx.restore();
}

// 7. Circular Channel Brand Logo Overlay
function renderBrandLogoOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  logoUrl: string,
  position: LogoPosition,
  accentColor: string
) {
  const img = imageCache.get(logoUrl);
  if (!img || !img.complete || img.naturalWidth === 0) return;

  const size = Math.round(Math.min(w, h) * 0.1);
  const pad = Math.round(Math.min(w, h) * 0.032);
  let x = w - pad - size;
  let y = pad;

  if (position === "top-left") {
    x = pad;
    y = pad;
  } else if (position === "bottom-left") {
    x = pad;
    y = h - pad - size;
  } else if (position === "bottom-right") {
    x = w - pad - size;
    y = h - pad - size - 24;
  }

  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size / 2;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.65)";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(img, x, y, size, size);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(3, Math.round(size * 0.04));
  ctx.strokeStyle = accentColor || "#eab308";
  ctx.stroke();
  ctx.restore();
}
