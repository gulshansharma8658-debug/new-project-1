import { useState, FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  CheckSquare,
  DollarSign,
  Info,
  Layers,
  Plus,
  ShieldAlert,
  Square,
  Trash2,
  Wrench,
} from 'lucide-react';
import { buildDefaultPrototypePlan } from '../../data/sampleData';
import {
  Invention,
  InventionStage,
  PrototypeChecklistItem,
  PrototypePlan,
  PrototypeRiskItem,
  STAGE_ORDER,
} from '../../types/invention';
import { getInventionProgress } from '../../utils/inventionHelpers';
import { EmptyState } from '../ui/EmptyState';
import { ProgressBar } from '../ui/ProgressBar';

interface PrototypeBuilderViewProps {
  inventions: Invention[];
  selectedInventionId: string;
  onSelectInvention: (id: string) => void;
  onToggleMilestone: (inventionId: string, milestoneId: string) => void;
  onAddMilestone: (inventionId: string, label: string, stage: InventionStage) => void;
  onUpdatePrototypePlan: (inventionId: string, plan: PrototypePlan) => void;
}

const PROTOTYPE_STAGES: PrototypePlan['currentStage'][] = [
  'Concept Blueprint',
  'Bill of Materials',
  'Bench Assembly',
  'Safety & Validation Check',
];

export function PrototypeBuilderView({
  inventions,
  selectedInventionId,
  onSelectInvention,
  onToggleMilestone,
  onAddMilestone,
  onUpdatePrototypePlan,
}: PrototypeBuilderViewProps) {
  const active =
    inventions.find((i) => i.id === selectedInventionId) || inventions[0];

  const [label, setLabel] = useState('');
  const [stage, setStage] = useState<InventionStage>(InventionStage.Prototype);

  // Material form
  const [matName, setMatName] = useState('');
  const [matSpec, setMatSpec] = useState('');
  const [matQty, setMatQty] = useState('1 unit');
  const [matCost, setMatCost] = useState('25');

  // Checklist form
  const [chkStep, setChkStep] = useState('');
  const [chkCat, setChkCat] = useState<PrototypeChecklistItem['category']>('Assembly');

  // Risk form
  const [riskHazard, setRiskHazard] = useState('');
  const [riskMitigation, setRiskMitigation] = useState('');
  const [riskSeverity, setRiskSeverity] = useState<PrototypeRiskItem['severity']>('Moderate');

  if (!active) {
    return (
      <EmptyState
        icon={Wrench}
        title="No inventions available"
        description="Create an invention to plan prototype builds and milestones."
      />
    );
  }

  const plan: PrototypePlan = active.prototypePlan || buildDefaultPrototypePlan(active);
  const progress = getInventionProgress(active);
  const totalEstimatedBudget = plan.materials.reduce(
    (sum, item) => sum + (Number(item.estimatedCostUsd) || 0),
    0
  );
  const sourcedCount = plan.materials.filter((m) => m.sourced).length;
  const completedSteps = plan.checklist.filter((c) => c.completed).length;

  const savePlan = (next: PrototypePlan) => {
    onUpdatePrototypePlan(active.id, next);
  };

  const handleSubmitMilestone = (e: FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    onAddMilestone(active.id, label.trim(), stage);
    setLabel('');
  };

  const handleAddMaterial = (e: FormEvent) => {
    e.preventDefault();
    if (!matName.trim()) return;
    savePlan({
      ...plan,
      materials: [
        ...plan.materials,
        {
          id: `mat-${Date.now()}`,
          name: matName.trim(),
          specification: matSpec.trim() || 'Benchtop specification',
          quantity: matQty.trim() || '1 unit',
          estimatedCostUsd: Math.max(0, Number.parseFloat(matCost) || 0),
          sourced: false,
        },
      ],
    });
    setMatName('');
    setMatSpec('');
    setMatCost('25');
  };

  const handleSyncFromSubsystems = () => {
    if (active.subsystems.length === 0) return;
    const existingNames = new Set(plan.materials.map((m) => m.name.toLowerCase()));
    const additions = active.subsystems
      .filter((s) => !existingNames.has(`${s.name} material kit`.toLowerCase()))
      .map((s, idx) => ({
        id: `mat-sync-${Date.now()}-${idx}`,
        name: `${s.name} Material Kit`,
        specification: s.materialOrStack,
        quantity: '1 unit (conceptual BOM)',
        estimatedCostUsd: typeof s.estimatedCostUsd === 'number' ? s.estimatedCostUsd : 20,
        sourced: false,
      }));
    if (additions.length > 0) {
      savePlan({
        ...plan,
        materials: [...plan.materials, ...additions],
      });
    }
  };

  const handleAddChecklist = (e: FormEvent) => {
    e.preventDefault();
    if (!chkStep.trim()) return;
    savePlan({
      ...plan,
      checklist: [
        ...plan.checklist,
        {
          id: `chk-${Date.now()}`,
          step: chkStep.trim(),
          category: chkCat,
          completed: false,
        },
      ],
    });
    setChkStep('');
  };

  const handleAddRisk = (e: FormEvent) => {
    e.preventDefault();
    if (!riskHazard.trim() || !riskMitigation.trim()) return;
    savePlan({
      ...plan,
      risks: [
        ...plan.risks,
        {
          id: `risk-${Date.now()}`,
          hazard: riskHazard.trim(),
          mitigation: riskMitigation.trim(),
          severity: riskSeverity,
        },
      ],
    });
    setRiskHazard('');
    setRiskMitigation('');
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
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Prototype Builder
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Guided prototype blueprint planning: bill of materials, estimated budget calculator,
            assembly &amp; test checklist, safety review, and milestones.
          </p>
        </div>

        <select
          aria-label="Select invention for prototype builder"
          value={active.id}
          onChange={(e) => onSelectInvention(e.target.value)}
          className="w-full sm:w-72 px-3.5 py-2 rounded-lg bg-[#0A1122] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
        >
          {inventions.map((inv) => (
            <option key={inv.id} value={inv.id}>
              {inv.code} — {inv.title}
            </option>
          ))}
        </select>
      </div>

      {/* Truthfulness / No Physical Claim Banner */}
      <div className="p-4 rounded-xl bg-[#0A1122] border border-amber-500/35 flex items-start gap-3 text-xs text-amber-200">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Prototype Planning Workspace: All cost totals, material lists, and checklist readiness
          figures are planning estimates. No physical prototype is claimed as fabricated or tested
          until you record real-world bench verification.
        </span>
      </div>

      {/* Prototype Stage Selector + Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-xs text-cyan-400">
                {active.code} · {active.domain}
              </div>
              <h2 className="font-display text-lg font-semibold text-slate-100">
                {active.title}
              </h2>
            </div>
            <div className="text-xs text-slate-400">
              Checklist: <span className="font-mono tabular-nums text-cyan-300">{completedSteps}/{plan.checklist.length}</span>
            </div>
          </div>

          {/* 4 Prototype Stages */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PROTOTYPE_STAGES.map((st, idx) => {
              const current = plan.currentStage === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => savePlan({ ...plan, currentStage: st })}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    current
                      ? 'bg-[#0F1E3D] border-cyan-500/50 text-cyan-200'
                      : 'bg-[#050914] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="font-mono text-[10px] text-slate-400">STAGE 0{idx + 1}</div>
                  <div className="text-xs font-medium mt-0.5 leading-snug">{st}</div>
                </button>
              );
            })}
          </div>

          <ProgressBar
            percent={progress.percent}
            label={`Lifecycle milestone readiness (${progress.completed} of ${progress.total})`}
          />
        </div>

        {/* Budget Calculator */}
        <div className="lg:col-span-4 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">
              Estimated Sample BOM Budget
            </span>
            <DollarSign className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          </div>
          <div>
            <div className="font-display text-3xl font-bold text-cyan-300 tabular-nums">
              ${totalEstimatedBudget.toLocaleString()}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              {sourcedCount} of {plan.materials.length} items marked sourced · Rough prototype
              estimate only
            </div>
          </div>
          <button
            type="button"
            onClick={handleSyncFromSubsystems}
            disabled={active.subsystems.length === 0}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#050914] hover:border-cyan-500/40 disabled:opacity-50 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span>Sync Subsystems ({active.subsystems.length})</span>
          </button>
        </div>
      </div>

      {/* Materials & Budget Table + Add Material */}
      <section className="p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Required Components &amp; Materials List
          </h2>
          <span className="font-mono tabular-nums text-xs text-slate-400">
            {plan.materials.length} line items
          </span>
        </div>

        <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800/80 bg-[#050914]">
          {plan.materials.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <button
                type="button"
                onClick={() =>
                  savePlan({
                    ...plan,
                    materials: plan.materials.map((m) =>
                      m.id === item.id ? { ...m, sourced: !m.sourced } : m
                    ),
                  })
                }
                className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
              >
                {item.sourced ? (
                  <CheckSquare className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                )}
                <div className="min-w-0">
                  <div
                    className={`text-sm font-medium ${
                      item.sourced ? 'text-slate-400 line-through' : 'text-slate-100'
                    }`}
                  >
                    {item.name}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {item.specification} · {item.quantity}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono tabular-nums text-xs text-cyan-300">
                  ~${item.estimatedCostUsd}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() =>
                    savePlan({
                      ...plan,
                      materials: plan.materials.filter((m) => m.id !== item.id),
                    })
                  }
                  className="p-1 rounded text-slate-500 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddMaterial} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={matName}
            onChange={(e) => setMatName(e.target.value)}
            placeholder="Material or component name"
            className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            required
          />
          <input
            type="text"
            value={matSpec}
            onChange={(e) => setMatSpec(e.target.value)}
            placeholder="Specification / grade"
            className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
          />
          <input
            type="text"
            value={matQty}
            onChange={(e) => setMatQty(e.target.value)}
            placeholder="Qty"
            className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
          />
          <div className="sm:col-span-2 flex gap-2">
            <input
              type="number"
              min="0"
              value={matCost}
              onChange={(e) => setMatCost(e.target.value)}
              aria-label="Estimated cost USD"
              className="w-20 px-2.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 tabular-nums focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </form>
      </section>

      {/* Assembly, Testing & Safety Checklist + Risk Review */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Assembly Steps, Testing &amp; Safety Checklist
          </h2>

          <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800/80 bg-[#050914]">
            {plan.checklist.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <button
                  type="button"
                  onClick={() =>
                    savePlan({
                      ...plan,
                      checklist: plan.checklist.map((c) =>
                        c.id === item.id ? { ...c, completed: !c.completed } : c
                      ),
                    })
                  }
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                >
                  {item.completed ? (
                    <CheckSquare className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                  )}
                  <span
                    className={`text-sm ${
                      item.completed ? 'text-slate-400 line-through' : 'text-slate-100'
                    }`}
                  >
                    {item.step}
                  </span>
                </button>
                <span className="text-[11px] font-medium text-violet-300 shrink-0">
                  {item.category}
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddChecklist} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={chkStep}
              onChange={(e) => setChkStep(e.target.value)}
              placeholder="Add assembly, test, or safety check..."
              className="flex-1 px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              required
            />
            <select
              value={chkCat}
              onChange={(e) => setChkCat(e.target.value as PrototypeChecklistItem['category'])}
              className="px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="Assembly">Assembly</option>
              <option value="Testing">Testing</option>
              <option value="Safety">Safety</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Step</span>
            </button>
          </form>
        </section>

        {/* Risk & Safety Review */}
        <section className="lg:col-span-5 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              Risk &amp; Safety Review
            </h2>
          </div>

          <div className="space-y-2.5">
            {plan.risks.map((rk) => (
              <div
                key={rk.id}
                className="p-3.5 rounded-lg bg-[#050914] border border-slate-800/80 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-300">
                    Severity: {rk.severity}
                  </span>
                  <button
                    type="button"
                    aria-label="Remove risk item"
                    onClick={() =>
                      savePlan({
                        ...plan,
                        risks: plan.risks.filter((item) => item.id !== rk.id),
                      })
                    }
                    className="text-slate-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-xs font-medium text-slate-100">{rk.hazard}</div>
                <div className="text-xs text-slate-400">Mitigation: {rk.mitigation}</div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddRisk} className="space-y-2 pt-2 border-t border-slate-800/80">
            <input
              type="text"
              value={riskHazard}
              onChange={(e) => setRiskHazard(e.target.value)}
              placeholder="Potential hazard or failure mode..."
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
              required
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={riskMitigation}
                onChange={(e) => setRiskMitigation(e.target.value)}
                placeholder="Mitigation safeguard..."
                className="flex-1 px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                required
              />
              <select
                value={riskSeverity}
                onChange={(e) => setRiskSeverity(e.target.value as PrototypeRiskItem['severity'])}
                className="px-2.5 py-2 rounded-lg bg-[#050914] border border-slate-800 text-xs text-slate-100"
              >
                <option value="Low">Low</option>
                <option value="Moderate">Moderate</option>
                <option value="High">High</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#050914] hover:border-cyan-500/40 text-xs font-medium text-slate-200 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Safety Hazard</span>
            </button>
          </form>
        </section>
      </div>

      {/* Existing Project Lifecycle Milestones (Preserved) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-xl bg-[#0A1122] border border-slate-800/80 divide-y divide-slate-800/70">
          <div className="px-5 py-3.5">
            <h2 className="font-display text-sm font-semibold text-slate-200">
              Project Lifecycle Milestones (Synced with Dashboard)
            </h2>
          </div>
          {active.milestones.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Wrench}
                title="No milestones defined"
                description="Add fabrication or verification tasks on the right."
              />
            </div>
          ) : (
            active.milestones.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onToggleMilestone(active.id, m.id)}
                className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-[#0F1B33]/50 transition-colors cursor-pointer"
              >
                <span className="flex items-start gap-3 min-w-0">
                  {m.completed ? (
                    <CheckSquare className="w-4.5 h-4.5 text-cyan-400 mt-0.5 shrink-0" />
                  ) : (
                    <Square className="w-4.5 h-4.5 text-slate-500 mt-0.5 shrink-0" />
                  )}
                  <span
                    className={`text-sm ${
                      m.completed ? 'text-slate-400 line-through' : 'text-slate-100'
                    }`}
                  >
                    {m.label}
                  </span>
                </span>
                <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                  {m.stage}
                </span>
              </button>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmitMilestone}
          className="lg:col-span-4 p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-slate-100">
            Add Build Milestone
          </h3>

          <div>
            <label htmlFor="proto-label" className="block text-xs font-medium text-slate-300 mb-1.5">
              Task Description
            </label>
            <input
              id="proto-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., CNC mill mounting bracket rev B"
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div>
            <label htmlFor="proto-stage" className="block text-xs font-medium text-slate-300 mb-1.5">
              Lifecycle Stage
            </label>
            <select
              id="proto-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value as InventionStage)}
              className="w-full px-3 py-2 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              {STAGE_ORDER.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Milestone</span>
          </button>
        </form>
      </div>
    </motion.div>
  );
}
