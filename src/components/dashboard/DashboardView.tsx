import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  Cpu,
  FileText,
  FolderKanban,
  GitBranch,
  Layers,
  Lightbulb,
  Network,
  Plus,
  Search,
  Sliders,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  Invention,
  InventionStage,
  InventionStatus,
  ModuleId,
  ResearchEntry,
  UserProfileSettings,
} from '../../types/invention';
import {
  formatShortDate,
  getInventionProgress,
  getNextStage,
} from '../../utils/inventionHelpers';
import { EmptyState } from '../ui/EmptyState';
import { MetadataLine } from '../ui/MetadataLine';
import { StatusIndicator } from '../ui/StatusIndicator';
import { FutureCity3D } from '../three/FutureCity3D';
import { HolographicBrain3D } from '../three/HolographicBrain3D';
import { InventionProgressCard } from './InventionProgressCard';
import { StatTile } from './StatTile';

interface DashboardViewProps {
  inventions: Invention[];
  research: ResearchEntry[];
  ideasCount: number;
  profile: UserProfileSettings;
  onOpenCreateModal: () => void;
  onInspectInvention: (inventionId: string) => void;
  onUpdateStage: (inventionId: string, nextStage: InventionStage) => void;
  onNavigateModule: (moduleId: ModuleId) => void;
}

type ProjectFilterTab = 'all' | 'early' | 'engineering' | 'prototype';

const QUICK_MODULES = [
  {
    id: ModuleId.ProjectGenesis,
    title: 'Project Genesis',
    desc: '12-section AI concept synthesizer',
    icon: Sparkles,
  },
  {
    id: ModuleId.IdeaIntelligence,
    title: 'Idea Intelligence',
    desc: 'Feasibility & root cause nodes',
    icon: Lightbulb,
  },
  {
    id: ModuleId.ResearchExplorer,
    title: 'Research Explorer',
    desc: 'Grounded search & 3D universe',
    icon: BookOpen,
  },
  {
    id: ModuleId.KnowledgeMap,
    title: 'Global Knowledge Map',
    desc: '3D problem-to-system graph',
    icon: Network,
  },
  {
    id: ModuleId.NoveltyAnalyzer,
    title: 'Novelty Analyzer',
    desc: 'Prior-art overlap & gap finder',
    icon: Compass,
  },
  {
    id: ModuleId.DesignStudio,
    title: 'Design Studio',
    desc: '3D exploded view & subsystems',
    icon: Layers,
  },
  {
    id: ModuleId.SimulationLab,
    title: 'Simulation Lab',
    desc: '3D flow & parameter sweeps',
    icon: Sliders,
  },
  {
    id: ModuleId.PrototypeBuilder,
    title: 'Prototype Builder',
    desc: 'BOM, budget & safety checks',
    icon: Wrench,
  },
  {
    id: ModuleId.EvolutionEngine,
    title: 'Evolution Engine',
    desc: 'V1–V5 morph & What-If tests',
    icon: GitBranch,
  },
  {
    id: ModuleId.Reports,
    title: 'Report Center',
    desc: '9-section PDF, MD & JSON export',
    icon: FileText,
  },
];

export function DashboardView({
  inventions,
  research,
  ideasCount,
  profile,
  onOpenCreateModal,
  onInspectInvention,
  onUpdateStage,
  onNavigateModule,
}: DashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<ProjectFilterTab>('all');

  const stats = useMemo(() => {
    const totalInventions = inventions.length;
    const activeProjects = inventions.filter(
      (i) => i.status === InventionStatus.Active
    ).length;
    const inReviewCount = inventions.filter(
      (i) => i.status === InventionStatus.InReview
    ).length;

    const allMilestones = inventions.flatMap((i) => i.milestones);
    const completedMilestones = allMilestones.filter((m) => m.completed).length;

    return {
      totalInventions,
      activeProjects,
      inReviewCount,
      completedMilestones,
      totalMilestones: allMilestones.length,
    };
  }, [inventions]);

  const filteredActiveProjects = useMemo(() => {
    return inventions.filter((inv) => {
      const matchesTab =
        filterTab === 'all'
          ? true
          : filterTab === 'early'
          ? inv.stage === InventionStage.Ideation || inv.stage === InventionStage.Research
          : filterTab === 'engineering'
          ? inv.stage === InventionStage.Design || inv.stage === InventionStage.Simulation
          : inv.stage === InventionStage.Prototype || inv.stage === InventionStage.Evolution;

      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        inv.title.toLowerCase().includes(q) ||
        inv.domain.toLowerCase().includes(q) ||
        inv.code.toLowerCase().includes(q);

      return matchesTab && matchesQuery;
    });
  }, [inventions, filterTab, searchQuery]);

  const featuredProgressInventions = useMemo(() => inventions.slice(0, 3), [inventions]);
  const recentResearch = useMemo(() => research.slice(0, 4), [research]);

  const handleAdvance = (inventionId: string) => {
    const target = inventions.find((i) => i.id === inventionId);
    if (!target) return;
    const next = getNextStage(target.stage);
    if (next) {
      onUpdateStage(inventionId, next);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* 1. Mission Control Welcome Section + Interactive 3D Holographic AI Brain */}
      <section
        aria-labelledby="welcome-heading"
        className="relative overflow-hidden rounded-2xl bg-[#0A1122] border border-slate-800/90 p-6 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-radial from-violet-500/15 via-cyan-500/10 to-transparent blur-2xl"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="text-xs font-medium text-cyan-400 tracking-wide">
              PROJECT INVENTION OS · FROM IMAGINATION TO THE FUTURE
            </div>

            <h1
              id="welcome-heading"
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-50 text-balance"
            >
              Mission Control · {profile.displayName}
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              Orchestrate end-to-end invention breakthroughs—from Project Genesis and grounded
              research to 3D architecture design, simulation sweeps, prototype budgeting, and
              V1–V5 evolution horizons.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigateModule(ModuleId.ProjectGenesis)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Launch Project Genesis</span>
              </button>

              <button
                type="button"
                onClick={onOpenCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700/90 bg-[#050914]/60 hover:bg-slate-800/70 text-slate-200 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                <span>New Project</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateModule(ModuleId.IdeaIntelligence)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700/90 bg-[#050914]/60 hover:bg-slate-800/70 text-slate-200 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lightbulb className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
                <span>Idea Engine ({ideasCount})</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HolographicBrain3D
              totalInventions={stats.totalInventions}
              ideasCount={ideasCount}
              researchCount={research.length}
              onNavigateModule={onNavigateModule}
            />
          </div>
        </div>
      </section>

      {/* 2. Portfolio Metrics Strip */}
      <section aria-label="Workspace Portfolio Summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatTile
          label="Total Inventions"
          value={stats.totalInventions}
          detail={`${stats.activeProjects} active · ${stats.inReviewCount} in review`}
          icon={Cpu}
          highlight
        />
        <StatTile
          label="Active Projects"
          value={stats.activeProjects}
          detail="Moving through engineering stages"
          icon={FolderKanban}
        />
        <StatTile
          label="Research References"
          value={research.length}
          detail="Sample & grounded web citations"
          icon={BookOpen}
        />
        <StatTile
          label="Milestones Completed"
          value={`${stats.completedMilestones}/${stats.totalMilestones}`}
          detail="Verified across workspace inventions"
          icon={CheckCircle2}
        />
      </section>

      {/* 3. Quick Access to All Laboratory Modules */}
      <section aria-labelledby="quick-access-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="quick-access-heading" className="font-display text-lg font-semibold text-slate-100">
            Laboratory Modules Quick Access
          </h2>
          <span className="text-xs text-slate-400">10 specialized R&amp;D environments</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {QUICK_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigateModule(mod.id)}
                className="p-3.5 rounded-xl bg-[#0A1122] border border-slate-800/80 hover:border-cyan-500/40 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className="w-4 h-4 text-cyan-400 group-hover:text-violet-300 transition-colors" />
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400" />
                </div>
                <div className="text-xs font-semibold text-slate-100 mt-2 truncate">
                  {mod.title}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">{mod.desc}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Invention Progress Cards */}
      <section aria-labelledby="progress-cards-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="progress-cards-heading"
              className="font-display text-lg font-semibold text-slate-100"
            >
              Invention Progress
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Track stage progression and milestone completion across priority inventions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateModule(ModuleId.PrototypeBuilder)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Open Prototype Builder</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {featuredProgressInventions.length === 0 ? (
          <EmptyState
            icon={Cpu}
            title="No inventions registered yet"
            description="Create your first invention record to track lifecycle stages, milestones, and subsystems."
            actionLabel="Create New Invention"
            onAction={onOpenCreateModal}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {featuredProgressInventions.map((inv) => (
              <InventionProgressCard
                key={inv.id}
                invention={inv}
                onInspect={onInspectInvention}
                onAdvanceStage={handleAdvance}
              />
            ))}
          </div>
        )}
      </section>

      {/* 5. 3D Future City Preview */}
      <section
        aria-labelledby="future-city-heading"
        className="p-6 rounded-2xl bg-[#0A1122] border border-slate-800/80 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
              <Building2 className="w-4 h-4" aria-hidden="true" />
              <span>3D FUTURE CITY · HYPOTHETICAL REAL-WORLD DEPLOYMENT PREVIEW</span>
            </div>
            <h2
              id="future-city-heading"
              className="font-display text-lg font-semibold text-slate-100 mt-0.5"
            >
              Explore Applied Innovation Across Future Urban Systems
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateModule(ModuleId.KnowledgeMap)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <span>Open Full Knowledge Map</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <FutureCity3D inventions={inventions} heightClassName="h-[300px] sm:h-[340px]" />
      </section>

      {/* 6. Active Projects & Recent Research Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section
          aria-labelledby="active-projects-heading"
          className="xl:col-span-7 rounded-xl bg-[#0A1122] border border-slate-800/80 overflow-hidden"
        >
          <div className="p-5 border-b border-slate-800/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="active-projects-heading"
                  className="font-display text-lg font-semibold text-slate-100"
                >
                  Active Projects
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Filter by lifecycle phase or inspect any project record.
                </p>
              </div>
              <span className="font-mono tabular-nums text-xs text-slate-400">
                {filteredActiveProjects.length} shown
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Filter projects by phase"
                className="inline-flex items-center p-1 rounded-lg bg-[#050914] border border-slate-800/80 overflow-x-auto"
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'early', label: 'Ideation & Research' },
                    { id: 'engineering', label: 'Design & Sim' },
                    { id: 'prototype', label: 'Prototype & Evo' },
                  ] as const
                ).map((tab) => {
                  const active = filterTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilterTab(tab.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#0F1E3D] text-cyan-300'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-56 shrink-0">
                <Search
                  className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter projects..."
                  aria-label="Filter active projects"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {filteredActiveProjects.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={FolderKanban}
                title="No matching projects"
                description="Try clearing your filter criteria or register a new invention."
                actionLabel="Reset Filter"
                onAction={() => {
                  setSearchQuery('');
                  setFilterTab('all');
                }}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/80 text-[11px] font-medium text-slate-400">
                    <th className="py-3 px-5">Project</th>
                    <th className="py-3 px-3">Stage</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-5 text-right">Milestones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredActiveProjects.map((inv) => {
                    const prog = getInventionProgress(inv);
                    return (
                      <tr
                        key={inv.id}
                        onClick={() => onInspectInvention(inv.id)}
                        className="hover:bg-[#0F1B33]/70 transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-5 max-w-[260px]">
                          <div className="font-medium text-sm text-slate-100 group-hover:text-cyan-300 transition-colors truncate">
                            {inv.title}
                          </div>
                          <MetadataLine
                            items={[inv.code, inv.domain, formatShortDate(inv.updatedAt)]}
                            className="mt-0.5"
                          />
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-300 whitespace-nowrap">
                          {inv.stage}
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusIndicator status={inv.status} />
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
                          {prog.completed}/{prog.total} ({prog.percent}%)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section
          aria-labelledby="recent-research-heading"
          className="xl:col-span-5 rounded-xl bg-[#0A1122] border border-slate-800/80 overflow-hidden"
        >
          <div className="p-5 border-b border-slate-800/80 flex items-start justify-between gap-3">
            <div>
              <h2
                id="recent-research-heading"
                className="font-display text-lg font-semibold text-slate-100"
              >
                Recent Research
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Workspace sample &amp; grounded reference notes (no fabricated results).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule(ModuleId.ResearchExplorer)}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explorer</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentResearch.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={BookOpen}
                title="No research references logged"
                description="Add literature notes or prior-art records in Research Explorer."
                actionLabel="Open Research Explorer"
                onAction={() => onNavigateModule(ModuleId.ResearchExplorer)}
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {recentResearch.map((entry) => {
                const linkedInv = inventions.find(
                  (i) => i.id === entry.linkedInventionId
                );
                return (
                  <article key={entry.id} className="p-5 hover:bg-[#0F1B33]/40 transition-colors">
                    <h3 className="text-sm font-medium text-slate-100 leading-snug">
                      {entry.title}
                    </h3>
                    <MetadataLine
                      items={[
                        entry.sourceType,
                        entry.domain,
                        formatShortDate(entry.dateAdded),
                      ]}
                      className="mt-1"
                    />
                    <p className="text-xs text-slate-300 mt-2.5 leading-relaxed">
                      {entry.keyTakeaway}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="truncate">{entry.referenceNote}</span>
                      {linkedInv && (
                        <button
                          type="button"
                          onClick={() => onInspectInvention(linkedInv.id)}
                          className="font-mono text-cyan-400 hover:text-cyan-300 shrink-0 cursor-pointer"
                        >
                          {linkedInv.code}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
}
