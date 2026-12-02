import { Compass, Cpu, Network, Sparkles, Wrench, X } from 'lucide-react';
import { ModuleId } from '../../types/invention';

interface OnboardingModalProps {
  isOpen: boolean;
  onDismiss: () => void;
  onLaunchModule: (moduleId: ModuleId) => void;
}

export function OnboardingModal({
  isOpen,
  onDismiss,
  onLaunchModule,
}: OnboardingModalProps) {
  if (!isOpen) return null;

  const pillars = [
    {
      icon: Sparkles,
      title: 'Project Genesis',
      desc: 'Start with a grand human or industrial problem to generate a 12-part concept and 3D model.',
      moduleId: ModuleId.ProjectGenesis,
    },
    {
      icon: Network,
      title: 'Global Knowledge Map',
      desc: 'Inspect 3D links connecting problems, scientific concepts, research, and Future City districts.',
      moduleId: ModuleId.KnowledgeMap,
    },
    {
      icon: Compass,
      title: 'Novelty & Design Labs',
      desc: 'Run grounded similarity checks, assemble 3D exploded subsystems, and run hypothetical simulations.',
      moduleId: ModuleId.DesignStudio,
    },
    {
      icon: Wrench,
      title: 'Prototype & Evolution',
      desc: 'Plan materials/budgets, test V1–V5 What-If horizons, and export a 9-section PDF/MD dossier.',
      moduleId: ModuleId.PrototypeBuilder,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="fixed inset-0" onClick={onDismiss} aria-hidden="true" />
      <div className="relative w-full max-w-2xl rounded-2xl bg-[#0A1122] border border-cyan-500/35 shadow-2xl overflow-hidden z-10 p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-400">
              <Cpu className="w-4 h-4" />
              <span>PROJECT INVENTION OS · ULTIMATE FUTURISTIC EDITION</span>
            </div>
            <h2 id="onboarding-title" className="font-display text-2xl font-bold text-slate-50 mt-1">
              From Imagination to the Future
            </h2>
            <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
              Welcome to your end-to-end 3D AI invention laboratory. All sample projects are pre-loaded
              so you can explore immediately, or generate a brand-new concept in Project Genesis.
            </p>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close onboarding tour"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.title}
                type="button"
                onClick={() => {
                  onDismiss();
                  onLaunchModule(p.moduleId);
                }}
                className="p-4 rounded-xl bg-[#050914] border border-slate-800 hover:border-cyan-500/40 text-left transition-colors cursor-pointer space-y-1.5"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <Icon className="w-4 h-4" />
                  <span>{p.title}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{p.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <span className="text-[11px] text-slate-400">
            Shortcuts: Press Ctrl/Cmd + K for Global Search · Esc to close drawers
          </span>
          <button
            type="button"
            onClick={onDismiss}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Enter Mission Control
          </button>
        </div>
      </div>
    </div>
  );
}
