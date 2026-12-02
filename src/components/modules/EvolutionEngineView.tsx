import { useEffect, useState, FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  Download,
  GitBranch,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { buildSampleEvolutionVersions } from '../../data/sampleData';
import {
  EvolutionAiRoadmap,
  EvolutionEntry,
  EvolutionHorizonVersion,
  EvolutionWhatIfScenario,
  Invention,
  InventionStage,
  STAGE_ORDER,
} from '../../types/invention';
import { formatShortDate } from '../../utils/inventionHelpers';
import { EvolutionTimeline3D } from '../three/EvolutionTimeline3D';
import { EmptyState } from '../ui/EmptyState';
import { MetadataLine } from '../ui/MetadataLine';

interface EvolutionEngineViewProps {
  inventions: Invention[];
  selectedInventionId: string;
  onSelectInvention: (id: string) => void;
  onAddEvolutionEntry: (
    inventionId: string,
    entry: Omit<EvolutionEntry, 'id' | 'date'>
  ) => void;
  onSaveEvolutionRoadmap: (inventionId: string, roadmap: EvolutionAiRoadmap) => void;
  onAddEvolutionWhatIf: (inventionId: string, scenario: EvolutionWhatIfScenario) => void;
}

export function EvolutionEngineView({
  inventions,
  selectedInventionId,
  onSelectInvention,
  onAddEvolutionEntry,
  onSaveEvolutionRoadmap,
  onAddEvolutionWhatIf,
}: EvolutionEngineViewProps) {
  const active =
    inventions.find((i) => i.id === selectedInventionId) || inventions[0];

  const [selectedRevisionId, setSelectedRevisionId] = useState<string | null>(
    active?.evolutionLog[0]?.id || null
  );
  const [activeHorizonTag, setActiveHorizonTag] = useState<'V1' | 'V2' | 'V3' | 'V4' | 'V5'>('V2');
  const [revision, setRevision] = useState('');
  const [summary, setSummary] = useState('');
  const [rationale, setRationale] = useState('');
  const [stageAtRevision, setStageAtRevision] = useState<InventionStage>(
    active?.stage || InventionStage.Evolution
  );

  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [whatIfPrompt, setWhatIfPrompt] = useState('');
  const [whatIfLoading, setWhatIfLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [lastAiAction, setLastAiAction] = useState<'roadmap' | 'whatif'>('roadmap');

  useEffect(() => {
    setSelectedRevisionId(active?.evolutionLog[0]?.id || null);
    setAiError(null);
  }, [active?.id]);

  if (!active) {
    return (
      <EmptyState
        icon={GitBranch}
        title="No inventions available"
        description="Create an invention to track architectural revisions and design lineage."
      />
    );
  }

  const horizonVersions: EvolutionHorizonVersion[] =
    active.evolutionRoadmap?.versions?.length
      ? active.evolutionRoadmap.versions
      : buildSampleEvolutionVersions(active);

  const activeHorizon =
    horizonVersions.find((v) => v.versionTag === activeHorizonTag) || horizonVersions[0];

  const handleGenerateHorizon = async () => {
    setLastAiAction('roadmap');
    setAiError(null);
    setRoadmapLoading(true);
    try {
      const resp = await fetch('/api/evolution/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: active.title,
          domain: active.domain,
          problemStatement: active.problemStatement,
          coreMechanism: active.coreMechanism,
          subsystems: active.subsystems,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.roadmap) {
        setAiError(data?.error || 'Unable to generate AI V1–V5 horizon.');
        return;
      }
      onSaveEvolutionRoadmap(active.id, data.roadmap);
    } catch {
      setAiError('Network error while generating evolution horizon.');
    } finally {
      setRoadmapLoading(false);
    }
  };

  const handleRunWhatIf = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!whatIfPrompt.trim()) return;
    setLastAiAction('whatif');
    setAiError(null);
    setWhatIfLoading(true);
    try {
      const resp = await fetch('/api/evolution/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: active.title,
          domain: active.domain,
          problemStatement: active.problemStatement,
          coreMechanism: active.coreMechanism,
          subsystems: active.subsystems,
          whatIfPrompt: whatIfPrompt.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.whatIf) {
        setAiError(data?.error || 'Unable to run What-If analysis.');
        return;
      }
      onAddEvolutionWhatIf(active.id, data.whatIf);
      setWhatIfPrompt('');
    } catch {
      setAiError('Network error while evaluating What-If scenario.');
    } finally {
      setWhatIfLoading(false);
    }
  };

  const handleExportComparison = () => {
    const lines = [
      `# ${active.code} Evolution Horizon Comparison (Hypothetical Concepts Only)`,
      `Project: ${active.title} (${active.domain})`,
      ``,
      `## V1–V5 Conceptual Trajectory`,
      ...horizonVersions.map(
        (v) =>
          `- **${v.versionTag} — ${v.title}**: ${v.summary} | Upgrade: ${v.keyUpgrade} | Alt Tech: ${v.alternativeTechnology} | Est. Cost Index: ${v.hypotheticalCostIndex}/100 | Est. Efficiency Index: ${v.hypotheticalEfficiencyIndex}/100`
      ),
      ``,
      `## Recorded Revisions`,
      ...active.evolutionLog.map(
        (e) => `- **${e.revision}** (${e.date}, ${e.stageAtRevision}): ${e.summary} — ${e.rationale}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${active.code.toLowerCase()}-evolution-comparison.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!revision.trim() || !summary.trim()) return;
    onAddEvolutionEntry(active.id, {
      revision: revision.trim(),
      summary: summary.trim(),
      rationale: rationale.trim() || 'Iterative refinement recorded.',
      stageAtRevision,
    });
    setRevision('');
    setSummary('');
    setRationale('');
  };

  // Chronological order for comparison (oldest -> newest)
  const chronological = [...active.evolutionLog].reverse();
  const selectedIndex = chronological.findIndex((e) => e.id === selectedRevisionId);
  const currentRev =
    selectedIndex >= 0
      ? chronological[selectedIndex]
      : chronological[chronological.length - 1];
  const previousRev = selectedIndex > 0 ? chronological[selectedIndex - 1] : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Invention Evolution Engine
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Explore V1–V5 conceptual evolution morphing in the 3D Evolution Chamber, test What-If
            scenarios, and track recorded architectural revisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select invention for evolution engine"
            value={active.id}
            onChange={(e) => onSelectInvention(e.target.value)}
            className="w-full sm:w-64 px-3.5 py-2 rounded-lg bg-[#0A1122] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
          >
            {inventions.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.code} — {inv.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportComparison}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#0A1122] hover:bg-slate-800/70 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export Evolution Report</span>
          </button>
        </div>
      </div>

      {/* 3D Evolution Chamber */}
      <EvolutionTimeline3D
        entries={active.evolutionLog}
        selectedRevisionId={currentRev?.id || null}
        onSelectRevision={(id) => setSelectedRevisionId(id)}
        horizonVersions={horizonVersions}
        activeHorizonTag={activeHorizonTag}
        onSelectHorizon={(tag) => setActiveHorizonTag(tag)}
      />

      {/* V1–V5 Hypothetical Horizon + Cost/Efficiency Bars */}
      <section className="p-6 rounded-2xl bg-[#0A1122] border border-slate-800/80 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              V1–V5 Conceptual Future Versions
            </h2>
            <p className="text-xs text-amber-300 mt-0.5">
              {active.evolutionRoadmap
                ? `AI-generated hypothetical roadmap (${active.evolutionRoadmap.modelUsed}) · Not verified engineering specifications`
                : 'Workspace sample conceptual trajectory · Click Generate AI Evolution to customize'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateHorizon}
            disabled={roadmapLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            {roadmapLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{roadmapLoading ? 'Generating V1–V5...' : 'Generate AI V1–V5 Roadmap'}</span>
          </button>
        </div>

        {aiError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-xs text-red-200 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{aiError}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                lastAiAction === 'whatif' && whatIfPrompt.trim()
                  ? handleRunWhatIf()
                  : handleGenerateHorizon()
              }
              disabled={roadmapLoading || whatIfLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-400/40 bg-red-900/40 hover:bg-red-800/50 text-red-100 text-[11px] font-medium cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          {horizonVersions.map((ver) => {
            const isActive = ver.versionTag === activeHorizonTag;
            return (
              <button
                key={ver.versionTag}
                type="button"
                onClick={() => setActiveHorizonTag(ver.versionTag)}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0F1E3D] border-cyan-500/50'
                    : 'bg-[#050914] border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="font-mono text-xs font-semibold text-violet-300">
                  {ver.versionTag} · Hypothetical
                </div>
                <div className="text-xs font-semibold text-slate-100 mt-1 line-clamp-2">
                  {ver.title}
                </div>
              </button>
            );
          })}
        </div>

        {activeHorizon && (
          <div className="p-4 rounded-xl bg-[#050914] border border-slate-800/80 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-xs text-cyan-400">
                  {activeHorizon.versionTag} — {activeHorizon.title}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAddEvolutionEntry(active.id, {
                      revision: `${activeHorizon.versionTag} Concept`,
                      summary: activeHorizon.title,
                      rationale: `${activeHorizon.keyUpgrade} (Hypothetical AI horizon saved to revision log)`,
                      stageAtRevision: InventionStage.Evolution,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-cyan-500/35 bg-[#0A1122] hover:bg-[#0F1E3D] text-[11px] font-medium text-cyan-300 cursor-pointer"
                >
                  <BookmarkCheck className="w-3 h-3" />
                  <span>Log to Revisions</span>
                </button>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{activeHorizon.summary}</p>
              <div className="text-xs text-slate-300">
                <span className="text-slate-400 font-medium">Key Upgrade: </span>
                {activeHorizon.keyUpgrade}
              </div>
              <div className="text-xs text-violet-300">
                <span className="text-slate-400 font-medium">Alternative Technology: </span>
                {activeHorizon.alternativeTechnology}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Hypothetical Efficiency Index</span>
                  <span className="font-mono tabular-nums text-cyan-300">
                    {activeHorizon.hypotheticalEfficiencyIndex}/100
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-cyan-400"
                    style={{ width: `${activeHorizon.hypotheticalEfficiencyIndex}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Hypothetical Cost Complexity Index</span>
                  <span className="font-mono tabular-nums text-violet-300">
                    {activeHorizon.hypotheticalCostIndex}/100
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-violet-500"
                    style={{ width: `${activeHorizon.hypotheticalCostIndex}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Interactive What-If Scenario Generator */}
      <section className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            Interactive What-If Scenario Generator
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Test hypothetical architectural substitutions or scaling changes (unverified AI estimates).
          </p>
        </div>

        <form onSubmit={handleRunWhatIf} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={whatIfPrompt}
            onChange={(e) => setWhatIfPrompt(e.target.value)}
            placeholder="e.g., What if we replace aluminum housing with recycled carbon composite?"
            className="flex-1 px-3.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            required
          />
          <button
            type="submit"
            disabled={whatIfLoading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 disabled:opacity-50 text-xs font-medium text-cyan-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {whatIfLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{whatIfLoading ? 'Analyzing...' : 'Simulate What-If'}</span>
          </button>
        </form>

        {active.evolutionWhatIfs && active.evolutionWhatIfs.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {active.evolutionWhatIfs.map((wf) => (
              <div
                key={wf.id}
                className="p-4 rounded-xl bg-[#050914] border border-slate-800/80 space-y-2"
              >
                <div className="text-xs font-semibold text-cyan-300">What-If: {wf.prompt}</div>
                <p className="text-xs text-slate-200 leading-relaxed">{wf.outcomeSummary}</p>
                <div className="text-[11px] text-slate-400">
                  Cost Note: {wf.costImpactNote} · Efficiency Note: {wf.efficiencyImpactNote}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Design Change Comparison Panel (Preserved) */}
      {currentRev && (
        <section
          aria-labelledby="revision-comparison-heading"
          className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="revision-comparison-heading"
              className="font-display text-base font-semibold text-slate-100"
            >
              Design Change Comparison
            </h2>
            <span className="font-mono text-xs text-cyan-400">
              {previousRev
                ? `${previousRev.revision} → ${currentRev.revision}`
                : `${currentRev.revision} (Baseline)`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-[#050914] border border-slate-800/80 space-y-1.5">
              <div className="text-xs font-medium text-slate-400">
                {previousRev
                  ? `Previous Version · ${previousRev.revision} (${previousRev.stageAtRevision})`
                  : 'Previous Version'}
              </div>
              {previousRev ? (
                <>
                  <div className="text-sm font-semibold text-slate-200">
                    {previousRev.summary}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {previousRev.rationale}
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  This is the earliest recorded baseline revision for {active.code}.
                </p>
              )}
            </div>

            <div className="p-4 rounded-lg bg-[#050914] border border-cyan-500/35 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-cyan-300">
                <span>
                  Selected Version · {currentRev.revision} ({currentRev.stageAtRevision})
                </span>
                {previousRev && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <span>{previousRev.stageAtRevision}</span>
                    <ArrowRight className="w-3 h-3 text-cyan-400" aria-hidden="true" />
                    <span className="text-cyan-300">{currentRev.stageAtRevision}</span>
                  </span>
                )}
              </div>
              <div className="text-sm font-semibold text-slate-100">
                {currentRev.summary}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {currentRev.rationale}
              </p>
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Revision Timeline Cards */}
        <div className="lg:col-span-8 space-y-4">
          {active.evolutionLog.length === 0 ? (
            <EmptyState
              icon={GitBranch}
              title="No revisions recorded"
              description="Log your first architectural iteration on the right."
            />
          ) : (
            <div className="space-y-3">
              {active.evolutionLog.map((entry) => {
                const isSelected = currentRev?.id === entry.id;
                return (
                  <article
                    key={entry.id}
                    onClick={() => setSelectedRevisionId(entry.id)}
                    className={`p-5 rounded-xl bg-[#0A1122] border transition-colors cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-cyan-500/50 bg-[#0C1630]'
                        : 'border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-cyan-400">
                        {entry.revision}
                      </span>
                      <MetadataLine
                        items={[
                          `Stage: ${entry.stageAtRevision}`,
                          formatShortDate(entry.date),
                        ]}
                      />
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-100">
                      {entry.summary}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      <span className="text-slate-400 font-medium">Rationale: </span>
                      {entry.rationale}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Log Revision Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-slate-100">
            Log New Revision
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="evo-rev" className="block text-xs font-medium text-slate-300 mb-1.5">
                Revision Tag
              </label>
              <input
                id="evo-rev"
                type="text"
                value={revision}
                onChange={(e) => setRevision(e.target.value)}
                placeholder="e.g., Rev 2.2"
                className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div>
              <label htmlFor="evo-stage" className="block text-xs font-medium text-slate-300 mb-1.5">
                Stage
              </label>
              <select
                id="evo-stage"
                value={stageAtRevision}
                onChange={(e) =>
                  setStageAtRevision(e.target.value as InventionStage)
                }
                className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {STAGE_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="evo-summary" className="block text-xs font-medium text-slate-300 mb-1.5">
              Change Summary
            </label>
            <input
              id="evo-summary"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What changed in this iteration?"
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div>
            <label htmlFor="evo-rationale" className="block text-xs font-medium text-slate-300 mb-1.5">
              Engineering Rationale
            </label>
            <textarea
              id="evo-rationale"
              rows={3}
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              placeholder="Why was this architectural change made?"
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Record Revision</span>
          </button>
        </form>
      </div>
    </motion.div>
  );
}
