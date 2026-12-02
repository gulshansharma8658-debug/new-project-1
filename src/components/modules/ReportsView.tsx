import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Download, FileText, Printer } from 'lucide-react';
import { buildDefaultPrototypePlan, buildSampleEvolutionVersions } from '../../data/sampleData';
import { Invention, ResearchEntry } from '../../types/invention';
import { formatShortDate, getInventionProgress } from '../../utils/inventionHelpers';
import { EmptyState } from '../ui/EmptyState';

interface ReportsViewProps {
  inventions: Invention[];
  research: ResearchEntry[];
  selectedInventionId: string;
  onSelectInvention: (id: string) => void;
}

export function ReportsView({
  inventions,
  research,
  selectedInventionId,
  onSelectInvention,
}: ReportsViewProps) {
  const active =
    inventions.find((i) => i.id === selectedInventionId) || inventions[0];
  const [copied, setCopied] = useState(false);

  const dossierMarkdown = useMemo(() => {
    if (!active) return '';
    const prog = getInventionProgress(active);
    const linkedResearch = research.filter((r) => r.linkedInventionId === active.id);
    const protoPlan = active.prototypePlan || buildDefaultPrototypePlan(active);
    const protoBudget = protoPlan.materials.reduce(
      (sum, m) => sum + (Number(m.estimatedCostUsd) || 0),
      0
    );
    const horizons =
      active.evolutionRoadmap?.versions || buildSampleEvolutionVersions(active);

    const lines = [
      `# ${active.code}: ${active.title}`,
      `Domain: ${active.domain} | Stage: ${active.stage} | Status: ${active.status}`,
      `Lead Engineer: ${active.leadEngineer} | Updated: ${active.updatedAt}`,
      ``,
      `## 1. Executive Summary`,
      active.summary,
      ``,
      `## 2. Problem Statement & Core Mechanism`,
      `- **Problem:** ${active.problemStatement}`,
      `- **Core Mechanism:** ${active.coreMechanism}`,
      ``,
      `## 3. Idea Intelligence Analysis`,
      ...(active.savedAnalysis
        ? [
            `- **Root Cause (Unverified AI):** ${active.savedAnalysis.rootCauseAnalysis}`,
            `- **Technical Feasibility:** ${active.savedAnalysis.technicalFeasibility.summary}`,
            `- **Scope:** ${active.savedAnalysis.resourceRequirements.estimatedScope}`,
          ]
        : ['- No Idea Intelligence report attached yet.']),
      ``,
      `## 4. Research Findings (${linkedResearch.length} linked)`,
      ...(linkedResearch.length > 0
        ? linkedResearch.map(
            (r) =>
              `- **${r.title}** (${r.sourceType}${r.sourceUrl ? ` · ${r.sourceUrl}` : ''}) — ${r.keyTakeaway}`
          )
        : ['- None linked yet.']),
      ...(active.savedResearchExplanations && active.savedResearchExplanations.length > 0
        ? [
            ``,
            `### Saved AI Research Explanations (Unverified Synthesis)`,
            ...active.savedResearchExplanations.map(
              (exp) => `- **${exp.sourceTitle}**: ${exp.plainLanguageSummary}`
            ),
          ]
        : []),
      ``,
      `## 5. Novelty & Prior-Art Comparison`,
      ...(active.savedNoveltyReport
        ? [
            `- **Approximate Overlap:** ~${active.savedNoveltyReport.approximateOverallOverlapPercent}%`,
            `- **Evidence Status:** ${active.savedNoveltyReport.evidenceNote}`,
            `- **Disclaimer:** ${active.savedNoveltyReport.legalDisclaimer}`,
          ]
        : ['- Run Novelty Analyzer to populate approximate prior-art comparison.']),
      ``,
      `## 6. Design Specification & Subsystems (${active.subsystems.length})`,
      ...(active.designDescription ? [`- **Design Spec:** ${active.designDescription}`] : []),
      ...(active.subsystems.length > 0
        ? active.subsystems.map(
            (s) => `- **${s.name}** (${s.materialOrStack}): ${s.role}`
          )
        : ['- None registered']),
      ``,
      `## 7. Simulation Lab Estimates (Hypothetical Only)`,
      ...(active.simulationScenarios && active.simulationScenarios.length > 0
        ? active.simulationScenarios.map(
            (s) =>
              `- **${s.name}**: Output Index ${s.projectedOutputIndex}, Stability ${s.projectedStabilityIndex}`
          )
        : ['- No simulation scenario runs saved yet.']),
      ...(active.savedSimulationAi
        ? [`- **AI Simulation Estimate:** ${active.savedSimulationAi.outcomeExplanation}`]
        : []),
      ``,
      `## 8. Prototype Plan & Milestones (${prog.completed}/${prog.total} — ${prog.percent}%)`,
      `- **Prototype Stage:** ${protoPlan.currentStage}`,
      `- **Estimated Sample BOM Budget:** ~$${protoBudget} (Planning estimate only; no physical prototype claimed)`,
      ...active.milestones.map(
        (m) => `- [${m.completed ? 'x' : ' '}] (${m.stage}) ${m.label}`
      ),
      ``,
      `## 9. Evolution History & V1–V5 Conceptual Horizons`,
      ...active.evolutionLog.map(
        (e) =>
          `- **${e.revision}** (${e.date}, ${e.stageAtRevision}): ${e.summary} — ${e.rationale}`
      ),
      ...horizons.map(
        (h) => `- **${h.versionTag} (Hypothetical):** ${h.title} — ${h.keyUpgrade}`
      ),
    ];

    return lines.join('\n');
  }, [active, research]);

  if (!active) {
    return (
      <EmptyState
        icon={FileText}
        title="No inventions available"
        description="Create an invention to generate a technical dossier report."
      />
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(dossierMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted contexts; download remains available.
    }
  };

  const handleDownload = (format: 'md' | 'json') => {
    const content =
      format === 'md'
        ? dossierMarkdown
        : JSON.stringify(
            {
              generatedAt: new Date().toISOString(),
              invention: active,
              linkedResearch: research.filter((r) => r.linkedInventionId === active.id),
            },
            null,
            2
          );
    const blob = new Blob([content], {
      type: format === 'md' ? 'text/markdown;charset=utf-8' : 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${active.code.toLowerCase()}-dossier.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const prog = getInventionProgress(active);
  const linkedResearch = research.filter((r) => r.linkedInventionId === active.id);
  const protoPlan = active.prototypePlan || buildDefaultPrototypePlan(active);
  const protoBudget = protoPlan.materials.reduce(
    (sum, m) => sum + (Number(m.estimatedCostUsd) || 0),
    0
  );
  const horizons = active.evolutionRoadmap?.versions || buildSampleEvolutionVersions(active);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Invention Report Center
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Compile all 9 lifecycle sections from workspace records and export to PDF, Markdown, or JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select invention for report"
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
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#0A1122] hover:bg-slate-800/70 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy .MD'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownload('md')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export .MD</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownload('json')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 text-xs font-medium text-cyan-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export .JSON</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-violet-500/40 bg-[#131736] hover:bg-violet-600 text-xs font-medium text-violet-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Rendered 9-Section Dossier Preview */}
      <article className="print-dossier p-6 sm:p-8 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-6">
        <header className="pb-5 border-b border-slate-800/80 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="font-mono text-xs text-cyan-400 mb-1">
              {active.code} · Complete 9-Section Invention Dossier
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-50">
              {active.title}
            </h2>
            <p className="text-xs text-slate-400 mt-1.5">
              Domain: {active.domain} · Stage: {active.stage} · Lead: {active.leadEngineer} · Updated{' '}
              {formatShortDate(active.updatedAt)}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">Milestone Completion</div>
            <div className="font-display text-2xl font-bold text-cyan-300 tabular-nums">
              {prog.percent}%
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-xs font-semibold text-cyan-300 mb-1.5">1. Problem Statement</h3>
            <p className="text-sm text-slate-300 leading-relaxed">{active.problemStatement}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-cyan-300 mb-1.5">2. Core Mechanism</h3>
            <p className="text-sm text-slate-300 leading-relaxed">{active.coreMechanism}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-xs font-semibold text-cyan-300 mb-1.5">
              3. Idea Intelligence Analysis
            </h3>
            {active.savedAnalysis ? (
              <p className="text-sm text-slate-300 leading-relaxed">
                {active.savedAnalysis.technicalFeasibility.summary} (Unverified AI hypothesis)
              </p>
            ) : (
              <p className="text-xs text-slate-500">No Idea Intelligence report attached.</p>
            )}
          </div>
          <div>
            <h3 className="text-xs font-semibold text-cyan-300 mb-1.5">
              4. Novelty &amp; Prior-Art Comparison
            </h3>
            {active.savedNoveltyReport ? (
              <p className="text-sm text-slate-300 leading-relaxed">
                Approx. overlap ~{active.savedNoveltyReport.approximateOverallOverlapPercent}% ·{' '}
                {active.savedNoveltyReport.evidenceNote}
              </p>
            ) : (
              <p className="text-xs text-slate-500">No Novelty Analyzer report saved yet.</p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-xs font-semibold text-cyan-300 mb-2">
              5. Subsystems &amp; Architecture ({active.subsystems.length})
            </h3>
            <ul className="space-y-1.5 text-sm text-slate-300">
              {active.subsystems.map((s) => (
                <li key={s.id}>
                  <span className="font-medium text-slate-100">{s.name}</span> — {s.materialOrStack}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-cyan-300 mb-2">
              6. Linked Research References ({linkedResearch.length})
            </h3>
            {linkedResearch.length === 0 ? (
              <p className="text-sm text-slate-400">No research references linked yet.</p>
            ) : (
              <ul className="space-y-1.5 text-sm text-slate-300">
                {linkedResearch.map((r) => (
                  <li key={r.id}>
                    <span className="font-medium text-slate-100">{r.title}</span> ({r.sourceType})
                  </li>
                ))}
              </ul>
            )}
            {active.savedResearchExplanations && active.savedResearchExplanations.length > 0 && (
              <div className="mt-3 pt-2.5 border-t border-slate-800/70 space-y-1.5">
                <div className="text-[11px] font-medium text-violet-300">
                  Saved AI Research Explanations ({active.savedResearchExplanations.length} · Unverified)
                </div>
                <ul className="space-y-1 text-xs text-slate-300">
                  {active.savedResearchExplanations.map((exp) => (
                    <li key={exp.id}>
                      <span className="font-medium text-slate-100">{exp.sourceTitle}:</span>{' '}
                      {exp.plainLanguageSummary}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-xs font-semibold text-cyan-300 mb-1.5">
              7. Simulation Lab Estimates
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {active.savedSimulationAi
                ? `${active.savedSimulationAi.outcomeExplanation} (Hypothetical estimate only)`
                : `${active.simulationScenarios?.length || 0} hypothetical scenarios logged.`}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-cyan-300 mb-1.5">
              8. Prototype Blueprint &amp; Estimated BOM
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Stage: {protoPlan.currentStage} · {protoPlan.materials.length} BOM items · Est.
              sample total ~${protoBudget} (Planning estimate only).
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80">
          <h3 className="text-xs font-semibold text-violet-300 mb-2">
            9. Evolution Trajectory (Recorded + Hypothetical V1–V5)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {horizons.map((h) => (
              <div
                key={h.versionTag}
                className="p-2.5 rounded-lg bg-[#050914] border border-slate-800/80 text-xs"
              >
                <div className="font-mono text-cyan-400 font-semibold">{h.versionTag}</div>
                <div className="text-slate-200 font-medium mt-0.5 line-clamp-2">{h.title}</div>
              </div>
            ))}
          </div>
        </div>
      </article>
    </motion.div>
  );
}
