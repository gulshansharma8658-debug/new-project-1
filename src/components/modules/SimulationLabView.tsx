import { FormEvent, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  FileText,
  Info,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  Invention,
  SimulationAiAnalysis,
  SimulationParameter,
  SimulationScenario,
} from '../../types/invention';
import { formatShortDate } from '../../utils/inventionHelpers';
import { SimulationScene3D } from '../three/SimulationScene3D';
import { EmptyState } from '../ui/EmptyState';
import { StatusIndicator } from '../ui/StatusIndicator';

interface SimulationLabViewProps {
  inventions: Invention[];
  selectedInventionId: string;
  onSelectInvention: (id: string) => void;
  onAddSimParam: (inventionId: string, param: Omit<SimulationParameter, 'id'>) => void;
  onUpdateSimStatus: (
    inventionId: string,
    paramId: string,
    status: SimulationParameter['status']
  ) => void;
  onDeleteSimParam: (inventionId: string, paramId: string) => void;
  onUpdateSimScenarios: (inventionId: string, scenarios: SimulationScenario[]) => void;
  onSaveSimAi: (inventionId: string, analysis: SimulationAiAnalysis) => void;
  onUpdateSimAssumptions: (inventionId: string, assumptions: string[]) => void;
  onMarkSimReportSaved: (inventionId: string) => void;
}

function parseRangeBounds(targetRange: string): { min: number; max: number; step: number } {
  const nums = targetRange.match(/-?\d+(\.\d+)?/g);
  if (nums && nums.length >= 2) {
    const a = Number.parseFloat(nums[0]);
    const b = Number.parseFloat(nums[1]);
    const min = Math.min(a, b);
    const max = Math.max(a, b);
    if (Number.isFinite(min) && Number.isFinite(max) && max > min) {
      const span = max - min;
      const step = span <= 15 ? 0.5 : span <= 100 ? 1 : Math.round(span / 50);
      return { min, max, step: Math.max(0.1, step) };
    }
  }
  return { min: 0, max: 100, step: 1 };
}

function computeConceptualProjection(
  inputLevel: number,
  loadFactor: number,
  ambientStress: number,
  dampingEfficiency: number
) {
  // Conceptual parametric indices (0-100) for comparative exploration only, never empirical measurements
  const rawOutput =
    inputLevel * 72 + dampingEfficiency * 24 - loadFactor * 14 - ambientStress * 10;
  const rawStability =
    88 + dampingEfficiency * 22 - loadFactor * 36 - ambientStress * 34;
  const rawStress =
    loadFactor * 48 + ambientStress * 46 + inputLevel * 18 - dampingEfficiency * 28;

  return {
    projectedOutputIndex: Math.max(5, Math.min(99, Math.round(rawOutput))),
    projectedStabilityIndex: Math.max(5, Math.min(99, Math.round(rawStability))),
    projectedStressLoad: Math.max(4, Math.min(98, Math.round(rawStress))),
  };
}

export function SimulationLabView({
  inventions,
  selectedInventionId,
  onSelectInvention,
  onAddSimParam,
  onUpdateSimStatus,
  onDeleteSimParam,
  onUpdateSimScenarios,
  onSaveSimAi,
  onUpdateSimAssumptions,
  onMarkSimReportSaved,
}: SimulationLabViewProps) {
  const active =
    inventions.find((i) => i.id === selectedInventionId) || inventions[0];

  // Live Simulation Runner & Adjustable Controls
  const [isRunning, setIsRunning] = useState(true);
  const [runNonce, setRunNonce] = useState(0);
  const [elapsedSimSec, setElapsedSimSec] = useState(0);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);

  const [inputLevel, setInputLevel] = useState(0.65);
  const [loadFactor, setLoadFactor] = useState(0.45);
  const [ambientStress, setAmbientStress] = useState(0.35);
  const [dampingEfficiency, setDampingEfficiency] = useState(0.72);
  const [paramValues, setParamValues] = useState<Record<string, number>>({});

  // Scenario Builder State
  const [scenarioName, setScenarioName] = useState('');
  const [scenarioNotes, setScenarioNotes] = useState('');

  // AI Simulation Assistant State
  const [isAssisting, setIsAssisting] = useState(false);
  const [assistError, setAssistError] = useState<string | null>(null);

  // Assumptions + Report Export State
  const [newAssumption, setNewAssumption] = useState('');
  const [copiedReport, setCopiedReport] = useState(false);
  const [savedReportNotice, setSavedReportNotice] = useState(false);

  // Preserved Boundary Conditions Form State
  const [name, setName] = useState('');
  const [targetRange, setTargetRange] = useState('');
  const [unit, setUnit] = useState('');
  const [status, setStatus] = useState<SimulationParameter['status']>('Configured');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!active) return;
    const defaults: Record<string, number> = {};
    active.simulationParams.forEach((p) => {
      const bounds = parseRangeBounds(p.targetRange);
      defaults[p.id] =
        typeof p.currentValue === 'number'
          ? p.currentValue
          : Math.round(((bounds.min + bounds.max) / 2) * 10) / 10;
    });
    setParamValues(defaults);
    setElapsedSimSec(0);
    setRunNonce((n) => n + 1);
    setAssistError(null);
    setSavedReportNotice(false);
  }, [active?.id]);

  // Lightweight timer for cycle counter when simulation is running
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setElapsedSimSec((prev) => Math.round((prev + 0.2 * speed) * 10) / 10);
    }, 200);
    return () => window.clearInterval(timer);
  }, [isRunning, speed]);

  const scenarios = active?.simulationScenarios || [];
  const assumptions = active?.simulationAssumptions || [];
  const aiAnalysis = active?.savedSimulationAi || null;

  const liveProjection = useMemo(
    () =>
      computeConceptualProjection(
        inputLevel,
        loadFactor,
        ambientStress,
        dampingEfficiency
      ),
    [inputLevel, loadFactor, ambientStress, dampingEfficiency]
  );

  const reportMarkdown = useMemo(() => {
    if (!active) return '';
    const lines = [
      `# Simulation Lab Report — ${active.code}: ${active.title}`,
      `Domain: ${active.domain} | Stage: ${active.stage} | Lead: ${active.leadEngineer}`,
      `Notice: All curves, projected indices, and AI observations are hypothetical conceptual estimates only — NOT experimentally verified test results.`,
      ``,
      `## Active Parameter Settings`,
      `- Input Excitation: ${Math.round(inputLevel * 100)}%`,
      `- System Load Factor: ${Math.round(loadFactor * 100)}%`,
      `- Environmental / Thermal Stress: ${Math.round(ambientStress * 100)}%`,
      `- Damping / Control Efficiency: ${Math.round(dampingEfficiency * 100)}%`,
      ...active.simulationParams.map(
        (p) =>
          `- ${p.name}: ${paramValues[p.id] ?? p.targetRange} ${p.unit} (Range: ${p.targetRange}, Readiness: ${p.status})`
      ),
      ``,
      `## Compared Hypothetical Scenarios (${scenarios.length})`,
      ...(scenarios.length > 0
        ? scenarios.map(
            (s) =>
              `- **${s.name}**: Input ${Math.round(s.inputLevel * 100)}% / Load ${Math.round(s.loadFactor * 100)}% / Stress ${Math.round(s.ambientStress * 100)}% / Damping ${Math.round(s.dampingEfficiency * 100)}% -> Est. Output ${s.projectedOutputIndex}, Est. Stability ${s.projectedStabilityIndex}, Est. Stress Load ${s.projectedStressLoad} (${s.notes})`
          )
        : ['- No scenarios saved yet.']),
      ``,
      `## Simulation Assumptions (${assumptions.length})`,
      ...(assumptions.length > 0
        ? assumptions.map((a) => `- ${a}`)
        : ['- No explicit simulation assumptions logged.']),
      ...(aiAnalysis
        ? [
            ``,
            `## AI Simulation Assistant Estimates (${aiAnalysis.modelUsed})`,
            `- Outcome Explanation: ${aiAnalysis.outcomeExplanation}`,
            `- Limitations: ${aiAnalysis.limitationsNote}`,
            `### Potential Weaknesses`,
            ...aiAnalysis.designWeaknesses.map((w) => `- ${w}`),
            `### Suggested Improvements`,
            ...aiAnalysis.suggestedImprovements.map((imp) => `- ${imp}`),
          ]
        : []),
    ];
    return lines.join('\n');
  }, [
    active,
    inputLevel,
    loadFactor,
    ambientStress,
    dampingEfficiency,
    paramValues,
    scenarios,
    assumptions,
    aiAnalysis,
  ]);

  if (!active) {
    return (
      <EmptyState
        icon={Sliders}
        title="No inventions available"
        description="Create an invention to run interactive conceptual simulations and scenario tests."
      />
    );
  }

  const handleResetSim = () => {
    setIsRunning(false);
    setElapsedSimSec(0);
    setInputLevel(0.65);
    setLoadFactor(0.45);
    setAmbientStress(0.35);
    setDampingEfficiency(0.72);
    setRunNonce((n) => n + 1);
  };

  const handleRunAgain = () => {
    setElapsedSimSec(0);
    setRunNonce((n) => n + 1);
    setIsRunning(true);
  };

  const handleSaveScenario = (e: FormEvent) => {
    e.preventDefault();
    const label =
      scenarioName.trim() || `Scenario ${scenarios.length + 1}`;
    const newScenario: SimulationScenario = {
      id: `scen-${Date.now()}`,
      name: label,
      inputLevel,
      loadFactor,
      ambientStress,
      dampingEfficiency,
      ...liveProjection,
      notes:
        scenarioNotes.trim() ||
        'Saved from Simulation Lab parametric controls (hypothetical estimate).',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateSimScenarios(active.id, [...scenarios, newScenario]);
    setScenarioName('');
    setScenarioNotes('');
  };

  const handleSeedComparisonScenarios = () => {
    const today = new Date().toISOString().slice(0, 10);
    const presets = [
      {
        name: 'Low-Load Baseline',
        inputLevel: 0.45,
        loadFactor: 0.25,
        ambientStress: 0.2,
        dampingEfficiency: 0.78,
        notes: 'Conservative steady-state baseline sample.',
      },
      {
        name: 'Nominal Operating Target',
        inputLevel: 0.72,
        loadFactor: 0.5,
        ambientStress: 0.4,
        dampingEfficiency: 0.75,
        notes: 'Nominal design operating envelope.',
      },
      {
        name: 'Peak Stress Envelope',
        inputLevel: 0.92,
        loadFactor: 0.85,
        ambientStress: 0.82,
        dampingEfficiency: 0.48,
        notes: 'High stress / reduced damping boundary test.',
      },
    ].map((p, idx) => ({
      id: `scen-${Date.now()}-${idx}`,
      ...p,
      ...computeConceptualProjection(
        p.inputLevel,
        p.loadFactor,
        p.ambientStress,
        p.dampingEfficiency
      ),
      createdAt: today,
    }));

    onUpdateSimScenarios(active.id, [...scenarios, ...presets]);
  };

  const handleLoadScenario = (s: SimulationScenario) => {
    setInputLevel(s.inputLevel);
    setLoadFactor(s.loadFactor);
    setAmbientStress(s.ambientStress);
    setDampingEfficiency(s.dampingEfficiency);
    setRunNonce((n) => n + 1);
    setIsRunning(true);
  };

  const handleDeleteScenario = (scenarioId: string) => {
    onUpdateSimScenarios(
      active.id,
      scenarios.filter((s) => s.id !== scenarioId)
    );
  };

  const handleRunAiAssistant = async () => {
    setAssistError(null);
    setIsAssisting(true);
    try {
      const response = await fetch('/api/simulation/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: active.title,
          domain: active.domain,
          problemStatement: active.problemStatement,
          coreMechanism: active.coreMechanism,
          components: active.subsystems.map((s) => ({
            name: s.name,
            role: s.role,
            material: s.materialOrStack,
            requirements: s.technicalRequirements || s.notes,
          })),
          activeParameters: {
            inputExcitationPercent: Math.round(inputLevel * 100),
            loadFactorPercent: Math.round(loadFactor * 100),
            ambientStressPercent: Math.round(ambientStress * 100),
            dampingEfficiencyPercent: Math.round(dampingEfficiency * 100),
            customParameters: active.simulationParams.map((p) => ({
              name: p.name,
              value: paramValues[p.id],
              unit: p.unit,
              range: p.targetRange,
            })),
          },
          scenarios,
        }),
      });

      const data = (await response.json()) as {
        analysis?: SimulationAiAnalysis;
        error?: string;
      };

      if (!response.ok || !data.analysis) {
        setAssistError(
          data.error || 'Unable to generate simulation insights right now.'
        );
        return;
      }

      onSaveSimAi(active.id, data.analysis);
    } catch {
      setAssistError(
        'Network error reaching the Simulation Assistant service. Please verify the server is running.'
      );
    } finally {
      setIsAssisting(false);
    }
  };

  const handleAddAssumption = (e: FormEvent) => {
    e.preventDefault();
    if (!newAssumption.trim()) return;
    onUpdateSimAssumptions(active.id, [...assumptions, newAssumption.trim()]);
    setNewAssumption('');
  };

  const handleRemoveAssumption = (idx: number) => {
    onUpdateSimAssumptions(
      active.id,
      assumptions.filter((_, i) => i !== idx)
    );
  };

  const handleSaveReport = () => {
    onMarkSimReportSaved(active.id);
    setSavedReportNotice(true);
    setTimeout(() => setSavedReportNotice(false), 2200);
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportMarkdown);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 1800);
    } catch {
      // Clipboard blocked; file download remains available
    }
  };

  const handleDownloadReport = (format: 'md' | 'json') => {
    const content =
      format === 'md'
        ? reportMarkdown
        : JSON.stringify(
            {
              generatedAt: new Date().toISOString(),
              notice:
                'Hypothetical simulation settings, conceptual estimates, and unverified AI analysis only — not experimental test results.',
              inventionCode: active.code,
              inventionTitle: active.title,
              activeControls: {
                inputLevel,
                loadFactor,
                ambientStress,
                dampingEfficiency,
                customParameterValues: paramValues,
                conceptualProjection: liveProjection,
              },
              scenarios,
              assumptions,
              boundaryParameters: active.simulationParams,
              aiSimulationAnalysis: aiAnalysis,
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
    link.download = `${active.code.toLowerCase()}-simulation-report.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleParamSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !targetRange.trim()) return;
    onAddSimParam(active.id, {
      name: name.trim(),
      targetRange: targetRange.trim(),
      unit: unit.trim() || 'units',
      status,
      notes: notes.trim() || 'Parameter queued for external solver verification.',
    });
    setName('');
    setTargetRange('');
    setUnit('');
    setNotes('');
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
            Simulation Lab
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Interactive 3D conceptual flow laboratory, adjustable test parameters, hypothetical scenario comparison, and AI weakness analysis.
          </p>
        </div>

        <div className="w-full sm:w-80">
          <label htmlFor="sim-inv-select" className="sr-only">
            Select invention for simulation lab
          </label>
          <select
            id="sim-inv-select"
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

      {/* Transparency Banner */}
      <div className="p-4 rounded-xl bg-[#0A1429] border border-amber-500/35 flex items-start gap-3 text-xs text-slate-200">
        <Info className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-amber-300">Conceptual Modeling Notice:</strong> Interactive 3D flows, scenario indices, and AI suggestions are hypothetical estimates for design exploration only and are <strong>not</strong> experimentally verified physical test results.
        </p>
      </div>

      {/* Section 1: Simulation Workspace (Design, Components & Working Principle) */}
      <section className="p-5 sm:p-6 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-cyan-400">
              <span>{active.code}</span>
              <span className="text-slate-600">·</span>
              <span className="font-sans text-slate-300">{active.domain}</span>
              <span className="text-slate-600">·</span>
              <span className="font-sans text-slate-400">
                {active.subsystems.length} registered components
              </span>
            </div>
            <h2 className="font-display text-xl font-semibold text-slate-50 mt-1">
              {active.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-cyan-300 tabular-nums">
            <Activity className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            <span>
              {isRunning ? 'Running' : 'Paused'} · Cycle {elapsedSimSec.toFixed(1)} s ({speed}x)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs pt-2 border-t border-slate-800/80">
          <div className="p-3.5 rounded-lg bg-[#070D1C] border border-slate-800/70">
            <div className="font-semibold text-slate-400 mb-1">Active Design Overview</div>
            <p className="text-slate-200 leading-relaxed">
              {active.designDescription || active.summary}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#070D1C] border border-slate-800/70">
            <div className="font-semibold text-cyan-400 mb-1">Working Principle</div>
            <p className="text-slate-200 leading-relaxed">{active.coreMechanism}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#070D1C] border border-slate-800/70">
            <div className="font-semibold text-slate-400 mb-1">
              Simulated Component Chain
            </div>
            {active.subsystems.length === 0 ? (
              <p className="text-slate-500">
                No subsystems registered yet — core principle modeled directly.
              </p>
            ) : (
              <ul className="space-y-1 text-slate-300">
                {active.subsystems.map((s, idx) => (
                  <li key={s.id} className="truncate">
                    {idx + 1}. <span className="text-slate-100 font-medium">{s.name}</span> —{' '}
                    {s.materialOrStack}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Section 2 & 3: Interactive 3D Simulation View + Simulation Controls */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-3">
          <SimulationScene3D
            invention={active}
            isRunning={isRunning}
            runNonce={runNonce}
            inputLevel={inputLevel}
            loadFactor={loadFactor}
            ambientStress={ambientStress}
            dampingEfficiency={dampingEfficiency}
            speed={speed}
            onToggleRun={() => setIsRunning((r) => !r)}
            onResetSim={handleResetSim}
            onRunAgain={handleRunAgain}
            onSpeedChange={setSpeed}
          />
        </div>

        {/* Adjustable Simulation Controls Panel */}
        <div className="xl:col-span-4 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-100">
              Simulation Controls
            </h2>
            <span className="text-[11px] text-amber-300">Conceptual Model</span>
          </div>

          {/* Primary Transport Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsRunning(true)}
              disabled={isRunning}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-blue-900/50 disabled:text-blue-200/60 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Start</span>
            </button>
            <button
              type="button"
              onClick={() => setIsRunning(false)}
              disabled={!isRunning}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#070D1C] hover:bg-slate-800 disabled:opacity-50 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pause</span>
            </button>
            <button
              type="button"
              onClick={handleResetSim}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#070D1C] hover:bg-slate-800 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleRunAgain}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 text-cyan-200 hover:text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Run Again</span>
            </button>
          </div>

          {/* Adjustable Core Parameter Sliders */}
          <div className="space-y-3 pt-2 border-t border-slate-800/80 text-xs">
            {[
              {
                id: 'ctrl-input',
                label: 'Input Excitation Level',
                value: inputLevel,
                set: setInputLevel,
              },
              {
                id: 'ctrl-load',
                label: 'System Load Factor',
                value: loadFactor,
                set: setLoadFactor,
              },
              {
                id: 'ctrl-stress',
                label: 'Environmental / Thermal Stress',
                value: ambientStress,
                set: setAmbientStress,
              },
              {
                id: 'ctrl-damping',
                label: 'Damping / Control Efficiency',
                value: dampingEfficiency,
                set: setDampingEfficiency,
              },
            ].map((ctrl) => (
              <div key={ctrl.id} className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor={ctrl.id} className="text-slate-300 font-medium">
                    {ctrl.label}
                  </label>
                  <span className="font-mono text-cyan-300 tabular-nums">
                    {Math.round(ctrl.value * 100)}%
                  </span>
                </div>
                <input
                  id={ctrl.id}
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.01}
                  value={ctrl.value}
                  onChange={(e) => ctrl.set(Number.parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            ))}

            {/* Dynamic Invention-Specific Parameter Sliders */}
            {active.simulationParams.map((p) => {
              const bounds = parseRangeBounds(p.targetRange);
              const val = paramValues[p.id] ?? bounds.min;
              return (
                <div key={p.id} className="space-y-1 pt-1 border-t border-slate-800/50">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`dyn-param-${p.id}`}
                      className="text-slate-300 truncate"
                    >
                      {p.name}
                    </label>
                    <span className="font-mono text-blue-300 tabular-nums shrink-0">
                      {val} {p.unit}
                    </span>
                  </div>
                  <input
                    id={`dyn-param-${p.id}`}
                    type="range"
                    min={bounds.min}
                    max={bounds.max}
                    step={bounds.step}
                    value={val}
                    onChange={(e) =>
                      setParamValues((prev) => ({
                        ...prev,
                        [p.id]: Number.parseFloat(e.target.value),
                      }))
                    }
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                </div>
              );
            })}
          </div>

          {/* Live Conceptual Readout (Explicitly Labeled Estimate) */}
          <div className="p-3.5 rounded-lg bg-[#070D1C] border border-slate-800/80 space-y-2 text-xs">
            <div className="text-[11px] font-medium text-amber-300">
              Projected Conceptual Indices (Unverified Estimate)
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[11px] text-slate-400">Output</div>
                <div className="font-mono text-sm font-bold text-cyan-300 tabular-nums">
                  {liveProjection.projectedOutputIndex}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Stability</div>
                <div className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
                  {liveProjection.projectedStabilityIndex}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Stress</div>
                <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                  {liveProjection.projectedStressLoad}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Hypothetical Scenario Testing & Comparison Charts */}
      <section className="p-5 sm:p-6 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
              <BarChart3 className="w-4.5 h-4.5 text-cyan-400" aria-hidden="true" />
              <span>Scenario Testing & Parametric Comparison</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Save parameter snapshots to compare hypothetical scenarios side-by-side. Values reflect conceptual sensitivity estimates, not bench measurements.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSeedComparisonScenarios}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-[#0F1E3D] hover:bg-blue-600 text-xs font-medium text-cyan-200 hover:text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add 3 Sample Scenarios</span>
          </button>
        </div>

        {/* Save Current Controls as Scenario Form */}
        <form
          onSubmit={handleSaveScenario}
          className="p-4 rounded-xl bg-[#070D1C] border border-slate-800/80 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-4">
            <label htmlFor="scen-name" className="block text-xs font-medium text-slate-300 mb-1">
              Scenario Label
            </label>
            <input
              id="scen-name"
              type="text"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder={`e.g., High-Load Snapshot ${scenarios.length + 1}`}
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div className="md:col-span-5">
            <label htmlFor="scen-notes" className="block text-xs font-medium text-slate-300 mb-1">
              Scenario Hypothesis Notes
            </label>
            <input
              id="scen-notes"
              type="text"
              value={scenarioNotes}
              onChange={(e) => setScenarioNotes(e.target.value)}
              placeholder="What condition is being explored?"
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Current Scenario</span>
            </button>
          </div>
        </form>

        {/* Scenario Comparison Charts + Table */}
        {scenarios.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#070D1C] border border-slate-800/70 text-center text-xs text-slate-400">
            No scenarios saved yet. Adjust the Simulation Controls above and click{' '}
            <strong className="text-slate-200">Save Current Scenario</strong> or{' '}
            <strong className="text-slate-200">Add 3 Sample Scenarios</strong> to compare outcomes visually.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Visual Comparison Bar Chart */}
            <div className="lg:col-span-6 p-4 rounded-xl bg-[#070D1C] border border-slate-800/80 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  Hypothetical Outcome Comparison Chart
                </span>
                <span className="text-[11px] text-slate-400">
                  Cyan: Output · Emerald: Stability · Amber: Stress
                </span>
              </div>

              <div className="space-y-4">
                {scenarios.map((s) => (
                  <div key={s.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-100 truncate pr-2">
                        {s.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                        Out {s.projectedOutputIndex} · Stab {s.projectedStabilityIndex} · Stress {s.projectedStressLoad}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-cyan-400 rounded-full transition-all duration-300"
                          style={{ width: `${s.projectedOutputIndex}%` }}
                        />
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 rounded-full transition-all duration-300"
                          style={{ width: `${s.projectedStabilityIndex}%` }}
                        />
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full transition-all duration-300"
                          style={{ width: `${s.projectedStressLoad}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Scenarios Table */}
            <div className="lg:col-span-6 p-4 rounded-xl bg-[#070D1C] border border-slate-800/80 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3 font-medium">Scenario</th>
                    <th className="py-2 pr-3 font-medium text-right">In / Load</th>
                    <th className="py-2 pr-3 font-medium text-right">Out / Stab</th>
                    <th className="py-2 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {scenarios.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-100">{s.name}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                          {s.notes}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-slate-300 tabular-nums whitespace-nowrap">
                        {Math.round(s.inputLevel * 100)}% / {Math.round(s.loadFactor * 100)}%
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-cyan-300 tabular-nums whitespace-nowrap">
                        {s.projectedOutputIndex} / {s.projectedStabilityIndex}
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleLoadScenario(s)}
                          className="text-cyan-400 hover:text-cyan-300 font-medium mr-2.5 cursor-pointer"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteScenario(s.id)}
                          aria-label={`Delete scenario ${s.name}`}
                          className="text-slate-500 hover:text-rose-400 cursor-pointer align-middle"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Section 5: AI Simulation Assistant */}
      <section className="p-5 sm:p-6 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-cyan-400" aria-hidden="true" />
              <span>AI Simulation Assistant</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Analyze parameter sensitivity, surface potential design weaknesses, and review improvement suggestions.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunAiAssistant}
            disabled={isAssisting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800/60 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            {isAssisting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Analyzing Simulation...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>
                  {aiAnalysis ? 'Refresh AI Estimates' : 'Analyze Outcomes & Weaknesses'}
                </span>
              </>
            )}
          </button>
        </div>

        {assistError && (
          <div
            role="alert"
            className="p-4 rounded-lg bg-rose-950/40 border border-rose-500/40 flex flex-wrap items-start justify-between gap-3 text-xs text-rose-200"
          >
            <div className="flex items-start gap-3 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-semibold text-rose-100">Simulation Assistant Error</div>
                <p className="mt-0.5">{assistError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRunAiAssistant}
              disabled={isAssisting}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-400/40 bg-rose-900/40 hover:bg-rose-800/50 text-rose-100 text-[11px] font-medium cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {isAssisting && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-lg bg-[#070D1C] border border-slate-800/80 p-4 space-y-2"
              >
                <div className="h-3 w-1/3 rounded bg-slate-800" />
                <div className="h-2.5 w-full rounded bg-slate-800/70" />
                <div className="h-2.5 w-3/4 rounded bg-slate-800/60" />
              </div>
            ))}
          </div>
        )}

        {!aiAnalysis && !isAssisting && (
          <div className="p-6 rounded-xl bg-[#070D1C] border border-slate-800/70 text-center space-y-2">
            <p className="text-sm font-medium text-slate-200">
              No AI simulation review generated for {active.code} yet
            </p>
            <p className="text-xs text-slate-400 max-w-xl mx-auto">
              Click <strong className="text-slate-200">Analyze Outcomes & Weaknesses</strong> to get AI-generated conceptual estimates explaining your active parameter setup and scenarios.
            </p>
          </div>
        )}

        {aiAnalysis && !isAssisting && (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-[#070D1C] border border-amber-500/35 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-amber-300 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  AI-Generated Conceptual Estimates Only — Not Real-World Test Results
                </span>
              </div>
              <span className="font-mono text-slate-400">
                {aiAnalysis.modelUsed} · {formatShortDate(aiAnalysis.generatedAt.slice(0, 10))}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-[#070D1C] border border-slate-800/80 text-xs text-slate-200 leading-relaxed">
              <strong className="text-cyan-300">Conceptual Outcome Explanation: </strong>
              {aiAnalysis.outcomeExplanation}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-lg bg-[#070D1C] border border-slate-800/80 space-y-2">
                <h3 className="font-display text-sm font-semibold text-rose-300">
                  Potential Design Weaknesses
                </h3>
                <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                  {aiAnalysis.designWeaknesses.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-lg bg-[#070D1C] border border-slate-800/80 space-y-2">
                <h3 className="font-display text-sm font-semibold text-emerald-300">
                  Suggested Improvements
                </h3>
                <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                  {aiAnalysis.suggestedImprovements.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {aiAnalysis.parameterGuidance.length > 0 && (
              <div className="p-4 rounded-lg bg-[#070D1C] border border-slate-800/80 space-y-2.5 text-xs">
                <h3 className="font-display text-sm font-semibold text-cyan-300">
                  Parameter Adjustment Guidance (Unverified Estimate)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {aiAnalysis.parameterGuidance.map((g, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-[#050914] border border-slate-800/70 space-y-1"
                    >
                      <div className="font-medium text-slate-100">{g.parameter}</div>
                      <p className="text-slate-400">{g.observation}</p>
                      <p className="text-cyan-300">Suggestion: {g.suggestedAdjustment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="text-xs text-slate-400">
              <strong className="text-slate-300">Modeling Limitations:</strong>{' '}
              {aiAnalysis.limitationsNote}
            </p>
          </div>
        )}
      </section>

      {/* Section 6: Simulation Report (Assumptions + Save & Export) */}
      <section className="p-5 sm:p-6 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
              <FileText className="w-4.5 h-4.5 text-cyan-400" aria-hidden="true" />
              <span>Simulation Report & Assumptions</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Save scenario configurations, assumptions, estimated outcomes, and modeling limitations for documentation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {savedReportNotice
                  ? 'Simulation Report Saved'
                  : active.savedSimulationReportAt
                  ? `Saved (${formatShortDate(active.savedSimulationReportAt.slice(0, 10))})`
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

        {/* Simulation Assumptions Manager */}
        <div className="p-4 rounded-xl bg-[#070D1C] border border-slate-800/80 space-y-3">
          <div className="text-xs font-semibold text-slate-200">
            Simulation Assumptions ({assumptions.length})
          </div>
          {assumptions.length === 0 ? (
            <p className="text-xs text-slate-500">
              No simulation assumptions logged yet. Record idealized boundary assumptions below before exporting.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs text-slate-300">
              {assumptions.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start justify-between gap-3 py-1 border-b border-slate-800/50 last:border-none"
                >
                  <span>• {item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAssumption(idx)}
                    aria-label="Remove simulation assumption"
                    className="text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleAddAssumption} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              aria-label="Add simulation assumption"
              value={newAssumption}
              onChange={(e) => setNewAssumption(e.target.value)}
              placeholder="e.g., Assumes steady-state thermal contact resistance without dust fouling"
              className="flex-1 px-3 py-1.5 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Assumption</span>
            </button>
          </form>
        </div>
      </section>

      {/* Preserved Section: Configured Boundary Conditions & Readiness Tracker */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-4 border-t border-slate-800/80">
        <div className="lg:col-span-8 rounded-xl bg-[#0A1122] border border-slate-800/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-100">
              Configured Boundary Conditions — {active.code}
            </h2>
            <span className="font-mono tabular-nums text-xs text-slate-400">
              {active.simulationParams.length} parameters
            </span>
          </div>

          {active.simulationParams.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Sliders}
                title="No simulation parameters configured"
                description="Add boundary conditions and target sweeps on the right."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {active.simulationParams.map((param) => (
                <div
                  key={param.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-sm font-semibold text-slate-100">
                        {param.name}
                      </h3>
                      <span className="font-mono tabular-nums text-xs text-cyan-300">
                        {param.targetRange} {param.unit}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{param.notes}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <StatusIndicator status={param.status} />
                    <select
                      aria-label={`Update status for ${param.name}`}
                      value={param.status}
                      onChange={(e) =>
                        onUpdateSimStatus(
                          active.id,
                          param.id,
                          e.target.value as SimulationParameter['status']
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                    >
                      <option value="Configured">Configured</option>
                      <option value="Pending Execution">Pending Execution</option>
                      <option value="Blocked">Blocked</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onDeleteSimParam(active.id, param.id)}
                      aria-label={`Delete parameter ${param.name}`}
                      className="p-1.5 rounded-md text-slate-500 hover:text-red-400 hover:bg-slate-800/50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Parameter Form */}
        <form
          onSubmit={handleParamSubmit}
          className="lg:col-span-4 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-slate-100">
            Add Test Parameter
          </h3>

          <div>
            <label htmlFor="sim-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Parameter Name
            </label>
            <input
              id="sim-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Peak axial clamping load"
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sim-range" className="block text-xs font-medium text-slate-300 mb-1.5">
                Target Range
              </label>
              <input
                id="sim-range"
                type="text"
                value={targetRange}
                onChange={(e) => setTargetRange(e.target.value)}
                placeholder="e.g., 10 – 45"
                className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                required
              />
            </div>
            <div>
              <label htmlFor="sim-unit" className="block text-xs font-medium text-slate-300 mb-1.5">
                Unit
              </label>
              <input
                id="sim-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g., N, MPa, kHz"
                className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sim-status" className="block text-xs font-medium text-slate-300 mb-1.5">
              Readiness State
            </label>
            <select
              id="sim-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as SimulationParameter['status'])
              }
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="Configured">Configured</option>
              <option value="Pending Execution">Pending Execution</option>
              <option value="Blocked">Blocked</option>
            </select>
          </div>

          <div>
            <label htmlFor="sim-notes" className="block text-xs font-medium text-slate-300 mb-1.5">
              Setup Notes
            </label>
            <textarea
              id="sim-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Assumptions, mesh requirements, or blocking inputs"
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Save Parameter</span>
          </button>
        </form>
      </section>
    </motion.div>
  );
}
