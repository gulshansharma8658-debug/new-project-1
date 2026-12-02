import { useState, FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  Invention,
  InventionStage,
  InventionStatus,
  STAGE_ORDER,
} from '../../types/invention';
import { getTodayIsoDate } from '../../utils/inventionHelpers';

interface CreateInventionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (invention: Invention) => void;
  nextSequenceNumber: number;
}

const DOMAIN_OPTIONS = [
  'Clean Energy',
  'MedTech Hardware',
  'Acoustic Sensing',
  'Distributed Systems',
  'Materials Engineering',
  'Autonomous Robotics',
  'Optical Photonics',
];

export function CreateInventionModal({
  isOpen,
  onClose,
  onCreate,
  nextSequenceNumber,
}: CreateInventionModalProps) {
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState(DOMAIN_OPTIONS[0]);
  const [stage, setStage] = useState<InventionStage>(InventionStage.Ideation);
  const [summary, setSummary] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [coreMechanism, setCoreMechanism] = useState('');
  const [initialMilestone, setInitialMilestone] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !problemStatement.trim()) {
      setError('Please enter both an invention title and a problem statement.');
      return;
    }

    const today = getTodayIsoDate();
    const paddedCode = `INV-${String(nextSequenceNumber).padStart(3, '0')}`;
    const id = `inv-${Date.now()}`;

    const milestones = [
      {
        id: `m-${Date.now()}-1`,
        label: initialMilestone.trim() || 'Document problem constraints and prior-art scope',
        stage: InventionStage.Ideation,
        completed: stage !== InventionStage.Ideation,
      },
      {
        id: `m-${Date.now()}-2`,
        label: 'Map competing technical mechanisms and novelty criteria',
        stage: InventionStage.Research,
        completed: false,
      },
      {
        id: `m-${Date.now()}-3`,
        label: 'Draft primary subsystem architecture specification',
        stage: InventionStage.Design,
        completed: false,
      },
    ];

    const newInvention: Invention = {
      id,
      code: paddedCode,
      title: title.trim(),
      summary:
        summary.trim() ||
        problemStatement.trim().slice(0, 140),
      domain,
      stage,
      status: InventionStatus.Active,
      problemStatement: problemStatement.trim(),
      coreMechanism:
        coreMechanism.trim() ||
        'Mechanism architecture under active definition in Design Studio.',
      leadEngineer: 'Dr. Elena Vance',
      createdAt: today,
      updatedAt: today,
      milestones,
      subsystems: [
        {
          id: `sub-${Date.now()}`,
          name: 'Primary Core Assembly',
          role: 'Executes core functional mechanism',
          materialOrStack: 'To be specified in Design Studio',
          notes: 'Created during initial invention registration.',
        },
      ],
      simulationParams: [],
      evolutionLog: [
        {
          id: `ev-${Date.now()}`,
          revision: 'Rev 1.0',
          date: today,
          summary: 'Initial invention record created',
          rationale: 'Registered baseline problem statement and core concept.',
          stageAtRevision: stage,
        },
      ],
      noveltyChecklist: [],
    };

    onCreate(newInvention);
    setTitle('');
    setSummary('');
    setProblemStatement('');
    setCoreMechanism('');
    setInitialMilestone('');
    setStage(InventionStage.Ideation);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-invention-title"
    >
      <div className="w-full max-w-xl rounded-xl bg-[#0A1122] border border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80">
          <div>
            <h2
              id="create-invention-title"
              className="font-display text-lg font-semibold text-slate-50"
            >
              Create New Invention
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Register a new invention project into your workspace lifecycle.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="inv-title" className="block text-xs font-medium text-slate-300 mb-1.5">
              Invention Title
            </label>
            <input
              id="inv-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Solid-State Acoustic Valve Array"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="inv-domain" className="block text-xs font-medium text-slate-300 mb-1.5">
                Technical Domain
              </label>
              <select
                id="inv-domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              >
                {DOMAIN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inv-stage" className="block text-xs font-medium text-slate-300 mb-1.5">
                Starting Stage
              </label>
              <select
                id="inv-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as InventionStage)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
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
            <label htmlFor="inv-summary" className="block text-xs font-medium text-slate-300 mb-1.5">
              One-Line Summary
            </label>
            <input
              id="inv-summary"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise description of the core artifact or method"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          <div>
            <label htmlFor="inv-problem" className="block text-xs font-medium text-slate-300 mb-1.5">
              Problem Statement
            </label>
            <textarea
              id="inv-problem"
              rows={3}
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder="What specific physical, computational, or clinical bottleneck does this solve?"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              required
            />
          </div>

          <div>
            <label htmlFor="inv-mechanism" className="block text-xs font-medium text-slate-300 mb-1.5">
              Proposed Core Mechanism
            </label>
            <textarea
              id="inv-mechanism"
              rows={2}
              value={coreMechanism}
              onChange={(e) => setCoreMechanism(e.target.value)}
              placeholder="How does the system overcome the bottleneck?"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          <div>
            <label htmlFor="inv-milestone" className="block text-xs font-medium text-slate-300 mb-1.5">
              First Actionable Milestone (Optional)
            </label>
            <input
              id="inv-milestone"
              type="text"
              value={initialMilestone}
              onChange={(e) => setInitialMilestone(e.target.value)}
              placeholder="e.g., Characterize baseline acoustic impedance"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#050914] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-700 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Save Invention
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
