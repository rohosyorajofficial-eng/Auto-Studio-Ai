import React from "react";
import { X, Check, AlertTriangle, Sparkles, DollarSign, Zap } from "lucide-react";

interface CostComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CostComparisonModal: React.FC<CostComparisonModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-6 text-zinc-100 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              Cost Comparison: Free vs Paid Pipeline
            </h2>
            <p className="text-xs text-zinc-400">
              How AutoStudio AI delivers 100% automated video generation with zero cloud bills.
            </p>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="border border-zinc-800 rounded-xl overflow-hidden mb-5">
          <div className="grid grid-cols-3 bg-zinc-900/90 text-xs font-bold p-3 border-b border-zinc-800">
            <span>Pipeline Layer</span>
            <span className="text-red-400 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Standard Paid Stack
            </span>
            <span className="text-emerald-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              AutoStudio AI (Free)
            </span>
          </div>

          <div className="divide-y divide-zinc-800/80 text-xs">
            <div className="grid grid-cols-3 p-3 items-center">
              <div>
                <span className="font-semibold block text-zinc-200">Script & Storyboard</span>
                <span className="text-[10px] text-zinc-500">LLM Generation</span>
              </div>
              <div className="text-zinc-400">
                GPT-4o API <br />
                <span className="font-mono text-red-400 font-semibold">~$0.03 / script</span>
              </div>
              <div className="text-emerald-400 font-semibold">
                Gemini Helium <br />
                <span className="font-mono text-emerald-400">$0.00 (Free Tier)</span>
              </div>
            </div>

            <div className="grid grid-cols-3 p-3 items-center">
              <div>
                <span className="font-semibold block text-zinc-200">Voiceover (TTS)</span>
                <span className="text-[10px] text-zinc-500">Speech Synthesis</span>
              </div>
              <div className="text-zinc-400">
                ElevenLabs <br />
                <span className="font-mono text-red-400 font-semibold">~$0.30 / 60s</span>
              </div>
              <div className="text-emerald-400 font-semibold">
                Gemini Lite TTS &amp; Browser <br />
                <span className="font-mono text-emerald-400">$0.00 (Free Tier)</span>
              </div>
            </div>

            <div className="grid grid-cols-3 p-3 items-center">
              <div>
                <span className="font-semibold block text-zinc-200">Visuals & Motion</span>
                <span className="text-[10px] text-zinc-500">Video Clips / Frames</span>
              </div>
              <div className="text-zinc-400">
                Runway / Kling / Luma <br />
                <span className="font-mono text-red-400 font-semibold">~$2.50 / 60s</span>
              </div>
              <div className="text-emerald-400 font-semibold">
                Procedural Canvas + Ken Burns <br />
                <span className="font-mono text-emerald-400">$0.00 (High-FPS Canvas)</span>
              </div>
            </div>

            <div className="grid grid-cols-3 p-3 items-center">
              <div>
                <span className="font-semibold block text-zinc-200">Background Music</span>
                <span className="text-[10px] text-zinc-500">Audio Soundtrack</span>
              </div>
              <div className="text-zinc-400">
                Suno / Udio / Epidemic <br />
                <span className="font-mono text-red-400 font-semibold">~$0.20 / song</span>
              </div>
              <div className="text-emerald-400 font-semibold">
                Procedural Web Audio Synth <br />
                <span className="font-mono text-emerald-400">$0.00 (100% Royalty Free)</span>
              </div>
            </div>

            <div className="grid grid-cols-3 p-3 items-center">
              <div>
                <span className="font-semibold block text-zinc-200">Assembly & Rendering</span>
                <span className="text-[10px] text-zinc-500">Video Encoding</span>
              </div>
              <div className="text-zinc-400">
                AWS Lambda / Creatomate <br />
                <span className="font-mono text-red-400 font-semibold">~$0.15 / render</span>
              </div>
              <div className="text-emerald-400 font-semibold">
                Browser MediaRecorder <br />
                <span className="font-mono text-emerald-400">$0.00 (Client-side)</span>
              </div>
            </div>

            {/* Total Row */}
            <div className="grid grid-cols-3 p-3 items-center bg-zinc-900/60 font-bold">
              <span className="text-zinc-200">TOTAL COST PER VIDEO</span>
              <span className="font-mono text-red-400 text-sm">~$3.18 / video</span>
              <span className="font-mono text-emerald-400 text-sm">$0.00 / FREE</span>
            </div>
          </div>
        </div>

        {/* Feature badges */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4 text-xs">
          <div className="p-3 rounded-xl border border-zinc-800 bg-zinc-900/40">
            <h4 className="font-semibold text-zinc-200 mb-1 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Instant Render
            </h4>
            <p className="text-[11px] text-zinc-400">
              No cloud queuing or server cold starts. Videos render directly in the browser via WebRTC/MediaRecorder.
            </p>
          </div>

          <div className="p-3 rounded-xl border border-zinc-800 bg-zinc-900/40">
            <h4 className="font-semibold text-zinc-200 mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              No Watermarks
            </h4>
            <p className="text-[11px] text-zinc-400">
              Full commercial freedom. Export high-bitrate WebM or MP4 files directly ready for TikTok, Shorts, and Reels.
            </p>
          </div>

          <div className="p-3 rounded-xl border border-zinc-800 bg-zinc-900/40">
            <h4 className="font-semibold text-zinc-200 mb-1 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              Unlimited Exports
            </h4>
            <p className="text-[11px] text-zinc-400">
              Produce 10, 50, or 100 videos a day without burning API credits or hitting monthly billing caps.
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors cursor-pointer"
        >
          Got It, Back to Studio
        </button>
      </div>
    </div>
  );
};
