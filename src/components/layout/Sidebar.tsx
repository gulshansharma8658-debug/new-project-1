import { useState } from 'react';
import {
  BookOpen,
  Compass,
  FileText,
  GitBranch,
  Layers,
  LayoutDashboard,
  Lightbulb,
  Network,
  RotateCcw,
  Settings,
  Sliders,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { ModuleId, UserProfileSettings } from '../../types/invention';

export interface NavItem {
  id: ModuleId;
  label: string;
  icon: typeof LayoutDashboard;
}

export const SIDEBAR_MODULES: NavItem[] = [
  { id: ModuleId.Dashboard, label: 'Dashboard', icon: LayoutDashboard },
  { id: ModuleId.ProjectGenesis, label: 'Project Genesis', icon: Sparkles },
  { id: ModuleId.IdeaIntelligence, label: 'Idea Intelligence', icon: Lightbulb },
  { id: ModuleId.ResearchExplorer, label: 'Research Explorer', icon: BookOpen },
  { id: ModuleId.KnowledgeMap, label: 'Global Knowledge Map', icon: Network },
  { id: ModuleId.NoveltyAnalyzer, label: 'Novelty Analyzer', icon: Compass },
  { id: ModuleId.DesignStudio, label: 'Invention Design Studio', icon: Layers },
  { id: ModuleId.SimulationLab, label: 'Simulation Lab', icon: Sliders },
  { id: ModuleId.PrototypeBuilder, label: 'Prototype Builder', icon: Wrench },
  { id: ModuleId.EvolutionEngine, label: 'Invention Evolution Engine', icon: GitBranch },
  { id: ModuleId.Reports, label: 'Report Center', icon: FileText },
];

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (module: ModuleId) => void;
  totalInventions: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onResetSampleData: () => void;
  profile: UserProfileSettings;
  onOpenSettings: () => void;
}

export function Sidebar({
  activeModule,
  onSelectModule,
  totalInventions,
  mobileOpen,
  onCloseMobile,
  onResetSampleData,
  profile,
  onOpenSettings,
}: SidebarProps) {
  const [avatarError, setAvatarError] = useState(false);

  const handleNavClick = (id: ModuleId) => {
    onSelectModule(id);
    onCloseMobile();
  };

  const initials = profile.displayName
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#070D1C] border-r border-slate-800/80 select-none">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick(ModuleId.Dashboard)}
          className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-[#0D1A36] border border-cyan-500/30 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="w-4.5 h-4.5 text-cyan-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <polygon points="12 2 20 7 20 17 12 22 4 17 4 7" />
              <circle cx="12" cy="12" r="3" />
              <line x1="12" y1="2" x2="12" y2="9" />
              <line x1="12" y1="15" x2="12" y2="22" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold tracking-tight text-slate-50 whitespace-nowrap">
              PROJECT INVENTION OS
            </div>
            <div className="text-[11px] text-cyan-300/80 truncate">
              From Imagination to the Future
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Modules */}
      <nav aria-label="Primary Workspace Modules" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {SIDEBAR_MODULES.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer ${
                isActive
                  ? 'bg-[#0F1E3D] text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-cyan-400'
                      : item.id === ModuleId.ProjectGenesis
                      ? 'text-violet-400'
                      : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === ModuleId.Dashboard && (
                <span className="font-mono tabular-nums text-xs text-slate-400 shrink-0">
                  {totalInventions}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Profile & Workspace Actions */}
      <div className="p-4 border-t border-slate-800/80 space-y-3 shrink-0">
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-3 text-left rounded-lg p-1.5 -m-1.5 hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          {!avatarError ? (
            <img
              src="/src/assets/images/avatar_inventor_profile_1796099106236.jpg"
              alt={`${profile.displayName} portrait`}
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-9 h-9 rounded-lg object-cover border border-slate-700/80 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-[#0F1E3D] border border-cyan-500/30 flex items-center justify-center text-xs font-semibold text-cyan-300 shrink-0">
              {initials || 'EV'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-slate-100 truncate">{profile.displayName}</div>
            <div className="text-xs text-slate-400 truncate">{profile.roleTitle}</div>
          </div>
          <Settings className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onResetSampleData}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-800 text-xs font-medium text-slate-300 hover:text-slate-100 hover:bg-slate-800/50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          <span>Reset Sample Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="no-print hidden lg:block w-[268px] shrink-0 h-screen sticky top-0 z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop & Panel */}
      {mobileOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
