import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Cpu, Lightbulb, Search, X } from 'lucide-react';
import { IdeaRecord, Invention, ModuleId, ResearchEntry } from '../../types/invention';
import { SIDEBAR_MODULES } from '../layout/Sidebar';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventions: Invention[];
  ideas: IdeaRecord[];
  research: ResearchEntry[];
  onSelectModule: (moduleId: ModuleId) => void;
  onInspectInvention: (id: string) => void;
}

export function GlobalSearchModal({
  isOpen,
  onClose,
  inventions,
  ideas,
  research,
  onSelectModule,
  onInspectInvention,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedModules = SIDEBAR_MODULES.filter((m) =>
      !q ? true : m.label.toLowerCase().includes(q)
    ).slice(0, 5);

    const matchedInventions = inventions
      .filter((i) =>
        !q
          ? true
          : i.title.toLowerCase().includes(q) ||
            i.code.toLowerCase().includes(q) ||
            i.domain.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const matchedIdeas = ideas
      .filter((id) =>
        !q
          ? true
          : id.title.toLowerCase().includes(q) || id.domain.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedResearch = research
      .filter((r) =>
        !q
          ? true
          : r.title.toLowerCase().includes(q) || r.domain.toLowerCase().includes(q)
      )
      .slice(0, 4);

    return { matchedModules, matchedInventions, matchedIdeas, matchedResearch };
  }, [query, inventions, ideas, research]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Global workspace search"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-2xl rounded-2xl bg-[#0A1122] border border-slate-800 shadow-2xl overflow-hidden z-10">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800">
          <Search className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search inventions, modules, ideas, or research notes..."
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            autoFocus
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
          {results.matchedInventions.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-400 px-2">
                Invention Projects
              </div>
              {results.matchedInventions.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => {
                    onInspectInvention(inv.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-[#0F1E3D] text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="font-mono text-xs text-cyan-300 shrink-0">{inv.code}</span>
                    <span className="text-sm text-slate-100 truncate">{inv.title}</span>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">{inv.stage}</span>
                </button>
              ))}
            </div>
          )}

          {results.matchedModules.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-400 px-2">
                Workspace Modules
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {results.matchedModules.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        onSelectModule(mod.id);
                        onClose();
                      }}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#050914] border border-slate-800/80 hover:border-cyan-500/40 text-left transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 text-xs font-medium text-slate-200">
                        <Icon className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{mod.label}</span>
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-500" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {results.matchedIdeas.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-400 px-2">
                Ideas Backlog
              </div>
              {results.matchedIdeas.map((idea) => (
                <button
                  key={idea.id}
                  type="button"
                  onClick={() => {
                    onSelectModule(ModuleId.IdeaIntelligence);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#0F1E3D] text-left transition-colors cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  <span className="text-xs text-slate-200 truncate">{idea.title}</span>
                </button>
              ))}
            </div>
          )}

          {results.matchedResearch.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-400 px-2">
                Research Library
              </div>
              {results.matchedResearch.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => {
                    onSelectModule(ModuleId.ResearchExplorer);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#0F1E3D] text-left transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="text-xs text-slate-200 truncate">{res.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
