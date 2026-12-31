import React from "react";
import {
  Sparkles,
  Download,
  Smartphone,
  Tv,
  Square,
  Zap,
  SlidersHorizontal,
  DollarSign,
  Menu,
  Undo2,
  Redo2,
} from "lucide-react";
import { AspectRatio, VideoProject } from "../types/studio";

interface StudioHeaderProps {
  project: VideoProject;
  activeMode: "autopilot" | "pro";
  onChangeMode: (mode: "autopilot" | "pro") => void;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  onOpenMenu: () => void;
  onOpenCostModal: () => void;
  onOpenExportModal: () => void;
  onUpdateTitle: (title: string) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  project,
  activeMode,
  onChangeMode,
  onChangeAspectRatio,
  onOpenMenu,
  onOpenCostModal,
  onOpenExportModal,
  onUpdateTitle,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
}) => {
  return (
    <header className="h-16 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur px-3 md:px-5 flex items-center justify-between gap-3 shrink-0 z-20">
      {/* Left: Three-lines Menu + Brand & Editable Project Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={onOpenMenu}
          className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-white transition-colors shrink-0 cursor-pointer"
          aria-label="Open studio menu"
          title="More Options (Dashboard, AI Labs, Script, Editor, Voice, Pipeline, SEO)"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold tracking-wider uppercase text-indigo-400">
              AutoStudio AI
            </span>
            <span className="text-[10px] text-zinc-500 hidden sm:inline">
              • Automated Video Engine
            </span>
          </div>
          <input
            type="text"
            value={project.title}
            onChange={(e) => onUpdateTitle(e.target.value)}
            className="bg-transparent text-sm font-semibold text-white outline-none focus:bg-zinc-900 px-1.5 -ml-1.5 rounded border border-transparent focus:border-zinc-700 truncate max-w-[190px] sm:max-w-[260px] lg:max-w-[340px]"
            placeholder="Untitled Video Project"
          />
        </div>
      </div>

      {/* Center: Mode Toggle & Aspect Ratio */}
      <div className="hidden md:flex items-center gap-3">
        <div className="flex items-center p-1 rounded-xl bg-zinc-900 border border-zinc-800">
          <button
            onClick={() => onChangeMode("autopilot")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeMode === "autopilot"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Auto-Pilot
          </button>
          <button
            onClick={() => onChangeMode("pro")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeMode === "pro"
                ? "bg-zinc-800 text-white shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Pro
          </button>
        </div>

        <div className="h-5 w-px bg-zinc-800" />

        <div className="flex items-center p-1 rounded-xl bg-zinc-900 border border-zinc-800">
          {(
            [
              { id: "9:16", label: "9:16", icon: Smartphone },
              { id: "16:9", label: "16:9", icon: Tv },
              { id: "1:1", label: "1:1", icon: Square },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onChangeAspectRatio(id)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                project.aspectRatio === id
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
              title={`Aspect ratio ${label}`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Right: Undo/Redo, Free Cost Badge & Export */}
      <div className="flex items-center gap-2 shrink-0">
        {(onUndo || onRedo) && (
          <div className="hidden sm:flex items-center p-1 rounded-xl bg-zinc-900 border border-zinc-800">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className="p-1.5 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className="p-1.5 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <button
          onClick={onOpenCostModal}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition-colors cursor-pointer"
          title="Compare rendering cost"
        >
          <DollarSign className="w-3.5 h-3.5" />
          <span>$0.00</span>
          <span className="text-emerald-400/70 hidden xl:inline">/ video</span>
        </button>

        <button
          onClick={onOpenExportModal}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-semibold shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
