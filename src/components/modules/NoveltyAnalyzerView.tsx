import { FormEvent, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BarChart3,
  BookmarkCheck,
  Check,
  CheckSquare,
  Compass,
  Copy,
  Database,
  Download,
  ExternalLink,
  Globe,
  Layers,
  Lightbulb,
  Loader2,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Sparkles,
  Square,
  Wrench,
} from 'lucide-react';
import {
  Invention,
  NoveltyAnalysisReport,
  NoveltyCriterion,
  ResearchEntry,
} from '../../types/invention';
import { formatShortDate } from '../../utils/inventionHelpers';
import { NoveltyComparison3D } from '../three/NoveltyComparison3D';
import { EmptyState } from '../ui/EmptyState';
import { ProgressBar } from '../ui/ProgressBar';

interface VerifiedWebSource {
  title: string;
  uri: string;
}

interface NoveltyAnalyzerViewProps {
  inventions: Invention[];
  research: ResearchEntry[];
  selectedInventionId: string;
  onSelectInvention: (id: string) => void;
  onToggleNoveltyItem: (inventionId: string, criterionId: string) => void;
  onAddNoveltyItem: (inventionId: string, criterion: Omit<NoveltyCriterion, 'id'>) => void;
  onSaveNoveltyReport: (inventionId: string, report: NoveltyAnalysisReport) => void;
}

function isSafeHttpUrl(url?: string): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function NoveltyAnalyzerView({
  inventions,
  research,
  selectedInventionId,
  onSelectInvention,
  onToggleNoveltyItem,
  onAddNoveltyItem,
  onSaveNoveltyReport,
}: NoveltyAnalyzerViewProps) {
  const active =
    inventions.find((i) => i.id === selectedInventionId) || inventions[0];

  const [searchQuery, setSearchQuery] = useState('');
  const [report, setReport] = useState<NoveltyAnalysisReport | null>(null);
  const [verifiedSources, setVerifiedSources] = useState<VerifiedWebSource[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Manual checklist form state (preserved from original module)
  const [aspect, setAspect] = useState('');
  const [priorArtBaseline, setPriorArtBaseline] = useState('');
  const [proposedDifferentiation, setProposedDifferentiation] = useState('');

  useEffect(() => {
    if (!active) return;
    setSearchQuery(`${active.title} ${active.domain}`);
    setReport(active.savedNoveltyReport ?? null);
    setVerifiedSources([]);
    setErrorMessage(null);
    setSavedNotice(false);
  }, [active?.id]);

  const linkedResearch = useMemo(() => {
    if (!active) return [];
    const direct = research.filter((r) => r.linkedInventionId === active.id);
    if (direct.length > 0) return direct;
    return research.filter((r) => r.domain === active.domain).slice(0, 4);
  }, [active, research]);

  const reportMarkdown = useMemo(() => {
    if (!active || !report) return '';
    const lines = [
      `# Novelty & Innovation Analysis Report — ${active.code}: ${active.title}`,
      `Domain: ${active.domain} | Analyzed: ${report.analyzedAt} | Model: ${report.modelUsed}`,
      `Search Query: ${report.searchQueryUsed}`,
      ``,
      `> **IMPORTANT NOTICE:** ${report.legalDisclaimer}`,
      `> **Evidence Grounding:** ${report.evidenceNote}`,
      ``,
      `## Approximate Conceptual Overlap: ~${report.approximateOverallOverlapPercent}%`,
      `*(Approximate technical comparison only — not a legal patentability conclusion.)*`,
      ``,
      `## Similar Existing Approaches (${report.similarTechnologies.length})`,
      ...report.similarTechnologies.map((t) =>
        [
          `### ${t.title} [${t.sourceType}]`,
          `- Approximate Overlap: ~${t.approximateSimilarityPercent}%`,
          `- Date: ${t.publishedDate || 'Date not specified'}`,
          `- Source URL: ${t.sourceUrl ? t.sourceUrl : 'None verified (workspace/baseline note)'}`,
          `- Description: ${t.description}`,
          `- Similarities: ${t.similarities.join('; ') || 'None noted'}`,
          `- Differences: ${t.differences.join('; ') || 'None noted'}`,
        ].join('\n')
      ),
      ``,
      `## Common Features vs. Distinctive Features`,
      `### Common Features`,
      ...(report.commonFeatures.map((f) => `- ${f}`)),
      `### Potentially Distinctive Features`,
      ...(report.distinctiveFeatures.map((f) => `- ${f}`)),
      ``,
      `## Dimension Comparison`,
      ...report.dimensionComparison.map(
        (d) =>
          `- **${d.dimension}** (~${d.approximateOverlapPercent}% overlap): Yours: ${d.userApproach} | Existing: ${d.existingBaseline}`
      ),
      ``,
      `## Innovation Gaps & Investigation Areas`,
      ...report.innovationGaps.map(
        (g) =>
          `- **${g.gapTitle}** — Limitation: ${g.limitationInExisting} | Next Step: ${g.suggestedInvestigation}`
      ),
      ``,
      `## Improvement Engine Options`,
      ...report.improvementOptions.map(
        (o) =>
          `- **${o.approachTitle}** — Trade-offs: ${o.tradeoffs} | Benefits: ${o.benefits.join('; ')} | Limitations: ${o.limitations.join('; ')}`
      ),
    ];
    return lines.join('\n');
  }, [active, report]);

  if (!active) {
    return (
      <EmptyState
        icon={Compass}
        title="No inventions available"
        description="Create an invention first to analyze prior-art differentiation and innovation gaps."
      />
    );
  }

  const reviewedCount = active.noveltyChecklist.filter((c) => c.reviewed).length;
  const totalCount = active.noveltyChecklist.length;
  const reviewPercent =
    totalCount > 0 ? Math.round((reviewedCount / totalCount) * 100) : 0;

  const isReportSaved =
    Boolean(report) &&
    active.savedNoveltyReport?.analyzedAt === report?.analyzedAt;

  const handleAnalyze = async () => {
    setErrorMessage(null);
    setSavedNotice(false);
    setIsAnalyzing(true);

    try {
      const response = await fetch('/api/novelty/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inventionId: active.id,
          title: active.title,
          domain: active.domain,
          summary: active.summary,
          problemStatement: active.problemStatement,
          coreMechanism: active.coreMechanism,
          searchQuery: searchQuery.trim(),
          workspaceSampleRefs: linkedResearch.map((r) => ({
            title: r.title,
            sourceType: r.sourceType,
            referenceNote: r.referenceNote,
            keyTakeaway: r.keyTakeaway,
            isSampleRecord: r.isSampleRecord,
          })),
        }),
      });

      const data = (await response.json()) as {
        report?: NoveltyAnalysisReport;
        verifiedWebSources?: VerifiedWebSource[];
        error?: string;
      };

      if (!response.ok || !data.report) {
        setErrorMessage(
          data.error || 'Unable to complete novelty analysis. Please try again.'
        );
        return;
      }

      setReport(data.report);
      setVerifiedSources(
        Array.isArray(data.verifiedWebSources) ? data.verifiedWebSources : []
      );
    } catch {
      setErrorMessage(
        'Network error reaching the novelty analysis service. Verify the server is running and try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveReport = () => {
    if (!report) return;
    onSaveNoveltyReport(active.id, report);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleCopyReport = async () => {
    if (!reportMarkdown) return;
    try {
      await navigator.clipboard.writeText(reportMarkdown);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 1800);
    } catch {
      // Clipboard blocked in sandbox; file download remains available
    }
  };

  const handleDownloadReport = (format: 'md' | 'json') => {
    if (!report) return;
    const content =
      format === 'md'
        ? reportMarkdown
        : JSON.stringify(
            {
              inventionCode: active.code,
              inventionTitle: active.title,
              report,
              verifiedWebSources: verifiedSources,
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
    link.download = `${active.code.toLowerCase()}-novelty-analysis.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleChecklistSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !aspect.trim() ||
      !priorArtBaseline.trim() ||
      !proposedDifferentiation.trim()
    ) {
      return;
    }
    onAddNoveltyItem(active.id, {
      aspect: aspect.trim(),
      priorArtBaseline: priorArtBaseline.trim(),
      proposedDifferentiation: proposedDifferentiation.trim(),
      reviewed: false,
    });
    setAspect('');
    setPriorArtBaseline('');
    setProposedDifferentiation('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Header + Invention Selector */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Novelty & Innovation Analyzer
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Compare your invention against grounded web references and workspace prior art to map conceptual overlap, innovation gaps, and design trade-offs.
          </p>
        </div>

        <div className="w-full sm:w-80">
          <label htmlFor="novelty-inv-select" className="sr-only">
            Select Invention Project
          </label>
          <select
            id="novelty-inv-select"
            value={active.id}
            onChange={(e) => onSelectInvention(e.target.value)}
            className="w-full px-3.5 py-2 rounded-lg bg-[#0A1122] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
          >
            {inventions.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.code} — {inv.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Section 1: Invention Input & Scan Controls */}
      <section className="p-5 sm:p-6 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-cyan-400">
              <span>{active.code}</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-300 font-sans">{active.domain}</span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400 font-sans">Stage: {active.stage}</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-slate-50 mt-1">
              {active.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {report && (
              <button
                type="button"
                onClick={() => {
                  setReport(null);
                  setVerifiedSources([]);
                  setErrorMessage(null);
                }}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#070D1C] hover:bg-slate-800/80 text-xs font-medium text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear View</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800/60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Analyzing Prior Art...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>{report ? 'Re-Run Novelty Scan' : 'Run Novelty & Gap Scan'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-800/80 text-xs">
          <div className="p-3.5 rounded-lg bg-[#070D1C] border border-slate-800/70">
            <div className="font-semibold text-slate-400 mb-1">Idea Summary</div>
            <p className="text-slate-200 leading-relaxed">{active.summary}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#070D1C] border border-slate-800/70">
            <div className="font-semibold text-slate-400 mb-1">Problem Statement</div>
            <p className="text-slate-200 leading-relaxed">{active.problemStatement}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#070D1C] border border-slate-800/70">
            <div className="font-semibold text-cyan-400 mb-1">Proposed Mechanism</div>
            <p className="text-slate-200 leading-relaxed">{active.coreMechanism}</p>
          </div>
        </div>

        {/* Prior-Art Search Query Input */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="novelty-search-query"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Existing Technology Search Focus
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="novelty-search-query"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter technical keywords or baseline mechanisms to search..."
                className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
          <div className="text-xs text-slate-400 sm:pb-2">
            Linked workspace references: <span className="font-mono text-slate-200">{linkedResearch.length}</span>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-4 rounded-lg bg-rose-950/40 border border-rose-500/40 flex flex-wrap items-start justify-between gap-3 text-xs text-rose-200"
          >
            <div className="flex items-start gap-3 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-semibold text-rose-100">Novelty Analysis Failed</div>
                <p className="mt-0.5">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-400/40 bg-rose-900/40 hover:bg-rose-800/50 text-rose-100 text-[11px] font-medium cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}
      </section>

      {/* Loading Skeleton State */}
      {isAnalyzing && (
        <div className="p-6 rounded-xl bg-[#0A1122] border border-cyan-500/30 space-y-4">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" aria-hidden="true" />
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Querying Grounded Web Sources & Synthesizing Comparison
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Cross-checking existing engineering approaches, conceptual overlap, innovation gaps, and trade-offs.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-28 rounded-lg bg-[#070D1C] border border-slate-800/80 p-4 space-y-2.5"
              >
                <div className="h-3 w-1/2 rounded bg-slate-800" />
                <div className="h-2.5 w-full rounded bg-slate-800/70" />
                <div className="h-2.5 w-4/5 rounded bg-slate-800/60" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visual Analysis 3D Viewport (Always interactive — shows baseline before scan, full proximity map after scan) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              3D Technology Proximity & Gap Map
            </h2>
            <p className="text-xs text-slate-400">
              Interactive 3D view positioning existing technologies by approximate conceptual proximity and highlighting unaddressed innovation gaps.
            </p>
          </div>
          {report && (
            <div className="text-xs font-mono text-cyan-300 tabular-nums">
              Approx. Overall Overlap: ~{report.approximateOverallOverlapPercent}% (non-legal estimate)
            </div>
          )}
        </div>

        <NoveltyComparison3D
          invention={active}
          report={report}
          linkedResearch={linkedResearch}
        />
      </section>

      {/* Empty State before first scan */}
      {!report && !isAnalyzing && (
        <div className="p-8 rounded-xl bg-[#0A1122] border border-slate-800/80 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#0F1E3D] border border-cyan-500/30 flex items-center justify-center mx-auto">
            <Scale className="w-5 h-5 text-cyan-400" aria-hidden="true" />
          </div>
          <h3 className="font-display text-base font-semibold text-slate-100">
            Ready to Run Prior-Art & Innovation Gap Scan
          </h3>
          <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
            Click <strong className="text-slate-200">Run Novelty & Gap Scan</strong> above to search for similar existing technologies, inspect verified web references vs. workspace sample records, map similarity dimensions, and surface design trade-offs. Results are approximate engineering aids and never legal patentability rulings.
          </p>
        </div>
      )}

      {/* Full Novelty Analysis Report Output */}
      {report && !isAnalyzing && (
        <div className="space-y-6">
          {/* Mandatory Legal Disclaimer & Grounding Transparency Banner */}
          <div className="p-4 sm:p-5 rounded-xl bg-[#070D1C] border border-amber-500/30 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Approximate Engineering Comparison — Not Legal Novelty or Patentability Advice</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium">
                {report.groundingStatus === 'verified_web_sources' ? (
                  <>
                    <Globe className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                    <span className="text-cyan-300">Verified Web Grounding Included</span>
                  </>
                ) : report.groundingStatus === 'workspace_sample_only' ? (
                  <>
                    <Database className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    <span className="text-amber-300">Workspace Sample Data Only</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    <span className="text-slate-300">Limited External Evidence</span>
                  </>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {report.legalDisclaimer}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              <strong className="text-slate-200">Evidence Status:</strong> {report.evidenceNote}
            </p>
          </div>

          {/* Report Action Bar (Save & Export) */}
          <div className="p-4 rounded-xl bg-[#0A1122] border border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400">
              Analyzed <span className="text-slate-200">{formatShortDate(report.analyzedAt.slice(0, 10))}</span> · Query:{' '}
              <span className="text-slate-200">{report.searchQueryUsed}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSaveReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-medium text-white transition-colors cursor-pointer"
              >
                {savedNotice || isReportSaved ? (
                  <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {savedNotice
                    ? 'Saved to Project'
                    : isReportSaved
                    ? 'Saved in Project'
                    : 'Save Report to Project'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#070D1C] hover:bg-slate-800/80 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
              >
                {copiedReport ? (
                  <Check className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                )}
                <span>{copiedReport ? 'Copied' : 'Copy Markdown'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadReport('md')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#070D1C] hover:bg-slate-800/80 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <span>Export .MD</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadReport('json')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 text-xs font-medium text-cyan-200 hover:text-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export .JSON</span>
              </button>
            </div>
          </div>

          {/* Section 2: Similar Invention Explorer */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Globe className="w-4.5 h-4.5 text-cyan-400" aria-hidden="true" />
                <span>Similar Invention & Prior-Approach Explorer</span>
              </h2>
              <span className="text-xs text-slate-400">
                {report.similarTechnologies.length} comparable approaches identified
              </span>
            </div>

            {report.similarTechnologies.length === 0 ? (
              <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 text-xs text-slate-400">
                No sufficiently close prior approaches could be reliably matched for this query. Try broadening your technical search focus above.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {report.similarTechnologies.map((tech) => {
                  const hasValidUrl =
                    tech.sourceType === 'Verified Web Source' &&
                    isSafeHttpUrl(tech.sourceUrl);
                  return (
                    <article
                      key={tech.id}
                      className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium">
                            {tech.sourceType === 'Verified Web Source' ? (
                              <>
                                <Globe className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                                <span className="text-cyan-300">Verified Web Source</span>
                              </>
                            ) : (
                              <>
                                <Database className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                                <span className="text-amber-300">Workspace Sample / Baseline</span>
                              </>
                            )}
                            <span className="text-slate-600">·</span>
                            <span className="text-slate-400">
                              {tech.publishedDate || 'Date not specified'}
                            </span>
                          </div>

                          <span className="font-mono text-xs text-blue-300 tabular-nums">
                            ~{tech.approximateSimilarityPercent}% overlap
                          </span>
                        </div>

                        <h3 className="font-display text-base font-semibold text-slate-100">
                          {tech.title}
                        </h3>

                        <p className="text-xs text-slate-300 leading-relaxed">
                          {tech.description}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/70 text-xs">
                          <div>
                            <div className="font-medium text-slate-400 mb-1">
                              Overlapping Aspects
                            </div>
                            <ul className="space-y-1 text-slate-300 list-disc pl-4">
                              {tech.similarities.slice(0, 3).map((s, idx) => (
                                <li key={idx}>{s}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-medium text-cyan-400 mb-1">
                              Key Differences
                            </div>
                            <ul className="space-y-1 text-slate-200 list-disc pl-4">
                              {tech.differences.slice(0, 3).map((d, idx) => (
                                <li key={idx}>{d}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800/70 flex items-center justify-between gap-2 text-xs">
                        {hasValidUrl ? (
                          <a
                            href={tech.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 underline-offset-2 hover:underline truncate"
                          >
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{tech.sourceUrl}</span>
                          </a>
                        ) : (
                          <span className="text-slate-500">
                            No verified external URL — workspace/baseline comparison only
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Direct Grounded Web Citations List */}
            {verifiedSources.length > 0 && (
              <div className="p-4 rounded-xl bg-[#070D1C] border border-slate-800/80 space-y-2">
                <div className="text-xs font-semibold text-cyan-300">
                  Raw Verified Web Search References ({verifiedSources.length})
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {verifiedSources.map((src, idx) =>
                    isSafeHttpUrl(src.uri) ? (
                      <li key={idx} className="truncate">
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-cyan-300 truncate"
                        >
                          <ExternalLink className="w-3 h-3 text-cyan-400 shrink-0" aria-hidden="true" />
                          <span className="truncate">{src.title}</span>
                        </a>
                      </li>
                    ) : null
                  )}
                </ul>
              </div>
            )}
          </section>

          {/* Section 3: Similarity Comparison Chart & Feature Breakdown */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Dimension Comparison Chart */}
            <div className="lg:col-span-7 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                  <span>Dimensional Similarity Comparison</span>
                </h2>
                <span className="text-[11px] text-slate-400">
                  Approximate Conceptual Overlap (Not Legal Assessment)
                </span>
              </div>

              <div className="space-y-4">
                {report.dimensionComparison.map((dim, idx) => {
                  const pct = Math.max(0, Math.min(100, dim.approximateOverlapPercent));
                  return (
                    <div
                      key={idx}
                      className="p-3.5 rounded-lg bg-[#070D1C] border border-slate-800/70 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-100">
                          {dim.dimension}
                        </span>
                        <span className="font-mono text-cyan-300 tabular-nums">
                          ~{pct}% approx. overlap
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                        <div>
                          <span className="text-cyan-400 font-medium">Your Approach: </span>
                          <span className="text-slate-300">{dim.userApproach}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-medium">Existing Baseline: </span>
                          <span className="text-slate-400">{dim.existingBaseline}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Common vs Distinctive Features */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3">
                <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-400" aria-hidden="true" />
                  <span>Common Features in Existing Solutions</span>
                </h3>
                <ul className="space-y-2 text-xs text-slate-300 list-disc pl-4">
                  {report.commonFeatures.map((feat, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-xl bg-[#0A1122] border border-cyan-500/30 space-y-3">
                <h3 className="font-display text-base font-semibold text-cyan-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                  <span>Potentially Distinctive Features</span>
                </h3>
                <ul className="space-y-2 text-xs text-slate-200 list-disc pl-4">
                  {report.distinctiveFeatures.map((feat, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {feat}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Section 4: Innovation Gap Finder */}
          <section className="space-y-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Lightbulb className="w-4.5 h-4.5 text-emerald-400" aria-hidden="true" />
                <span>Innovation Gap Finder</span>
              </h2>
              <p className="text-xs text-slate-400">
                Unresolved technical bottlenecks in existing solutions and recommended engineering investigations.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {report.innovationGaps.map((gap, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3"
                >
                  <div className="font-mono text-[11px] text-emerald-400">
                    GAP OPPORTUNITY {idx + 1}
                  </div>
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    {gap.gapTitle}
                  </h3>
                  <div className="text-xs space-y-2">
                    <div>
                      <div className="font-medium text-slate-400 mb-0.5">
                        Limitation in Existing Approaches
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        {gap.limitationInExisting}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-slate-800/70">
                      <div className="font-medium text-emerald-300 mb-0.5">
                        Suggested Investigation
                      </div>
                      <p className="text-slate-200 leading-relaxed">
                        {gap.suggestedInvestigation}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 5: Improvement Engine */}
          <section className="space-y-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Wrench className="w-4.5 h-4.5 text-blue-400" aria-hidden="true" />
                <span>Improvement Engine — Alternative Design Approaches</span>
              </h2>
              <p className="text-xs text-slate-400">
                Candidate architectural variations evaluating benefits, limitations, and engineering trade-offs.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {report.improvementOptions.map((opt, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3"
                >
                  <h3 className="font-display text-sm font-semibold text-cyan-200">
                    {opt.approachTitle}
                  </h3>

                  <div className="text-xs space-y-2.5">
                    <div>
                      <div className="font-medium text-emerald-400 mb-1">Benefits</div>
                      <ul className="space-y-1 text-slate-300 list-disc pl-4">
                        {opt.benefits.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="font-medium text-amber-400 mb-1">Limitations</div>
                      <ul className="space-y-1 text-slate-300 list-disc pl-4">
                        {opt.limitations.map((l, i) => (
                          <li key={i}>{l}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 border-t border-slate-800/70">
                      <div className="font-medium text-slate-400 mb-0.5">
                        Engineering Trade-offs
                      </div>
                      <p className="text-slate-200 leading-relaxed">{opt.tradeoffs}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Preserved Section: Manual Claim & Prior-Art Differentiation Checklist */}
      <section className="pt-6 border-t border-slate-800/80 space-y-4">
        <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-7">
            <div className="font-mono text-xs text-cyan-400 mb-1">
              {active.code} · Manual Claim Matrix
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Prior-Art Differentiation Checklist
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Manual verification tracking — verify each technical claim against cited prior art before formal review.
            </p>
          </div>
          <div className="md:col-span-5">
            <ProgressBar
              percent={reviewPercent}
              label={`Criteria verified (${reviewedCount} of ${totalCount})`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            {active.noveltyChecklist.length === 0 ? (
              <EmptyState
                icon={Compass}
                title="No differentiation criteria logged"
                description="Add a technical aspect on the right to compare your mechanism against prior art."
              />
            ) : (
              active.noveltyChecklist.map((item) => (
                <div
                  key={item.id}
                  className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleNoveltyItem(active.id, item.id)}
                      className="flex items-center gap-2.5 text-left cursor-pointer group"
                    >
                      {item.reviewed ? (
                        <CheckSquare className="w-4.5 h-4.5 text-cyan-400 shrink-0" />
                      ) : (
                        <Square className="w-4.5 h-4.5 text-slate-500 group-hover:text-slate-300 shrink-0" />
                      )}
                      <span className="font-display text-sm font-semibold text-slate-100">
                        {item.aspect}
                      </span>
                    </button>
                    <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                      {item.reviewed ? 'Reviewed' : 'Pending Review'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/70 text-xs">
                    <div>
                      <div className="font-medium text-slate-400 mb-1">
                        Prior-Art Baseline
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        {item.priorArtBaseline}
                      </p>
                    </div>
                    <div>
                      <div className="font-medium text-cyan-400 mb-1">
                        Proposed Differentiation
                      </div>
                      <p className="text-slate-200 leading-relaxed">
                        {item.proposedDifferentiation}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleChecklistSubmit}
            className="lg:col-span-4 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4"
          >
            <h3 className="font-display text-base font-semibold text-slate-100">
              Add Comparison Criterion
            </h3>

            <div>
              <label
                htmlFor="nov-aspect"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Technical Feature / Claim Aspect
              </label>
              <input
                id="nov-aspect"
                type="text"
                value={aspect}
                onChange={(e) => setAspect(e.target.value)}
                placeholder="e.g., Radial thermal compliance interface"
                className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div>
              <label
                htmlFor="nov-prior"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Known Prior-Art Approach
              </label>
              <textarea
                id="nov-prior"
                rows={2}
                value={priorArtBaseline}
                onChange={(e) => setPriorArtBaseline(e.target.value)}
                placeholder="How do existing systems implement this?"
                className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div>
              <label
                htmlFor="nov-diff"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Proposed Differentiation
              </label>
              <textarea
                id="nov-diff"
                rows={2}
                value={proposedDifferentiation}
                onChange={(e) => setProposedDifferentiation(e.target.value)}
                placeholder="What structural or algorithmic difference makes this distinct?"
                className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Criterion</span>
            </button>
          </form>
        </div>
      </section>
    </motion.div>
  );
}
