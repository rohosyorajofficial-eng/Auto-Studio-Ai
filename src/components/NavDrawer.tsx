import React from "react";
import {
  X,
  LayoutDashboard,
  Clapperboard,
  FileText,
  Film,
  Mic,
  Languages,
  GitBranch,
  TrendingUp,
  ListVideo,
  DollarSign,
  Layers,
  Sparkles,
  Settings,
  FolderKanban,
  Image as ImageIcon,
  Palette,
} from "lucide-react";
import { StudioSection } from "../types/studio";

interface NavDrawerProps {
  isOpen: boolean;
  activeSection: StudioSection;
  onSelectSection: (section: StudioSection) => void;
  onClose: () => void;
  onOpenCostModal: () => void;
  sceneCount: number;
  characterCount: number;
}

const NAV_GROUPS: {
  title: string;
  items: {
    id: StudioSection;
    label: string;
    labelBn: string;
    icon: React.ReactNode;
    badge?: string;
    accent?: string;
  }[];
}[] = [
  {
    title: "Studio",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        labelBn: "ড্যাশবোর্ড",
        icon: <LayoutDashboard className="w-4 h-4" />,
      },
      {
        id: "labs",
        label: "AI Video Labs",
        labelBn: "স্ক্রিপ্ট → ভিডিও",
        icon: <Clapperboard className="w-4 h-4" />,
        badge: "CapCut Style",
        accent: "text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-500/30",
      },
      {
        id: "pipeline",
        label: "Pipeline",
        labelBn: "অটো পাইপলাইন",
        icon: <GitBranch className="w-4 h-4" />,
        badge: "Auto",
      },
    ],
  },
  {
    title: "Create & Edit",
    items: [
      {
        id: "script",
        label: "Script & Characters",
        labelBn: "স্ক্রিপ্ট ও চরিত্র",
        icon: <FileText className="w-4 h-4" />,
      },
      {
        id: "editor",
        label: "Import Video Editor",
        labelBn: "ভিডিও ইমপোর্ট এডিটর",
        icon: <Film className="w-4 h-4" />,
        badge: "AI",
        accent: "text-cyan-300 bg-cyan-500/15 border-cyan-500/30",
      },
      {
        id: "scenes",
        label: "Scenes & Motion",
        labelBn: "দৃশ্য ও ক্যামেরা",
        icon: <Layers className="w-4 h-4" />,
      },
    ],
  },
  {
    title: "Audio & Growth",
    items: [
      {
        id: "bangla",
        label: "Bangla Voice Engine",
        labelBn: "বাংলা ভয়েস ইঞ্জিন",
        icon: <Languages className="w-4 h-4" />,
        badge: "বাংলা",
        accent: "text-emerald-300 bg-emerald-500/15 border-emerald-500/30",
      },
      {
        id: "voice",
        label: "Smart Voice & Music",
        labelBn: "ভয়েস ও মিউজিক",
        icon: <Mic className="w-4 h-4" />,
      },
      {
        id: "seo",
        label: "SEO Studio",
        labelBn: "ভাইরাল SEO ও হ্যাশট্যাগ",
        icon: <TrendingUp className="w-4 h-4" />,
      },
      {
        id: "library",
        label: "Project Library",
        labelBn: "সেভ করা প্রজেক্ট",
        icon: <FolderKanban className="w-4 h-4" />,
      },
      {
        id: "thumbnail",
        label: "Thumbnail & Subtitles",
        labelBn: "থাম্বনেইল ও .SRT/.VTT",
        icon: <ImageIcon className="w-4 h-4" />,
        badge: "PNG",
        accent: "text-amber-300 bg-amber-500/15 border-amber-500/30",
      },
      {
        id: "brand",
        label: "Brand Kit & Outro",
        labelBn: "চ্যানেল ব্র্যান্ড ও আউট্রো",
        icon: <Palette className="w-4 h-4" />,
        badge: "Channel",
        accent: "text-amber-300 bg-amber-500/15 border-amber-500/30",
      },
      {
        id: "batch",
        label: "Batch Queue",
        labelBn: "ব্যাচ কিউ",
        icon: <ListVideo className="w-4 h-4" />,
      },
      {
        id: "settings",
        label: "Studio Settings",
        labelBn: "স্টুডিও সেটিংস",
        icon: <Settings className="w-4 h-4" />,
      },
    ],
  },
];

export const NavDrawer: React.FC<NavDrawerProps> = ({
  isOpen,
  activeSection,
  onSelectSection,
  onClose,
  onOpenCostModal,
  sceneCount,
  characterCount,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <button
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-xs cursor-pointer"
        aria-label="Close navigation menu"
      />

      {/* Slide-over Panel */}
      <div className="relative z-10 w-[290px] max-w-[85vw] h-full bg-zinc-950 border-r border-zinc-800 shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="h-16 px-4 border-b border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-indigo-600 via-purple-600 to-fuchsia-500 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold text-white leading-tight">
                AutoStudio AI
              </div>
              <div className="text-[10px] text-emerald-400 font-medium">
                100% Free Studio Suite
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <div className="flex-1 overflow-y-auto py-3 px-3 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {group.title}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onSelectSection(item.id);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                        isActive
                          ? "bg-indigo-600/20 border-indigo-500/60 text-white"
                          : "bg-transparent border-transparent text-zinc-300 hover:bg-zinc-900 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={
                            isActive ? "text-indigo-300" : "text-zinc-400"
                          }
                        >
                          {item.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">
                            {item.label}
                          </div>
                          <div className="text-[10px] text-zinc-500 truncate">
                            {item.labelBn}
                          </div>
                        </div>
                      </div>
                      {item.badge && (
                        <span
                          className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${
                            item.accent ||
                            "text-indigo-300 bg-indigo-500/15 border-indigo-500/30"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer Stats & Cost Trigger */}
        <div className="p-3 border-t border-zinc-800 space-y-2 shrink-0 bg-zinc-950">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="py-2 rounded-lg bg-zinc-900 border border-zinc-800">
              <div className="text-sm font-bold text-white">{sceneCount}</div>
              <div className="text-[10px] text-zinc-500">Scenes</div>
            </div>
            <div className="py-2 rounded-lg bg-zinc-900 border border-zinc-800">
              <div className="text-sm font-bold text-white">{characterCount}</div>
              <div className="text-[10px] text-zinc-500">Characters</div>
            </div>
          </div>

          <button
            onClick={() => {
              onOpenCostModal();
              onClose();
            }}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold cursor-pointer"
          >
            <DollarSign className="w-3.5 h-3.5" />
            Free Stack ($0.00 / video)
          </button>
        </div>
      </div>
    </div>
  );
};
