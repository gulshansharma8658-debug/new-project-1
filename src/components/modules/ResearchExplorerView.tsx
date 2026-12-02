import { useState, FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  BookOpen,
  BookmarkCheck,
  Check,
  Eraser,
  ExternalLink,
  FileText,
  FolderPlus,
  Globe,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  GroundedResearchWebSource,
  Invention,
  ResearchAiExplanation,
  ResearchEntry,
  ResearchSearchResponse,
} from '../../types/invention';
import { formatShortDate } from '../../utils/inventionHelpers';
import { KnowledgeUniverse3D } from '../three/KnowledgeUniverse3D';
import { EmptyState } from '../ui/EmptyState';
import { MetadataLine } from '../ui/MetadataLine';

interface ResearchExplorerViewProps {
  research: ResearchEntry[];
  inventions: Invention[];
  onAddResearch: (entry: Omit<ResearchEntry, 'id' | 'dateAdded' | 'isSampleRecord'>) => void;
  onDeleteResearch: (id: string) => void;
  onAttachExplanationToEntry: (
    researchId: string,
    explanation: ResearchAiExplanation
  ) => void;
  onSaveResearchExplanationToProject: (
    inventionId: string,
    explanation: ResearchAiExplanation
  ) => void;
  onInspectInvention: (id: string) => void;
}

const SOURCE_TYPES: ResearchEntry['sourceType'][] = [
  'Peer-Reviewed Paper',
  'Patent Filing',
  'Engineering Standard',
  'Field Observation',
];

const DISCIPLINES = [
  'All Disciplines',
  'Science',
  'Technology',
  'Engineering',
  'Biology',
  'Space',
  'Mathematics',
];

const SAMPLE_RESEARCH_EXCERPTS = [
  {
    label: 'Thermoelectric Seebeck Thin-Film Excerpt (Sample)',
    title: 'Bi2Te3-Sb2Te3 Superlattice Thermal Cycling Note',
    sourceType: 'Peer-Reviewed Paper' as ResearchEntry['sourceType'],
    text: 'Thin-film bismuth telluride / antimony telluride thermoelectric modules exhibit high room-temperature figure-of-merit (ZT ~ 1.0-1.4 in lab conditions), but repeated thermal cycling between 20C and 140C induces solder joint shear stress and diffusion across copper-bismuth interfaces unless a nickel diffusion barrier (>2 um) and compliant thermal interface pad are included.',
  },
  {
    label: 'Ultrasonic Flow Fouling Standard Excerpt (Sample)',
    title: 'Clamp-On Ultrasonic Transit-Time Metering Constraints',
    sourceType: 'Engineering Standard' as ResearchEntry['sourceType'],
    text: 'Clamp-on transit-time ultrasonic flowmeters require a minimum straight upstream pipe run of 10-15 diameters and acoustic couplant gel stability across seasonal temperature swings. Scale buildup >1.5 mm inside aged galvanized steel pipes attenuates 1 MHz shear waves and shifts calibration offset by up to 6-12% if uncompensated.',
  },
];

export function ResearchExplorerView({
  research,
  inventions,
  onAddResearch,
  onDeleteResearch,
  onAttachExplanationToEntry,
  onSaveResearchExplanationToProject,
  onInspectInvention,
}: ResearchExplorerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [title, setTitle] = useState('');
  const [sourceType, setSourceType] = useState<ResearchEntry['sourceType']>('Peer-Reviewed Paper');
  const [domain, setDomain] = useState('Clean Energy');
  const [referenceNote, setReferenceNote] = useState('');
  const [keyTakeaway, setKeyTakeaway] = useState('');
  const [linkedInventionId, setLinkedInventionId] = useState('');

  // Grounded Web Exploration state
  const [webQuery, setWebQuery] = useState('');
  const [discipline, setDiscipline] = useState('All Disciplines');
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);
  const [webResult, setWebResult] = useState<ResearchSearchResponse | null>(null);
  const [savedUrls, setSavedUrls] = useState<Set<string>>(() => new Set());

  // AI Research Assistant (User-Supplied Research) state
  const [assistTitle, setAssistTitle] = useState('');
  const [assistSourceType, setAssistSourceType] = useState<ResearchEntry['sourceType']>('Peer-Reviewed Paper');
  const [assistText, setAssistText] = useState('');
  const [assistQuestion, setAssistQuestion] = useState('');
  const [assistTargetInvId, setAssistTargetInvId] = useState<string>(inventions[0]?.id || '');
  const [assistEntryId, setAssistEntryId] = useState<string | null>(null);
  const [assistLoading, setAssistLoading] = useState(false);
  const [assistError, setAssistError] = useState<string | null>(null);
  const [assistResult, setAssistResult] = useState<ResearchAiExplanation | null>(null);
  const [assistSavedMsg, setAssistSavedMsg] = useState<string | null>(null);

  const handleWebExplore = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? webQuery).trim();
    if (q.length < 3) {
      setWebError('Enter at least 3 characters to run a grounded research search.');
      return;
    }
    if (overrideQuery) setWebQuery(overrideQuery);
    setWebError(null);
    setWebLoading(true);
    try {
      const resp = await fetch('/api/research/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, discipline }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.result) {
        setWebError(data?.error || 'Unable to execute grounded research search.');
        return;
      }
      setWebResult(data.result);
    } catch {
      setWebError('Network error while contacting research search service.');
    } finally {
      setWebLoading(false);
    }
  };

  const handleSaveWebSource = (src: GroundedResearchWebSource) => {
    onAddResearch({
      title: src.title,
      sourceType: 'Engineering Standard',
      domain: discipline === 'All Disciplines' ? 'Applied Science' : discipline,
      referenceNote: `Verified Web Grounding Source · ${src.uri}`,
      sourceUrl: src.uri,
      keyTakeaway:
        webResult?.summary.slice(0, 260) ||
        `Grounded reference retrieved for query: "${webResult?.query || webQuery}"`,
      linkedInventionId: linkedInventionId || undefined,
    });
    setSavedUrls((prev) => new Set(prev).add(src.uri));
  };

  const handleExplainResearch = async (override?: {
    text?: string;
    title?: string;
    sourceType?: ResearchEntry['sourceType'];
    entryId?: string | null;
  }) => {
    const rawText = (override?.text ?? assistText).trim();
    const rawTitle = (override?.title ?? assistTitle).trim();
    const rawType = override?.sourceType ?? assistSourceType;

    if (rawText.length < 20) {
      setAssistError(
        'Please supply at least 20 characters of research text, an abstract, standard, or study notes to analyze.'
      );
      return;
    }

    if (override?.text !== undefined) setAssistText(override.text);
    if (override?.title !== undefined) setAssistTitle(override.title);
    if (override?.sourceType !== undefined) setAssistSourceType(override.sourceType);
    if (override?.entryId !== undefined) setAssistEntryId(override.entryId);

    setAssistError(null);
    setAssistSavedMsg(null);
    setAssistLoading(true);

    const targetInv = inventions.find((i) => i.id === assistTargetInvId);

    try {
      const resp = await fetch('/api/research/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          researchText: rawText,
          sourceTitle: rawTitle,
          sourceType: rawType,
          focusQuestion: assistQuestion.trim(),
          targetInvention: targetInv
            ? {
                code: targetInv.code,
                title: targetInv.title,
                domain: targetInv.domain,
                problemStatement: targetInv.problemStatement,
              }
            : null,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.explanation) {
        setAssistError(
          data?.error || 'Unable to explain the supplied research right now.'
        );
        return;
      }
      setAssistResult(data.explanation);
    } catch {
      setAssistError(
        'Network error reaching the AI Research Assistant. Please verify the server is running and retry.'
      );
    } finally {
      setAssistLoading(false);
    }
  };

  const handleSaveExplanationToProject = () => {
    if (!assistResult || !assistTargetInvId) return;
    onSaveResearchExplanationToProject(assistTargetInvId, assistResult);
    const inv = inventions.find((i) => i.id === assistTargetInvId);
    setAssistSavedMsg(
      `AI explanation saved to ${inv ? `${inv.code} (${inv.title})` : 'selected project'}.`
    );
  };

  const handleSaveExplanationToLibrary = () => {
    if (!assistResult) return;
    if (assistEntryId) {
      onAttachExplanationToEntry(assistEntryId, assistResult);
      setAssistSavedMsg('AI explanation attached to the selected Research Library entry.');
      return;
    }
    const targetInv = inventions.find((i) => i.id === assistTargetInvId);
    onAddResearch({
      title: assistResult.sourceTitle,
      sourceType: assistSourceType,
      domain: targetInv?.domain || 'Applied Engineering',
      referenceNote: 'User-supplied text · AI Research Assistant synthesis attached',
      keyTakeaway: assistResult.plainLanguageSummary.slice(0, 300),
      linkedInventionId: assistTargetInvId || undefined,
      aiExplanation: assistResult,
    });
    setAssistSavedMsg('Saved supplied research and AI explanation to your Research Library.');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !keyTakeaway.trim()) return;
    onAddResearch({
      title: title.trim(),
      sourceType,
      domain: domain.trim() || 'General Engineering',
      referenceNote: referenceNote.trim() || 'User-logged workspace note',
      keyTakeaway: keyTakeaway.trim(),
      linkedInventionId: linkedInventionId || undefined,
    });
    setTitle('');
    setReferenceNote('');
    setKeyTakeaway('');
    setLinkedInventionId('');
  };

  const filtered = research.filter((item) => {
    const matchesSource = sourceFilter === 'All' || item.sourceType === sourceFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.keyTakeaway.toLowerCase().includes(q) ||
      item.domain.toLowerCase().includes(q);
    return matchesSource && matchesSearch;
  });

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
            Research Explorer
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Explore real grounded scientific literature and organize verified workspace notes across
            Science, Technology, Engineering, Biology, Space, and Mathematics.
          </p>
        </div>
        <div className="font-mono tabular-nums text-xs text-slate-400">
          {research.length} references logged
        </div>
      </div>

      {/* 3D Knowledge Universe */}
      <KnowledgeUniverse3D
        research={research}
        inventions={inventions}
        onSelectDomainFilter={(domainName) => setSearchQuery(domainName)}
        onInspectInvention={onInspectInvention}
      />

      {/* Grounded Scientific Web Explorer */}
      <section className="p-6 rounded-2xl bg-[#0A1122] border border-slate-800/90 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              Grounded Scientific &amp; Technology Search
            </h2>
          </div>
          <span className="text-[11px] text-slate-400">
            Live Google Search grounding · Never fabricates DOIs, authors, or fake citations
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DISCIPLINES.map((disc) => (
            <button
              key={disc}
              type="button"
              onClick={() => setDiscipline(disc)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                discipline === disc
                  ? 'bg-[#0F1E3D] border-cyan-500/40 text-cyan-200'
                  : 'bg-[#050914] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {disc}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={webQuery}
            onChange={(e) => setWebQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleWebExplore();
              }
            }}
            placeholder="Search real scientific principles, standards, or technologies (e.g., 'solid state thermoelectric bismuth telluride fatigue')..."
            aria-label="Grounded scientific research query"
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="button"
            onClick={() => handleWebExplore()}
            disabled={webLoading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {webLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{webLoading ? 'Searching...' : 'Explore Grounded Sources'}</span>
          </button>
        </div>

        {webError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-950/40 border border-red-500/40 text-xs text-red-200 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{webError}</span>
            </div>
            <button
              type="button"
              onClick={() => handleWebExplore()}
              disabled={webLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-400/40 bg-red-900/40 hover:bg-red-800/50 text-red-100 text-[11px] font-medium cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {webResult && (
          <div className="p-5 rounded-xl bg-[#050914] border border-cyan-500/30 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-cyan-300">
                {webResult.groundingStatus === 'verified_web_sources'
                  ? `Verified Web Grounding (${webResult.verifiedWebSources.length} source links returned)`
                  : 'Limited Web Evidence Returned — Verify Externally'}
              </div>
              <span className="text-[11px] text-slate-400">
                Discipline: {webResult.discipline} · Model: {webResult.modelUsed}
              </span>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">{webResult.summary}</p>

            {webResult.keyConcepts.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
                  Core Scientific &amp; Engineering Concepts
                </div>
                <div className="flex flex-wrap gap-2">
                  {webResult.keyConcepts.map((kc, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-md bg-[#0A1122] border border-slate-800 text-xs text-slate-300"
                    >
                      {kc}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {webResult.verifiedWebSources.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-cyan-300">
                  Verified Grounded Web Sources
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {webResult.verifiedWebSources.map((src) => {
                    const isSaved = savedUrls.has(src.uri);
                    return (
                      <div
                        key={src.uri}
                        className="p-3 rounded-lg bg-[#0A1122] border border-slate-800 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <a
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 break-words"
                          >
                            <span className="truncate">{src.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {src.uri}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSaveWebSource(src)}
                          disabled={isSaved}
                          className="px-2.5 py-1 rounded-md border border-slate-700 bg-[#050914] hover:border-cyan-500/40 disabled:opacity-50 text-[11px] font-medium text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isSaved ? 'Saved' : 'Save Note'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {webResult.suggestedFollowUps.length > 0 && (
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-400">Explore next:</span>
                {webResult.suggestedFollowUps.map((follow, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleWebExplore(follow)}
                    className="px-2.5 py-1 rounded-md bg-[#0A1122] hover:bg-slate-800 border border-slate-800 text-xs text-cyan-300 cursor-pointer"
                  >
                    {follow}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* AI Research Assistant — Explain User-Supplied Research */}
      <section className="p-6 rounded-2xl bg-[#0A1122] border border-slate-800/90 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-violet-400" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              AI Research Assistant (Explain Supplied Research)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SAMPLE_RESEARCH_EXCERPTS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setAssistTitle(sample.title);
                  setAssistSourceType(sample.sourceType);
                  setAssistText(sample.text);
                  setAssistEntryId(null);
                  setAssistError(null);
                  setAssistSavedMsg(null);
                }}
                className="px-2.5 py-1 rounded-lg border border-slate-800 bg-[#050914] hover:border-cyan-500/40 text-[11px] text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Paste any paper abstract, patent claim, standard excerpt, or lab notes below. Gemini explains only the supplied material—never inventing external citations or experimental results.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label htmlFor="assist-res-title" className="block text-[11px] text-slate-400 mb-1">
              Source Title (Optional)
            </label>
            <input
              id="assist-res-title"
              type="text"
              value={assistTitle}
              onChange={(e) => setAssistTitle(e.target.value)}
              placeholder="e.g., ASTM Thermal Cycling Clause 4.2"
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label htmlFor="assist-res-type" className="block text-[11px] text-slate-400 mb-1">
              Material Type
            </label>
            <select
              id="assist-res-type"
              value={assistSourceType}
              onChange={(e) =>
                setAssistSourceType(e.target.value as ResearchEntry['sourceType'])
              }
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              {SOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="assist-res-project" className="block text-[11px] text-slate-400 mb-1">
              Target Project Context (Optional)
            </label>
            <select
              id="assist-res-project"
              value={assistTargetInvId}
              onChange={(e) => setAssistTargetInvId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="">General Engineering Context</option>
              {inventions.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.code} — {inv.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="assist-res-text" className="block text-[11px] text-slate-400 mb-1">
            Supplied Research Excerpt or Notes
          </label>
          <textarea
            id="assist-res-text"
            rows={4}
            value={assistText}
            onChange={(e) => {
              setAssistText(e.target.value);
              if (assistError) setAssistError(null);
            }}
            placeholder="Paste an abstract, technical paper excerpt, patent specification, or engineering standard text here..."
            className="w-full px-4 py-3 rounded-xl bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 resize-y"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            aria-label="Focus question about supplied research"
            value={assistQuestion}
            onChange={(e) => setAssistQuestion(e.target.value)}
            placeholder="Optional focus question (e.g., 'What failure modes matter for low-cost hardware?')"
            className="flex-1 px-3.5 py-2 rounded-xl bg-[#050914] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAssistText('');
                setAssistTitle('');
                setAssistQuestion('');
                setAssistEntryId(null);
                setAssistResult(null);
                setAssistError(null);
                setAssistSavedMsg(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 text-xs text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>

            <button
              type="button"
              onClick={() => handleExplainResearch()}
              disabled={assistLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              {assistLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Explaining Research...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Explain Supplied Research</span>
                </>
              )}
            </button>
          </div>
        </div>

        {assistError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/40 text-xs text-red-200 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{assistError}</span>
            </div>
            <button
              type="button"
              onClick={() => handleExplainResearch()}
              disabled={assistLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-400/40 bg-red-900/40 hover:bg-red-800/50 text-red-100 text-[11px] font-medium cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {assistLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 rounded-xl bg-[#050914] border border-slate-800/80 p-4 space-y-2 animate-pulse"
              >
                <div className="h-3 w-1/3 rounded bg-slate-800" />
                <div className="h-2.5 w-full rounded bg-slate-800/70" />
                <div className="h-2.5 w-4/5 rounded bg-slate-800/60" />
              </div>
            ))}
          </div>
        )}

        {assistResult && !assistLoading && (
          <div className="p-5 rounded-xl bg-[#050914] border border-violet-500/35 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono text-violet-300">
                  Source-Bounded AI Synthesis · Model: {assistResult.modelUsed}
                </div>
                <h3 className="font-display text-base font-semibold text-slate-100 mt-0.5">
                  {assistResult.sourceTitle}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveExplanationToLibrary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#0A1122] hover:border-cyan-500/40 text-xs font-medium text-slate-200 cursor-pointer"
                >
                  <BookmarkCheck className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{assistEntryId ? 'Attach to Entry' : 'Save to Research Library'}</span>
                </button>

                {assistTargetInvId && (
                  <button
                    type="button"
                    onClick={handleSaveExplanationToProject}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>Save to Project</span>
                  </button>
                )}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#0A1122] border border-amber-500/30 flex items-start gap-2 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{assistResult.evidenceGroundingNote}</span>
            </div>

            {assistSavedMsg && (
              <div
                role="status"
                className="p-3 rounded-lg bg-[#091A2B] border border-cyan-500/40 flex items-center gap-2 text-xs text-cyan-200"
              >
                <Check className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{assistSavedMsg}</span>
              </div>
            )}

            <div className="p-4 rounded-lg bg-[#0A1122] border border-slate-800/80 space-y-1.5">
              <div className="text-xs font-semibold text-cyan-300">Plain-Language Explanation</div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {assistResult.plainLanguageSummary}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-lg bg-[#0A1122] border border-slate-800/80 space-y-2">
                <div className="font-semibold text-slate-100">
                  Key Principles &amp; Findings (From Supplied Text)
                </div>
                <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                  {assistResult.keyFindingsAndPrinciples.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-lg bg-[#0A1122] border border-slate-800/80 space-y-2">
                <div className="font-semibold text-cyan-300">
                  Engineering Implications (Unverified AI Guidance)
                </div>
                <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                  {assistResult.engineeringImplications.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-lg bg-[#0A1122] border border-slate-800/80 space-y-2">
                <div className="font-semibold text-amber-300">
                  Limitations, Omissions &amp; Boundary Gaps
                </div>
                <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                  {assistResult.limitationsAndGaps.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-lg bg-[#0A1122] border border-slate-800/80 space-y-2">
                <div className="font-semibold text-violet-300">
                  Suggested Verification Questions
                </div>
                <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                  {assistResult.suggestedNextQuestions.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Log Research Reference Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 p-6 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-100">
            Log Reference Note
          </h2>

          <div>
            <label htmlFor="res-title" className="block text-xs font-medium text-slate-300 mb-1.5">
              Document or Study Title
            </label>
            <input
              id="res-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., ASME Boiler Code Section VIII Note"
              className="w-full px-3.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="res-type" className="block text-xs font-medium text-slate-300 mb-1.5">
                Source Type
              </label>
              <select
                id="res-type"
                value={sourceType}
                onChange={(e) =>
                  setSourceType(e.target.value as ResearchEntry['sourceType'])
                }
                className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {SOURCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="res-domain" className="block text-xs font-medium text-slate-300 mb-1.5">
                Domain
              </label>
              <input
                id="res-domain"
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="res-citation" className="block text-xs font-medium text-slate-300 mb-1.5">
              Citation / Reference ID
            </label>
            <input
              id="res-citation"
              type="text"
              value={referenceNote}
              onChange={(e) => setReferenceNote(e.target.value)}
              placeholder="DOI, patent number, or internal memo ID"
              className="w-full px-3.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label htmlFor="res-link" className="block text-xs font-medium text-slate-300 mb-1.5">
              Link to Invention (Optional)
            </label>
            <select
              id="res-link"
              value={linkedInventionId}
              onChange={(e) => setLinkedInventionId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="">None</option>
              {inventions.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.code} — {inv.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="res-takeaway" className="block text-xs font-medium text-slate-300 mb-1.5">
              Verified Technical Takeaway
            </label>
            <textarea
              id="res-takeaway"
              rows={3}
              value={keyTakeaway}
              onChange={(e) => setKeyTakeaway(e.target.value)}
              placeholder="Summarize only observed facts or standard requirements from this source."
              className="w-full px-3.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Reference Note</span>
          </button>
        </form>

        {/* Reference Library */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search citations, domains, or takeaways..."
                className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#0A1122] border border-slate-800 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <select
              aria-label="Filter by source type"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-3.5 py-2 rounded-lg bg-[#0A1122] border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="All">All Sources</option>
              {SOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No matching research entries"
              description="Adjust your search filter or log a new reference note."
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((entry) => {
                const linkedInv = inventions.find(
                  (i) => i.id === entry.linkedInventionId
                );
                return (
                  <article
                    key={entry.id}
                    className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-semibold text-slate-100">
                          {entry.title}
                        </h3>
                        <MetadataLine
                          items={[
                            entry.sourceType,
                            entry.domain,
                            formatShortDate(entry.dateAdded),
                            entry.isSampleRecord
                              ? 'Workspace Sample Data'
                              : entry.sourceUrl
                              ? 'Verified Grounded Source'
                              : 'User Entry',
                          ]}
                          className="mt-1"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteResearch(entry.id)}
                        aria-label={`Remove ${entry.title}`}
                        className="p-1.5 rounded-md text-slate-500 hover:text-red-400 hover:bg-slate-800/50 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed">
                      {entry.keyTakeaway}
                    </p>

                    {entry.aiExplanation && (
                      <div className="p-3 rounded-lg bg-[#050914] border border-violet-500/30 text-xs text-slate-300 space-y-1">
                        <div className="text-[11px] font-medium text-violet-300">
                          AI Explanation Summary (Unverified Synthesis)
                        </div>
                        <p>{entry.aiExplanation.plainLanguageSummary}</p>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
                      {entry.sourceUrl && /^https?:\/\//i.test(entry.sourceUrl) ? (
                        <a
                          href={entry.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 truncate max-w-md"
                        >
                          <span className="truncate">{entry.sourceUrl}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="truncate">{entry.referenceNote}</span>
                      )}
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleExplainResearch({
                              title: entry.title,
                              sourceType: entry.sourceType,
                              text: `${entry.title}\nSource Note: ${entry.referenceNote}\nKey Material: ${entry.keyTakeaway}`,
                              entryId: entry.id,
                            })
                          }
                          className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200 font-medium cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Explain with AI</span>
                        </button>
                        {linkedInv && (
                          <button
                            type="button"
                            onClick={() => onInspectInvention(linkedInv.id)}
                            className="font-mono text-cyan-400 hover:text-cyan-300 shrink-0 cursor-pointer"
                          >
                            Linked: {linkedInv.code}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
