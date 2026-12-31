import React, { useEffect, useRef, useState } from "react";
import {
  FolderKanban,
  Save,
  Plus,
  Trash2,
  Copy,
  FolderOpen,
  Search,
  Image as ImageIcon,
  Download,
  FileText,
  Palette,
  Check,
  Upload,
  RotateCcw,
  Sparkles,
  Clapperboard,
} from "lucide-react";
import {
  AspectRatio,
  BrandKit,
  LogoPosition,
  SavedProjectEntry,
  VideoProject,
} from "../types/studio";
import {
  deleteProjectFromLibrary,
  duplicateProjectInLibrary,
  listSavedProjects,
  saveProjectToLibrary,
} from "../services/projectLibrary";
import { VideoExporter } from "../services/videoExporter";
import {
  DEFAULT_CHANNEL_LOGO_URL,
  resetBrandKit,
} from "../services/brandKit";

function safeSlug(text: string): string {
  return (
    (text || "AutoStudio_Video")
      .trim()
      .replace(/[^\p{L}\p{N}_-]+/gu, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "AutoStudio_Video"
  );
}

// -----------------------------------------------------------------------------
// 1. MULTI-PROJECT LIBRARY PANEL
// -----------------------------------------------------------------------------
export const ProjectLibraryPanel: React.FC<{
  project: VideoProject;
  onLoadProject: (proj: VideoProject) => void;
  onNewProject: () => void;
  onLoadSample?: () => void;
}> = ({ project, onLoadProject, onNewProject, onLoadSample }) => {
  const [entries, setEntries] = useState<SavedProjectEntry[]>(() =>
    listSavedProjects()
  );
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const handleSaveCurrent = () => {
    const updated = saveProjectToLibrary(project);
    setEntries(updated);
    flash("Project saved to library!");
  };

  const handleDuplicate = (id: string) => {
    setEntries(duplicateProjectInLibrary(id));
    flash("Project duplicated.");
  };

  const handleDelete = (id: string) => {
    setEntries(deleteProjectFromLibrary(id));
    flash("Project removed.");
  };

  const filtered = entries.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500/15 to-cyan-500/10 border border-indigo-500/30 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <FolderKanban className="w-4 h-4 text-indigo-300" />
            Project Library
          </div>
          <span className="text-[10px] font-mono text-indigo-200">
            {entries.length} saved
          </span>
        </div>
        <p className="text-[11px] text-zinc-300 leading-relaxed">
          Save multiple video projects locally and switch between them anytime.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleSaveCurrent}
            className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Current
          </button>
          <button
            onClick={onNewProject}
            className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Project
          </button>
        </div>
        {onLoadSample && (
          <button
            onClick={() => {
              onLoadSample();
              flash("ইসলামী গল্প স্যাম্পল লোড হয়েছে!");
            }}
            className="w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Load Islamic Story: ইউসুফ (আ.)—ধৈর্য
          </button>
        )}
        {toast && (
          <div className="text-[11px] text-emerald-300 font-medium flex items-center gap-1">
            <Check className="w-3.5 h-3.5" />
            {toast}
          </div>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search saved projects..."
          className="w-full rounded-lg bg-zinc-900 border border-zinc-800 pl-8 pr-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
        />
      </div>

      {/* Saved List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800 text-center space-y-1">
            <div className="text-xs font-semibold text-zinc-300">
              No saved projects yet
            </div>
            <div className="text-[11px] text-zinc-500">
              Click &ldquo;Save Current&rdquo; to store this project in your library.
            </div>
          </div>
        ) : (
          filtered.map((item) => {
            const isCurrent = item.id === project.id;
            const dateLabel = (() => {
              try {
                return new Date(item.updatedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                });
              } catch {
                return "";
              }
            })();
            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl border space-y-2 ${
                  isCurrent
                    ? "bg-indigo-600/15 border-indigo-500/50"
                    : "bg-zinc-900 border-zinc-800"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">
                      {item.sceneCount} scenes • {item.durationSec}s •{" "}
                      {item.aspectRatio} • {item.language.toUpperCase()}
                      {dateLabel ? ` • ${dateLabel}` : ""}
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-500/30 text-indigo-200 shrink-0">
                      Open
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      onLoadProject(item.project);
                      flash(`Loaded "${item.title}"`);
                    }}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-zinc-800 hover:bg-indigo-600 text-zinc-100 text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    <FolderOpen className="w-3 h-3" />
                    Open
                  </button>
                  <button
                    onClick={() => handleDuplicate(item.id)}
                    className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                    title="Duplicate"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// -----------------------------------------------------------------------------
// 2. THUMBNAIL / COVER MAKER + SUBTITLE EXPORT (.SRT / .VTT)
// -----------------------------------------------------------------------------
const ACCENT_PRESETS = [
  { name: "Gold", hex: "#eab308" },
  { name: "Crimson", hex: "#ef4444" },
  { name: "Cyan", hex: "#06b6d4" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Violet", hex: "#a855f7" },
];

export const ThumbnailMakerPanel: React.FC<{
  project: VideoProject;
  brandKit: BrandKit;
}> = ({ project, brandKit }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [headline, setHeadline] = useState(
    project.scenes[0]?.calloutTitle || project.title || "অজানা রহস্য"
  );
  const [subtitle, setSubtitle] = useState(
    project.scenes[0]?.calloutStat || brandKit.tagline
  );
  const [badgeText, setBadgeText] = useState(brandKit.channelName);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [coverRatio, setCoverRatio] = useState<AspectRatio>(
    project.aspectRatio === "9:16" ? "9:16" : "16:9"
  );
  const [accent, setAccent] = useState(brandKit.accentColor || "#eab308");
  const [includeLogo, setIncludeLogo] = useState(true);
  const [subMessage, setSubMessage] = useState<string | null>(null);

  const selectedScene = project.scenes[sceneIdx] || project.scenes[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dims =
      coverRatio === "16:9"
        ? { w: 1280, h: 720 }
        : coverRatio === "1:1"
        ? { w: 1080, h: 1080 }
        : { w: 1080, h: 1920 };
    canvas.width = dims.w;
    canvas.height = dims.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;

    const loadImg = (src?: string): Promise<HTMLImageElement | null> => {
      if (!src) return Promise.resolve(null);
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
    };

    const drawCover = async () => {
      const [bgImg, logoImg] = await Promise.all([
        loadImg(selectedScene?.imageUrl),
        includeLogo ? loadImg(brandKit.logoUrl) : Promise.resolve(null),
      ]);
      if (cancelled) return;

      const { w, h } = dims;
      // Base rich mystery gradient
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, "#05070e");
      bgGrad.addColorStop(0.55, "#0f172a");
      bgGrad.addColorStop(1, "#020308");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Scene background photo (cover crop)
      if (bgImg) {
        const imgRatio = bgImg.width / bgImg.height;
        const canvasRatio = w / h;
        let dw = w;
        let dh = h;
        if (imgRatio > canvasRatio) {
          dw = h * imgRatio;
        } else {
          dh = w / imgRatio;
        }
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
        ctx.restore();
      }

      // Dramatic vignette + accent glow
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.35, 30, w * 0.5, h * 0.5, w * 0.7);
      glow.addColorStop(0, `${accent}33`);
      glow.addColorStop(0.6, "rgba(0,0,0,0.48)");
      glow.addColorStop(1, "rgba(0,0,0,0.92)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Accent frame border
      const borderPad = Math.round(Math.min(w, h) * 0.03);
      ctx.strokeStyle = `${accent}cc`;
      ctx.lineWidth = Math.max(4, Math.round(Math.min(w, h) * 0.006));
      ctx.strokeRect(borderPad, borderPad, w - borderPad * 2, h - borderPad * 2);

      // Channel Logo badge
      if (logoImg) {
        const lSize = Math.round(Math.min(w, h) * (coverRatio === "16:9" ? 0.2 : 0.16));
        const lx = coverRatio === "16:9" ? w - borderPad - lSize - 24 : (w - lSize) / 2;
        const ly = coverRatio === "16:9" ? borderPad + 24 : Math.round(h * 0.14);

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.75)";
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(lx + lSize / 2, ly + lSize / 2, lSize / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(logoImg, lx, ly, lSize, lSize);
        ctx.restore();

        ctx.beginPath();
        ctx.arc(lx + lSize / 2, ly + lSize / 2, lSize / 2, 0, Math.PI * 2);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 6;
        ctx.stroke();
      }

      // Badge pill
      const badgeFontSize = Math.round(Math.min(w, h) * 0.036);
      const textX = coverRatio === "16:9" ? borderPad + 54 : w / 2;
      const textAlign: CanvasTextAlign = coverRatio === "16:9" ? "left" : "center";
      const badgeY =
        coverRatio === "16:9" ? Math.round(h * 0.28) : Math.round(h * 0.42);

      if (badgeText.trim()) {
        ctx.font = `800 ${badgeFontSize}px 'Noto Sans Bengali', 'Plus Jakarta Sans', sans-serif`;
        const bw = ctx.measureText(badgeText.trim()).width + 44;
        const bh = Math.round(badgeFontSize * 1.65);
        const bx = textAlign === "left" ? textX : w / 2 - bw / 2;

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(bx, badgeY - bh / 2, bw, bh, 12);
        ctx.fill();

        ctx.fillStyle = "#09090b";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText.trim(), bx + bw / 2, badgeY + 1);
      }

      // Headline (auto-wrap & fit)
      const maxTextW =
        coverRatio === "16:9" ? Math.round(w * 0.66) : Math.round(w * 0.84);
      const headSize = Math.round(Math.min(w, h) * (coverRatio === "16:9" ? 0.115 : 0.095));
      ctx.font = `900 ${headSize}px 'Noto Sans Bengali', 'Plus Jakarta Sans', sans-serif`;
      const words = (headline.trim() || "ROHOSYORAJ").split(/\s+/);
      const lines: string[] = [];
      let current = "";
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxTextW && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
      const shownLines = lines.slice(0, 3);

      const lineH = Math.round(headSize * 1.18);
      let startY = badgeY + Math.round(headSize * 1.15);

      ctx.textAlign = textAlign;
      ctx.textBaseline = "middle";
      shownLines.forEach((ln) => {
        ctx.lineWidth = Math.max(8, Math.round(headSize * 0.12));
        ctx.strokeStyle = "#000000";
        ctx.strokeText(ln, textX, startY);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(ln, textX, startY);
        startY += lineH;
      });

      // Subtitle
      if (subtitle.trim()) {
        const subSize = Math.round(Math.min(w, h) * 0.048);
        ctx.font = `700 ${subSize}px 'Noto Sans Bengali', 'Plus Jakarta Sans', sans-serif`;
        ctx.lineWidth = 6;
        ctx.strokeStyle = "rgba(0,0,0,0.85)";
        ctx.strokeText(subtitle.trim(), textX, startY + 26, maxTextW);
        ctx.fillStyle = accent;
        ctx.fillText(subtitle.trim(), textX, startY + 26, maxTextW);
      }
    };

    drawCover();
    return () => {
      cancelled = true;
    };
  }, [headline, subtitle, badgeText, coverRatio, accent, includeLogo, selectedScene, brandKit.logoUrl]);

  const handleDownloadCover = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${safeSlug(headline || project.title)}_thumbnail.png`;
    a.click();
    setSubMessage("Thumbnail PNG downloaded!");
    window.setTimeout(() => setSubMessage(null), 2200);
  };

  const handleDownloadSubtitle = (ext: "srt" | "vtt") => {
    const content =
      ext === "srt"
        ? VideoExporter.generateSRT(project)
        : VideoExporter.generateVTT(project);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeSlug(project.title)}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    setSubMessage(`Downloaded .${ext.toUpperCase()} subtitle file!`);
    window.setTimeout(() => setSubMessage(null), 2200);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-white">
          <ImageIcon className="w-4 h-4 text-amber-400" />
          Thumbnail &amp; Subtitles
        </div>
        <div className="flex gap-1">
          {(["16:9", "9:16", "1:1"] as AspectRatio[]).map((r) => (
            <button
              key={r}
              onClick={() => setCoverRatio(r)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                coverRatio === r
                  ? "bg-amber-500/20 border-amber-400 text-amber-200"
                  : "bg-zinc-900 border-zinc-800 text-zinc-400"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Live Preview Canvas */}
      <div className="rounded-xl overflow-hidden border border-zinc-800 bg-black flex items-center justify-center p-2">
        <canvas
          ref={canvasRef}
          className={`max-h-[240px] w-auto rounded-lg shadow-lg ${
            coverRatio === "16:9"
              ? "aspect-[16/9]"
              : coverRatio === "1:1"
              ? "aspect-square"
              : "aspect-[9/16]"
          }`}
        />
      </div>

      {/* Headline / Subtitle / Badge */}
      <div className="space-y-2.5">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
            Cover Headline (বাংলা / English)
          </label>
          <input
            type="text"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Subtitle Line
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Badge Pill
            </label>
            <input
              type="text"
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
              className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Background Scene
            </label>
            <select
              value={sceneIdx}
              onChange={(e) => setSceneIdx(Number(e.target.value))}
              className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2 py-1.5 text-xs text-white outline-none"
            >
              {project.scenes.map((sc, idx) => (
                <option key={sc.id} value={idx}>
                  Scene {idx + 1}: {(sc.calloutTitle || sc.visualTheme).slice(0, 18)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Accent Color
            </label>
            <div className="flex items-center gap-1.5 pt-1">
              {ACCENT_PRESETS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => setAccent(c.hex)}
                  className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                    accent === c.hex ? "border-white scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                />
              ))}
            </div>
          </div>
        </div>

        <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer pt-1">
          <span>Show Channel Logo on Cover</span>
          <input
            type="checkbox"
            checked={includeLogo}
            onChange={(e) => setIncludeLogo(e.target.checked)}
            className="accent-amber-500"
          />
        </label>
      </div>

      <button
        onClick={handleDownloadCover}
        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Download className="w-4 h-4" />
        Download Cover PNG
      </button>

      {/* Instant Subtitle Export */}
      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-200">
          <FileText className="w-3.5 h-3.5 text-indigo-400" />
          Export Synced Subtitles ({project.scenes.length} scenes)
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => handleDownloadSubtitle("srt")}
            className="py-2 rounded-lg bg-zinc-800 hover:bg-indigo-600 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Download .SRT
          </button>
          <button
            onClick={() => handleDownloadSubtitle("vtt")}
            className="py-2 rounded-lg bg-zinc-800 hover:bg-indigo-600 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Download .VTT
          </button>
        </div>
      </div>

      {subMessage && (
        <div className="text-[11px] text-emerald-300 font-medium flex items-center gap-1 justify-center">
          <Check className="w-3.5 h-3.5" />
          {subMessage}
        </div>
      )}
    </div>
  );
};

// -----------------------------------------------------------------------------
// 3. CHANNEL BRAND KIT & AUTO OUTRO PANEL
// -----------------------------------------------------------------------------
export const BrandKitPanel: React.FC<{
  brandKit: BrandKit;
  onSaveBrandKit: (next: BrandKit) => void;
  onAppendOutro: () => void;
  onApplyWatermark: (text: string) => void;
}> = ({ brandKit, onSaveBrandKit, onAppendOutro, onApplyWatermark }) => {
  const [draft, setDraft] = useState<BrandKit>(brandKit);
  const [copiedDesc, setCopiedDesc] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(brandKit);
  }, [brandKit]);

  const notify = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2200);
  };

  const handleSave = () => {
    onSaveBrandKit(draft);
    notify("Brand Kit saved!");
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDraft((prev) => ({ ...prev, logoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyDescription = async () => {
    try {
      await navigator.clipboard.writeText(draft.description);
      setCopiedDesc(true);
      window.setTimeout(() => setCopiedDesc(false), 2000);
    } catch {
      notify("Select & copy description manually.");
    }
  };

  return (
    <div className="space-y-4">
      {/* Brand Preview Card */}
      <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/15 via-zinc-900 to-zinc-950 border border-amber-500/30 flex items-center gap-3">
        <img
          src={draft.logoUrl || DEFAULT_CHANNEL_LOGO_URL}
          alt={draft.channelName}
          className="w-14 h-14 rounded-full object-cover border-2 shrink-0 bg-black"
          style={{ borderColor: draft.accentColor }}
        />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-white truncate">
            {draft.channelName}
          </div>
          <div className="text-[11px] text-amber-300 truncate">
            {draft.tagline}
          </div>
          <div className="flex gap-1.5 mt-1.5">
            <button
              onClick={() => logoInputRef.current?.click()}
              className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-200 flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-2.5 h-2.5" />
              Logo
            </button>
            <button
              onClick={() => {
                onApplyWatermark(draft.channelName);
                notify("Watermark updated!");
              }}
              className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-[10px] text-amber-200 cursor-pointer"
            >
              Use as Watermark
            </button>
          </div>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            onChange={handleLogoUpload}
            className="hidden"
          />
        </div>
      </div>

      {/* Identity Fields */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
            Channel Name
          </label>
          <input
            type="text"
            value={draft.channelName}
            onChange={(e) => setDraft({ ...draft, channelName: e.target.value })}
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
            Tagline
          </label>
          <input
            type="text"
            value={draft.tagline}
            onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Ready-to-Use YouTube Channel Description */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            YouTube Channel Description
          </label>
          <button
            onClick={handleCopyDescription}
            className="flex items-center gap-1 text-[10px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
          >
            {copiedDesc ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copiedDesc ? "Copied!" : "Copy"}
          </button>
        </div>
        <textarea
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          rows={5}
          className="w-full rounded-xl bg-zinc-900 border border-zinc-700/80 p-2.5 text-[11px] text-zinc-200 leading-relaxed outline-none focus:border-amber-500 resize-none"
        />
      </div>

      {/* Logo Overlay & Accent */}
      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-200">
          <Palette className="w-3.5 h-3.5 text-amber-400" />
          Video Logo Overlay &amp; Accent
        </div>
        <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
          <span>Show circular logo in videos</span>
          <input
            type="checkbox"
            checked={draft.showLogoOverlay}
            onChange={(e) =>
              setDraft({ ...draft, showLogoOverlay: e.target.checked })
            }
            className="accent-amber-500"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-zinc-400 mb-1">
              Logo Position
            </label>
            <select
              value={draft.logoPosition}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  logoPosition: e.target.value as LogoPosition,
                })
              }
              className="w-full rounded-lg bg-zinc-950 border border-zinc-700/80 px-2 py-1.5 text-xs text-white outline-none"
            >
              <option value="top-right">Top Right</option>
              <option value="top-left">Top Left</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-zinc-400 mb-1">
              Brand Accent
            </label>
            <div className="flex items-center gap-1.5 pt-1">
              {ACCENT_PRESETS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => setDraft({ ...draft, accentColor: c.hex })}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                    draft.accentColor === c.hex
                      ? "border-white scale-110"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Auto Outro Preset */}
      <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-200">
          <Clapperboard className="w-3.5 h-3.5 text-fuchsia-400" />
          Subscribe / Follow Outro Scene
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={draft.outroTitle}
            onChange={(e) => setDraft({ ...draft, outroTitle: e.target.value })}
            placeholder="Outro headline"
            className="rounded-lg bg-zinc-950 border border-zinc-700/80 px-2 py-1.5 text-xs text-white outline-none"
          />
          <input
            type="text"
            value={draft.outroSubtitle}
            onChange={(e) => setDraft({ ...draft, outroSubtitle: e.target.value })}
            placeholder="Subtitle"
            className="rounded-lg bg-zinc-950 border border-zinc-700/80 px-2 py-1.5 text-xs text-white outline-none"
          />
        </div>
        <textarea
          value={draft.outroNarration}
          onChange={(e) => setDraft({ ...draft, outroNarration: e.target.value })}
          rows={2}
          className="w-full rounded-lg bg-zinc-950 border border-zinc-700/80 p-2 text-[11px] text-zinc-200 outline-none resize-none"
        />
        <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
          <span>Auto-append outro in AI Video Labs</span>
          <input
            type="checkbox"
            checked={draft.autoAppendOutro}
            onChange={(e) =>
              setDraft({ ...draft, autoAppendOutro: e.target.checked })
            }
            className="accent-fuchsia-500"
          />
        </label>
        <button
          onClick={() => {
            onSaveBrandKit(draft);
            onAppendOutro();
            notify("Outro scene added to timeline!");
          }}
          className="w-full py-2 rounded-lg bg-fuchsia-600/20 hover:bg-fuchsia-600/35 border border-fuchsia-500/40 text-fuchsia-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Add Outro Scene Now
        </button>
      </div>

      {/* Save / Reset */}
      <div className="flex gap-2">
        <button
          onClick={handleSave}
          className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          Save Brand Kit
        </button>
        <button
          onClick={() => {
            const def = resetBrandKit();
            setDraft(def);
            onSaveBrandKit(def);
            notify("Brand Kit reset.");
          }}
          className="px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
          title="Reset to Rohosyoraj Official default"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {savedNotice && (
        <div className="text-[11px] text-emerald-300 font-medium flex items-center gap-1 justify-center">
          <Check className="w-3.5 h-3.5" />
          {savedNotice}
        </div>
      )}
    </div>
  );
};
