import { useState, FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  Check,
  Compass,
  Cpu,
  Eraser,
  FolderPlus,
  Layers,
  Lightbulb,
  Map,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import {
  IdeaAnalysisResult,
  IdeaRecord,
  Invention,
} from '../../types/invention';
import { formatShortDate } from '../../utils/inventionHelpers';
import { IdeaNetwork3D } from '../three/IdeaNetwork3D';
import { EmptyState } from '../ui/EmptyState';
import { MetadataLine } from '../ui/MetadataLine';

interface IdeaIntelligenceViewProps {
  ideas: IdeaRecord[];
  inventions: Invention[];
  onAddIdea: (idea: Omit<IdeaRecord, 'id' | 'createdAt'>) => void;
  onPromoteIdea: (idea: IdeaRecord) => void;
  onDeleteIdea: (ideaId: string) => void;
  onSaveAnalysisAsNewProject: (
    ideaText: string,
    analysis: IdeaAnalysisResult
  ) => void;
  onAttachAnalysisToProject: (
    inventionId: string,
    analysis: IdeaAnalysisResult
  ) => void;
}

const DOMAIN_HINTS = [
  'Auto-detect Domain',
  'Clean Energy',
  'MedTech Hardware',
  'Acoustic Sensing',
  'Distributed Systems',
  'Materials Engineering',
  'Autonomous Robotics',
  'Optical Photonics',
];

const EXAMPLE_IDEAS = [
  {
    label: 'Passive Solar Desalination Wick',
    domain: 'Clean Energy',
    text: 'A zero-pump coastal solar desalination unit using vertically stacked carbonized cellulose wicks that automatically flush crystallized salt back into the brine reservoir every night via gravity siphon, avoiding membrane clogging and lowering maintenance for off-grid clinics.',
  },
  {
    label: 'Haptic Surgical Torque Sleeve',
    domain: 'MedTech Hardware',
    text: 'An autoclavable slip-on magnetic snap-clutch sleeve for orthopedic micro-screwdrivers that delivers an unmistakable mechanical axial click when reaching 0.45 N·m torque, helping surgeons avoid stripping fragile bone threads through double surgical gloves without batteries or electronics.',
  },
  {
    label: 'Mycelium Acoustic Office Baffle',
    domain: 'Materials Engineering',
    text: 'Compostable architectural acoustic baffles grown from hemp hurd and fungal mycelium, molded with variable-depth Helmholtz micro-cavities tuned to absorb 500–2000 Hz human speech clutter and treated with a mineral silicate wash for commercial fire compliance.',
  },
];

export function IdeaIntelligenceView({
  ideas,
  inventions,
  onAddIdea,
  onPromoteIdea,
  onDeleteIdea,
  onSaveAnalysisAsNewProject,
  onAttachAnalysisToProject,
}: IdeaIntelligenceViewProps) {
  const [ideaText, setIdeaText] = useState('');
  const [domainHint, setDomainHint] = useState(DOMAIN_HINTS[0]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<IdeaAnalysisResult | null>(null);

  const [targetProjectId, setTargetProjectId] = useState<string>(
    inventions[0]?.id || ''
  );
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [domainFilter, setDomainFilter] = useState('All');

  const handleAnalyze = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = ideaText.trim();

    if (!trimmed) {
      setErrorMessage('Please enter an invention idea in the workspace above before analyzing.');
      return;
    }

    if (trimmed.length < 10) {
      setErrorMessage('Please provide a bit more detail (at least 10 characters) so the engine can produce a useful breakdown.');
      return;
    }

    setErrorMessage(null);
    setSaveFeedback(null);
    setIsAnalyzing(true);

    try {
      const response = await fetch('/api/ideas/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ideaText: trimmed,
          domainHint: domainHint === 'Auto-detect Domain' ? '' : domainHint,
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          typeof payload?.error === 'string' && payload.error
            ? payload.error
            : `Analysis request failed (${response.status}).`
        );
      }

      if (!payload?.analysis) {
        throw new Error('Unexpected response format from analysis service.');
      }

      const result: IdeaAnalysisResult = {
        ...payload.analysis,
        analyzedAt: payload.analyzedAt || new Date().toISOString(),
        modelUsed: payload.model || 'gemini-4-hydrogen',
        isUnverifiedAiSuggestion: true,
      };

      setAnalysis(result);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to complete idea analysis. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClear = () => {
    setIdeaText('');
    setDomainHint(DOMAIN_HINTS[0]);
    setAnalysis(null);
    setErrorMessage(null);
    setSaveFeedback(null);
  };

  const handleSelectExample = (example: (typeof EXAMPLE_IDEAS)[number]) => {
    setIdeaText(example.text);
    setDomainHint(example.domain);
    setErrorMessage(null);
    setSaveFeedback(null);
  };

  const handleSaveAsNewProject = () => {
    if (!analysis) return;
    onSaveAnalysisAsNewProject(ideaText.trim(), analysis);
    setSaveFeedback(`Saved "${analysis.suggestedTitle}" as a new Invention project.`);
  };

  const handleAttachToExisting = () => {
    if (!analysis || !targetProjectId) return;
    onAttachAnalysisToProject(targetProjectId, analysis);
    const target = inventions.find((i) => i.id === targetProjectId);
    setSaveFeedback(
      `Analysis attached to ${target ? `${target.code} (${target.title})` : 'selected project'}.`
    );
  };

  const handleSaveToBacklog = () => {
    if (!analysis) return;
    onAddIdea({
      title: analysis.suggestedTitle,
      domain: analysis.suggestedDomain,
      problem: analysis.problemIdentification,
      hypothesis: analysis.possibleSolutions[0] || ideaText.trim(),
      constraints:
        analysis.technicalFeasibility.keyChallenges[0] ||
        'Preliminary AI hypothesis — verify constraints.',
      savedAnalysis: analysis,
    });
    setSaveFeedback('Saved concept and AI analysis to your Idea Backlog.');
  };

  const filteredIdeas = ideas.filter((idea) =>
    domainFilter === 'All' ? true : idea.domain === domainFilter
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* Module Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-cyan-400 tracking-wide mb-1">
            PROJECT INVENTION OS · AI Feasibility &amp; Architecture Workbench
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-50">
            Idea Intelligence Engine
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Enter an early-stage invention concept to decompose its problem space, root causes, technical feasibility, resource requirements, and roadmap.
          </p>
        </div>
        <div className="font-mono tabular-nums text-xs text-slate-400">
          {ideas.length} backlog concepts
        </div>
      </div>

      {/* Input Workbench */}
      <section
        aria-labelledby="idea-input-heading"
        className="rounded-2xl bg-[#0A1122] border border-slate-800/90 p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="idea-input-heading"
            className="font-display text-base font-semibold text-slate-100"
          >
            Concept Input Workspace
          </h2>

          {/* Example Ideas */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 mr-1">Example ideas:</span>
            {EXAMPLE_IDEAS.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => handleSelectExample(ex)}
                className="px-3 py-1.5 rounded-lg border border-slate-800 bg-[#050914] hover:border-cyan-500/40 text-xs font-medium text-slate-300 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="space-y-4">
          <div>
            <label htmlFor="idea-engine-textarea" className="sr-only">
              Describe your invention idea
            </label>
            <textarea
              id="idea-engine-textarea"
              rows={6}
              value={ideaText}
              onChange={(e) => {
                setIdeaText(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Describe the core mechanism, target environment, problem bottleneck, and constraints of your invention idea..."
              className="w-full p-4 rounded-xl bg-[#050914] border border-slate-800 text-sm sm:text-base text-slate-100 placeholder:text-slate-500 leading-relaxed focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 resize-y min-h-[150px]"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Tip: Include target operating environment, materials or stack, and primary failure mode to avoid.
              </span>
              <span className="font-mono tabular-nums">
                {ideaText.length} / 8000 chars
              </span>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-950/50 border border-red-800/80 flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm text-red-200"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
              {ideaText.trim().length >= 10 && (
                <button
                  type="button"
                  onClick={() => handleAnalyze()}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-400/40 bg-red-900/40 hover:bg-red-800/50 text-red-100 text-xs font-medium cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3">
              <label htmlFor="idea-domain-hint" className="text-xs text-slate-400 whitespace-nowrap">
                Domain Context:
              </label>
              <select
                id="idea-domain-hint"
                value={domainHint}
                onChange={(e) => setDomainHint(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                {DOMAIN_HINTS.map((hint) => (
                  <option key={hint} value={hint}>
                    {hint}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleClear}
                disabled={isAnalyzing && !ideaText}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-700/90 text-slate-300 hover:text-white hover:bg-slate-800/60 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Eraser className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Clear</span>
              </button>

              <button
                type="submit"
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-blue-700/60 text-white text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-wait"
              >
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isAnalyzing ? 'Analyzing Concept...' : 'Analyze Idea'}</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* 3D Idea Visualization */}
      <section aria-labelledby="idea-3d-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="idea-3d-heading"
              className="font-display text-lg font-semibold text-slate-100"
            >
              3D Idea Relationship Matrix
            </h2>
            <p className="text-xs text-slate-400">
              Visualizes animated connections between problems, concepts, and solution pathways.
            </p>
          </div>
        </div>
        <IdeaNetwork3D
          ideas={ideas}
          activeAnalysis={analysis}
          onSelectIdea={(idea) => {
            setIdeaText(`${idea.problem} — ${idea.hypothesis}`);
            if (idea.savedAnalysis) {
              setAnalysis(idea.savedAnalysis);
            }
          }}
        />
      </section>

      {/* Futuristic Loading Animation */}
      {isAnalyzing && (
        <section
          aria-live="polite"
          aria-label="Analyzing invention idea"
          className="space-y-5"
        >
          <div className="p-5 rounded-xl bg-[#0A1429] border border-cyan-500/40 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Cpu className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                <span className="font-display text-sm font-semibold text-cyan-200">
                  Decomposing concept architecture across 8 engineering dimensions...
                </span>
              </div>
              <span className="font-mono text-xs text-cyan-400">Gemini Analysis</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden relative">
              <motion.div
                className="h-full w-1/3 rounded-full bg-gradient-to-r from-blue-600 via-cyan-400 to-blue-500"
                animate={{ x: ['-100%', '320%'] }}
                transition={{
                  repeat: Infinity,
                  duration: 1.4,
                  ease: 'easeInOut',
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3 animate-pulse"
              >
                <div className="h-4 w-44 rounded bg-slate-800" />
                <div className="h-3 w-full rounded bg-slate-800/70" />
                <div className="h-3 w-5/6 rounded bg-slate-800/70" />
                <div className="h-3 w-2/3 rounded bg-slate-800/60" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* AI-Generated Analysis Output */}
      {!isAnalyzing && analysis && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          aria-labelledby="analysis-results-heading"
          className="space-y-5"
        >
          {/* Explicit Unverified AI Label Banner */}
          <div className="p-4 rounded-xl bg-[#0A1429] border border-amber-500/40 flex items-start gap-3 text-xs sm:text-sm text-amber-100">
            <AlertTriangle className="w-4.5 h-4.5 text-amber-400 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <span className="font-semibold text-amber-300">
                Unverified AI-Generated Suggestions:
              </span>{' '}
              These sections are preliminary engineering hypotheses generated by Gemini ({analysis.modelUsed}). They are not verified research findings, prior-art clearances, or experimental results.
            </div>
          </div>

          {/* Save Analysis Action Bar */}
          <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-xs text-cyan-400 font-medium">
                {analysis.suggestedDomain} · Unverified AI Draft
              </div>
              <h2
                id="analysis-results-heading"
                className="font-display text-xl font-bold text-slate-50 truncate mt-0.5"
              >
                {analysis.suggestedTitle}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleSaveAsNewProject}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Analysis as New Project</span>
              </button>

              {inventions.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Select existing project to attach analysis"
                    value={targetProjectId}
                    onChange={(e) => setTargetProjectId(e.target.value)}
                    className="px-2.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-200 max-w-[190px] focus:outline-none focus:border-cyan-500"
                  >
                    {inventions.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.code} — {inv.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAttachToExisting}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 text-xs font-medium text-cyan-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save to Project</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleSaveToBacklog}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Save to Backlog</span>
              </button>
            </div>
          </div>

          {saveFeedback && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-[#091A2B] border border-cyan-500/40 flex items-center gap-2 text-xs sm:text-sm text-cyan-200"
            >
              <Check className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
              <span>{saveFeedback}</span>
            </div>
          )}

          {/* 8 Organized Analysis Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 01. Problem Identification */}
            <article className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
                  <Search className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                  <span>01. Problem Identification</span>
                </h3>
                <span className="text-[11px] text-amber-300/90">Unverified AI</span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {analysis.problemIdentification}
              </p>
            </article>

            {/* 02. Root Cause Analysis */}
            <article className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                  <span>02. Root Cause Analysis</span>
                </h3>
                <span className="text-[11px] text-amber-300/90">Unverified AI</span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {analysis.rootCauseAnalysis}
              </p>
            </article>

            {/* 03. Target Users */}
            <article className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                  <span>03. Target Users</span>
                </h3>
                <span className="text-[11px] text-amber-300/90">Unverified AI</span>
              </div>
              <ul className="space-y-2 text-sm text-slate-300">
                {analysis.targetUsers.map((userGroup, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-xs text-cyan-400 mt-0.5">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="leading-relaxed">{userGroup}</span>
                  </li>
                ))}
              </ul>
            </article>

            {/* 04. Possible Solutions */}
            <article className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                  <span>04. Possible Solutions</span>
                </h3>
                <span className="text-[11px] text-amber-300/90">Unverified AI</span>
              </div>
              <ul className="space-y-2 text-sm text-slate-300">
                {analysis.possibleSolutions.map((sol, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-xs text-blue-400 mt-0.5">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="leading-relaxed">{sol}</span>
                  </li>
                ))}
              </ul>
            </article>

            {/* 05. Technical Feasibility */}
            <article className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                  <span>05. Technical Feasibility</span>
                </h3>
                <span className="text-[11px] text-amber-300/90">Unverified AI</span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {analysis.technicalFeasibility.summary}
              </p>
              <div className="pt-2 border-t border-slate-800/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="font-medium text-slate-400 mb-1.5">Key Challenges</div>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside">
                    {analysis.technicalFeasibility.keyChallenges.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-medium text-cyan-400 mb-1.5">Assumptions to Verify</div>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside">
                    {analysis.technicalFeasibility.assumptionsToVerify.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>

            {/* 06. Resource Requirements */}
            <article className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                  <span>06. Resource Requirements</span>
                </h3>
                <span className="text-[11px] text-amber-300/90">Unverified AI</span>
              </div>
              <p className="text-xs text-cyan-300 font-medium">
                Estimated Scope: {analysis.resourceRequirements.estimatedScope}
              </p>
              <div className="pt-2 border-t border-slate-800/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="font-medium text-slate-400 mb-1.5">Skills &amp; Roles</div>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside">
                    {analysis.resourceRequirements.skillsAndRoles.map((role, idx) => (
                      <li key={idx}>{role}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-medium text-slate-400 mb-1.5">Equipment &amp; Stack</div>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside">
                    {analysis.resourceRequirements.equipmentAndStack.map((eq, idx) => (
                      <li key={idx}>{eq}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>

            {/* 07. Development Roadmap */}
            <article className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
                  <Map className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                  <span>07. Development Roadmap</span>
                </h3>
                <span className="text-[11px] text-amber-300/90">Unverified AI</span>
              </div>
              <div className="divide-y divide-slate-800/70">
                {analysis.developmentRoadmap.map((step, idx) => (
                  <div key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="text-xs font-semibold text-cyan-300">
                      {step.phase}
                    </div>
                    <div className="text-sm text-slate-200">{step.objective}</div>
                    <div className="text-xs text-slate-400">
                      Deliverable: {step.deliverable}
                    </div>
                  </div>
                ))}
              </div>
            </article>

            {/* 08. Risks and Limitations */}
            <article className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                  <span>08. Risks and Limitations</span>
                </h3>
                <span className="text-[11px] text-amber-300/90">Unverified AI</span>
              </div>
              <div className="divide-y divide-slate-800/70">
                {analysis.risksAndLimitations.map((item, idx) => (
                  <div key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-100">
                        {item.risk}
                      </span>
                      <span className="text-[11px] text-amber-300 whitespace-nowrap shrink-0">
                        {item.impact}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      Mitigation: {item.mitigation}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </motion.section>
      )}

      {/* Existing Saved Concept Backlog */}
      <section aria-labelledby="backlog-heading" className="space-y-4 pt-2 border-t border-slate-800/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="backlog-heading"
              className="font-display text-lg font-semibold text-slate-100"
            >
              Saved Concept Backlog
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Promote saved concepts or AI-analyzed ideas directly into active Invention projects.
            </p>
          </div>

          <select
            aria-label="Filter backlog by domain"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#0A1122] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="All">All Domains</option>
            {DOMAIN_HINTS.filter((d) => d !== 'Auto-detect Domain').map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {filteredIdeas.length === 0 ? (
          <EmptyState
            icon={Lightbulb}
            title="No concepts in this domain"
            description="Analyze an idea above and save it, or change the domain filter."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredIdeas.map((idea) => (
              <article
                key={idea.id}
                className="flex flex-col justify-between p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-semibold text-slate-100">
                        {idea.title}
                      </h3>
                      <MetadataLine
                        items={[
                          idea.domain,
                          formatShortDate(idea.createdAt),
                          idea.savedAnalysis ? 'Includes AI Analysis (Unverified)' : undefined,
                        ]}
                        className="mt-1"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteIdea(idea.id)}
                      aria-label={`Delete idea ${idea.title}`}
                      className="p-1.5 rounded-md text-slate-500 hover:text-red-400 hover:bg-slate-800/50 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                    {idea.problem}
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {idea.hypothesis}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/70 flex items-center justify-between gap-2">
                  {idea.savedAnalysis && (
                    <button
                      type="button"
                      onClick={() => setAnalysis(idea.savedAnalysis || null)}
                      className="text-xs font-medium text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      View AI Analysis
                    </button>
                  )}

                  {idea.promotedInventionId ? (
                    <span className="text-xs font-medium text-cyan-400 ml-auto">
                      In Pipeline
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPromoteIdea(idea)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F1E3D] hover:bg-blue-600 border border-cyan-500/30 text-xs font-medium text-cyan-200 hover:text-white transition-colors whitespace-nowrap ml-auto cursor-pointer"
                    >
                      <span>Promote to Invention</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}
