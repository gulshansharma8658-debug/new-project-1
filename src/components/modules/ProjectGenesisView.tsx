import { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Atom,
  Check,
  Cpu,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { GENESIS_PROBLEM_PRESETS } from '../../data/sampleData';
import { GenesisConcept } from '../../types/invention';
import { GenesisConcept3D } from '../three/GenesisConcept3D';

interface ProjectGenesisViewProps {
  onSaveGenesisAsProject: (concept: GenesisConcept) => void;
}

export function ProjectGenesisView({ onSaveGenesisAsProject }: ProjectGenesisViewProps) {
  const [problemInput, setProblemInput] = useState('');
  const [domainHint, setDomainHint] = useState('');
  const [concept, setConcept] = useState<GenesisConcept | null>(null);
  const [refinementText, setRefinementText] = useState('');
  const [loading, setLoading] = useState(false);
  const [refining, setRefining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedAction, setLastFailedAction] = useState<'generate' | 'refine'>('generate');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleGenerate = async (customProblem?: string, customDomain?: string) => {
    const text = (customProblem ?? problemInput).trim();
    if (text.length < 12) {
      setError('Describe a human or engineering challenge with at least 12 characters.');
      return;
    }

    setLastFailedAction('generate');
    setError(null);
    setSavedNotice(false);
    setLoading(true);

    try {
      const resp = await fetch('/api/genesis/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemInput: text,
          domainHint: (customDomain ?? domainHint).trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.concept) {
        setError(data?.error || 'Unable to generate Project Genesis concept.');
        return;
      }
      setConcept(data.concept);
    } catch {
      setError('Network error while connecting to Project Genesis engine.');
    } finally {
      setLoading(false);
    }
  };

  const handleRefine = async () => {
    if (!concept || !refinementText.trim()) return;
    setLastFailedAction('refine');
    setError(null);
    setSavedNotice(false);
    setRefining(true);

    try {
      const resp = await fetch('/api/genesis/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemInput: concept.problemInput,
          domainHint: concept.domain,
          refinementInstruction: refinementText.trim(),
          previousConcept: concept,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.concept) {
        setError(data?.error || 'Unable to refine this concept right now.');
        return;
      }
      setConcept(data.concept);
      setRefinementText('');
    } catch {
      setError('Network error while refining concept.');
    } finally {
      setRefining(false);
    }
  };

  const handleSaveProject = () => {
    if (!concept) return;
    onSaveGenesisAsProject(concept);
    setSavedNotice(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-violet-300 tracking-wide">
            SIGNATURE MODULE · 12-SECTION CONCEPT SYNTHESIS
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-50 mt-0.5">
            Project Genesis
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Enter a major human or industrial challenge to generate a structured conceptual invention
            architecture, subsystem breakdown, and interactive 3D model.
          </p>
        </div>
      </div>

      {/* Input Laboratory Panel */}
      <section className="p-6 rounded-2xl bg-[#0A1122] border border-slate-800/90 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Define Challenge or Select Grand-Challenge Preset
          </h2>
          <span className="text-[11px] text-amber-300">
            AI-generated concepts are unverified hypotheses and not guaranteed new or proven
          </span>
        </div>

        {/* Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {GENESIS_PROBLEM_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setProblemInput(preset.problem);
                setDomainHint(preset.domain);
                setError(null);
              }}
              className="p-3 rounded-xl bg-[#050914] border border-slate-800/80 hover:border-cyan-500/40 text-left transition-colors cursor-pointer"
            >
              <div className="text-[11px] font-medium text-cyan-400">{preset.domain}</div>
              <div className="text-xs font-semibold text-slate-100 mt-0.5 leading-snug">
                {preset.label}
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-9">
            <label htmlFor="genesis-problem" className="block text-xs font-medium text-slate-300 mb-1.5">
              Human or Engineering Problem Statement
            </label>
            <textarea
              id="genesis-problem"
              rows={3}
              value={problemInput}
              onChange={(e) => setProblemInput(e.target.value)}
              placeholder="Describe the bottleneck, operating environment, target communities, and constraints..."
              className="w-full px-4 py-3 rounded-xl bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div className="lg:col-span-3 flex flex-col justify-between gap-3">
            <div>
              <label htmlFor="genesis-domain" className="block text-xs font-medium text-slate-300 mb-1.5">
                Domain Hint (Optional)
              </label>
              <input
                id="genesis-domain"
                type="text"
                value={domainHint}
                onChange={(e) => setDomainHint(e.target.value)}
                placeholder="e.g., Clean Water"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <button
              type="button"
              onClick={() => handleGenerate()}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{loading ? 'Synthesizing Concept...' : 'Generate Invention'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/40 text-xs text-red-200 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
            {problemInput.trim().length >= 12 && (
              <button
                type="button"
                onClick={() =>
                  lastFailedAction === 'refine' && concept && refinementText.trim()
                    ? handleRefine()
                    : handleGenerate()
                }
                disabled={loading || refining}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-400/40 bg-red-900/40 hover:bg-red-800/50 text-red-100 text-[11px] font-medium cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Generated 12-Section Output */}
      {concept && (
        <div className="space-y-6">
          {/* Top Summary + Integrity Banner + Save Button */}
          <div className="p-6 rounded-2xl bg-[#0A1122] border border-cyan-500/30 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="font-mono text-xs text-violet-300">
                  {concept.domain} · {concept.architectureKind} · Model: {concept.modelUsed}
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-50 mt-1">
                  {concept.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleSaveProject}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer shrink-0"
              >
                {savedNotice ? (
                  <Check className="w-4 h-4 text-cyan-200" aria-hidden="true" />
                ) : (
                  <Plus className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {savedNotice ? 'Saved to Workspace Projects' : 'Save as New Invention Project'}
                </span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#050914] border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{concept.noveltyDisclaimer}</span>
            </div>

            {/* Refine Input */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <input
                type="text"
                value={refinementText}
                onChange={(e) => setRefinementText(e.target.value)}
                placeholder="Refine this concept (e.g., 'Make it passive without electronics' or 'Lower target cost under $40')..."
                aria-label="Refine generated invention concept"
                className="flex-1 px-3.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                onClick={handleRefine}
                disabled={refining || !refinementText.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 disabled:opacity-50 text-xs font-medium text-cyan-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {refining ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>{refining ? 'Refining...' : 'Refine Concept'}</span>
              </button>
            </div>
          </div>

          {/* 3D Conceptual Visualization + Core Mechanism */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6">
              <GenesisConcept3D concept={concept} />
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 gap-4">
              <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2">
                <div className="text-xs font-semibold text-cyan-300">1. Problem Addressed</div>
                <p className="text-sm text-slate-300 leading-relaxed">{concept.problemAddressed}</p>
              </div>
              <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
                  <Atom className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>2. Scientific Principle</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{concept.scientificPrinciple}</p>
              </div>
              <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>3. Core Working Mechanism</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{concept.coreMechanism}</p>
              </div>
            </div>
          </div>

          {/* Structured 12-Section Grid (Sections 4–12) */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2">
              <h3 className="text-xs font-semibold text-cyan-300">4. Target Users &amp; Beneficiaries</h3>
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-4">
                {concept.targetUsers.map((u, idx) => (
                  <li key={idx}>{u}</li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2">
              <h3 className="text-xs font-semibold text-cyan-300">5. System Architecture Overview</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{concept.systemArchitecture}</p>
            </div>

            <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2">
              <h3 className="text-xs font-semibold text-cyan-300">6. Materials &amp; Tech Stack</h3>
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-4">
                {concept.materialsAndStack.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2 md:col-span-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>7. Key Subsystems &amp; Ballpark Sample Estimates</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {concept.keySubsystems.map((sub, idx) => (
                  <div key={idx} className="p-3.5 rounded-lg bg-[#050914] border border-slate-800/80 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-100">{sub.name}</span>
                      <span className="font-mono tabular-nums text-xs text-cyan-400">
                        ~${sub.estimatedCostUsd}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">{sub.materialOrStack}</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{sub.role}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2">
              <h3 className="text-xs font-semibold text-cyan-300">8. Conceptual Workflow</h3>
              <ol className="space-y-1.5 text-sm text-slate-300 list-decimal pl-4">
                {concept.conceptualWorkflow.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ol>
            </div>

            <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2">
              <h3 className="text-xs font-semibold text-cyan-300">9. Potential Applications</h3>
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-4">
                {concept.potentialApplications.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2">
              <h3 className="text-xs font-semibold text-amber-300">10. Technical Challenges</h3>
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-4">
                {concept.technicalChallenges.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-2">
              <h3 className="text-xs font-semibold text-violet-300">11. Safety, Ethics &amp; Constraints</h3>
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-4">
                {concept.ethicalAndSafetyNotes.map((n, idx) => (
                  <li key={idx}>{n}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* 12. First Concrete Prototype Step */}
          <div className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 flex items-start gap-3">
            <Wrench className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-xs font-semibold text-cyan-300">
                12. Recommended First Benchtop Validation Step (Unverified)
              </h3>
              <p className="text-sm text-slate-200 mt-1 leading-relaxed">
                {concept.firstPrototypeStep}
              </p>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
