import React from "react";
import {
  X,
  Download,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import confetti from "canvas-confetti";
import { BrandKit, RenderState, StudioSettings, VideoProject } from "../types/studio";
import { VideoExporter } from "../services/videoExporter";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  renderState: RenderState;
  onStartExport: () => void;
  onCancelExport: () => void;
  project: VideoProject;
  settings?: StudioSettings;
  brandKit?: BrandKit;
}

function safeFileSlug(title: string): string {
  const cleaned = (title || "AutoStudio_Video")
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  return cleaned || "AutoStudio_Video";
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  renderState,
  onStartExport,
  onCancelExport,
  project,
  settings,
  brandKit,
}) => {
  // Trigger celebration confetti when export completes (must run unconditionally before early return)
  React.useEffect(() => {
    if (isOpen && renderState.progress === 100 && renderState.downloadUrl) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
    }
  }, [isOpen, renderState.progress, renderState.downloadUrl]);

  if (!isOpen) return null;

  // Handle Subtitle Download (.SRT)
  const handleDownloadSRT = () => {
    const srt = VideoExporter.generateSRT(project);
    const blob = new Blob([srt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeFileSlug(project.title)}_subtitles.srt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Handle Subtitle Download (.VTT)
  const handleDownloadVTT = () => {
    const vtt = VideoExporter.generateVTT(project);
    const blob = new Blob([vtt], { type: "text/vtt;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeFileSlug(project.title)}_subtitles.vtt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Handle Thumbnail Download (.PNG)
  const handleDownloadThumbnail = () => {
    const dataUrl = VideoExporter.generateThumbnail(project, settings, brandKit);
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${safeFileSlug(project.title)}_cover.png`;
    a.click();
  };

  const isCompleted = renderState.progress === 100 && renderState.downloadUrl;
  const exportExt = renderState.videoBlob?.type?.includes("mp4") ? "mp4" : "webm";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-6 text-zinc-100">
        {/* Close Button */}
        {!renderState.isRendering && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-3 mb-5">
          <div className="h-10 w-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              {isCompleted
                ? "Video Export Complete!"
                : renderState.isRendering
                ? "Exporting Video in Real-Time..."
                : "Export Video (100% Free)"}
            </h3>
            <p className="text-xs text-zinc-400">
              {project.aspectRatio} Aspect Ratio • {project.scenes.length} Scenes •{" "}
              {settings?.watermarkEnabled && settings?.watermarkText?.trim()
                ? `Watermark: ${settings.watermarkText.trim()}`
                : "No Watermark"}
            </p>
          </div>
        </div>

        {/* State 1: Ready to Export */}
        {!renderState.isRendering && !isCompleted && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl border border-zinc-800 bg-zinc-900/50 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-300">
                <span>Video Format:</span>
                <span className="font-mono font-semibold text-white">WebM / MP4 (H.264 / VP9)</span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Resolution:</span>
                <span className="font-mono font-semibold text-white">
                  {project.aspectRatio === "9:16" ? "1080 x 1920 (FHD Vertical)" : project.aspectRatio === "1:1" ? "1080 x 1080" : "1920 x 1080 (1080p)"}
                </span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Captions:</span>
                <span className="font-mono font-semibold text-indigo-400 capitalize">{project.captionStyle} Style (Burned-in)</span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Total Export Cost:</span>
                <span className="font-mono font-bold text-emerald-400">$0.00 / FREE</span>
              </div>
            </div>

            <p className="text-[11px] text-zinc-400 leading-relaxed">
              AutoStudio renders moving scenes, captions, and procedural music on your device. Browser speech is preview-only and is not recorded; attach audio or configure neural TTS to include narration.
            </p>

            <button
              onClick={onStartExport}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Start In-Browser Render</span>
            </button>
          </div>
        )}

        {/* State 2: Rendering in Progress */}
        {renderState.isRendering && (
          <div className="space-y-4 py-2">
            <div>
              <div className="flex justify-between text-xs mb-1.5 font-medium">
                <span className="text-zinc-300">{renderState.statusMessage}</span>
                <span className="font-mono text-indigo-400 font-bold">{renderState.progress}%</span>
              </div>
              <div className="h-2.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-full transition-all duration-200"
                  style={{ width: `${renderState.progress}%` }}
                />
              </div>
            </div>

            <p className="text-[11px] text-zinc-500 text-center italic">
              Please keep this tab open while the canvas compositor and audio synthesizer encode your video...
            </p>

            <button
              onClick={onCancelExport}
              className="w-full py-2 rounded-lg border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel Render
            </button>
          </div>
        )}

        {/* State 3: Export Complete */}
        {isCompleted && (
          <div className="space-y-4 py-1">
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2.5 text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Your video is rendered and ready to download.</span>
            </div>

            {renderState.warnings?.map((warning) => (
              <div
                key={warning}
                className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-amber-200 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{warning}</span>
              </div>
            ))}

            {/* Video preview player */}
            {renderState.downloadUrl && (
              <div className="rounded-xl overflow-hidden border border-zinc-800 bg-black aspect-video max-h-48 flex items-center justify-center">
                <video
                  src={renderState.downloadUrl}
                  controls
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            {/* Download Buttons */}
            <div className="space-y-2">
              <a
                href={renderState.downloadUrl!}
                download={`${safeFileSlug(project.title)}.${exportExt}`}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer text-center"
              >
                <Download className="w-4 h-4" />
                <span>Download Video ({renderState.videoBlob ? `${(renderState.videoBlob.size / (1024 * 1024)).toFixed(1)} MB` : "Ready"})</span>
              </a>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={handleDownloadSRT}
                  className="py-2.5 px-2 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-indigo-400" />
                  <span>.SRT</span>
                </button>

                <button
                  onClick={handleDownloadVTT}
                  className="py-2.5 px-2 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-cyan-400" />
                  <span>.VTT</span>
                </button>

                <button
                  onClick={handleDownloadThumbnail}
                  className="py-2.5 px-2 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                  <span>Cover</span>
                </button>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors text-center"
            >
              Close & Continue Editing
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
