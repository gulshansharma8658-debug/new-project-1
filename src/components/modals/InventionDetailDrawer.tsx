import { useEffect, useState } from 'react';
import { ArrowRight, Check, CheckSquare, Pencil, Square, Trash2, X } from 'lucide-react';
import {
  Invention,
  InventionStage,
  InventionStatus,
  ModuleId,
  STAGE_ORDER,
} from '../../types/invention';
import { formatShortDate, getInventionProgress, getNextStage } from '../../utils/inventionHelpers';
import { MetadataLine } from '../ui/MetadataLine';
import { ProgressBar } from '../ui/ProgressBar';
import { StatusIndicator } from '../ui/StatusIndicator';

interface InventionDetailDrawerProps {
  invention: Invention | null;
  onClose: () => void;
  onToggleMilestone: (inventionId: string, milestoneId: string) => void;
  onUpdateStage: (inventionId: string, nextStage: InventionStage) => void;
  onUpdateStatus: (inventionId: string, status: InventionStatus) => void;
  onRenameInvention: (inventionId: string, newTitle: string) => void;
  onDeleteInvention: (inventionId: string) => void;
  onJumpToModule: (moduleId: ModuleId, inventionId: string) => void;
}

export function InventionDetailDrawer({
  invention,
  onClose,
  onToggleMilestone,
  onUpdateStage,
  onUpdateStatus,
  onRenameInvention,
  onDeleteInvention,
  onJumpToModule,
}: InventionDetailDrawerProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');

  useEffect(() => {
    setEditingTitle(false);
    setTitleDraft(invention?.title || '');
  }, [invention?.id, invention?.title]);

  if (!invention) return null;

  const progress = getInventionProgress(invention);
  const nextStage = getNextStage(invention.stage);

  const handleSaveTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== invention.title) {
      onRenameInvention(invention.id, trimmed);
    }
    setEditingTitle(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-invention-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-xl bg-[#0A1122] border-l border-slate-800 h-full flex flex-col z-10 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-slate-800/80 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3 mb-1.5">
              <span className="font-mono text-xs font-medium text-cyan-400">
                {invention.code}
              </span>
              <StatusIndicator status={invention.status} />
            </div>
            {editingTitle ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveTitle();
                    if (e.key === 'Escape') setEditingTitle(false);
                  }}
                  aria-label="Edit project title"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#050914] border border-cyan-500 text-sm font-semibold text-slate-100 focus:outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveTitle}
                  aria-label="Save project title"
                  className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <h2
                  id="drawer-invention-title"
                  className="font-display text-xl font-semibold text-slate-50 leading-snug"
                >
                  {invention.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  aria-label="Rename invention project"
                  className="p-1 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors cursor-pointer shrink-0 mt-0.5"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <MetadataLine
              items={[
                invention.domain,
                `Stage: ${invention.stage}`,
                `Updated ${formatShortDate(invention.updatedAt)}`,
              ]}
              className="mt-1.5"
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close invention details"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Progress Overview */}
          <div className="p-4 rounded-xl bg-[#050914] border border-slate-800/80 space-y-4">
            <ProgressBar
              percent={progress.percent}
              label={`Milestone completion (${progress.completed} of ${progress.total})`}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <label htmlFor="drawer-status-select" className="text-xs text-slate-400">
                  Status:
                </label>
                <select
                  id="drawer-status-select"
                  value={invention.status}
                  onChange={(e) =>
                    onUpdateStatus(invention.id, e.target.value as InventionStatus)
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[#0A1122] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  {Object.values(InventionStatus).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {nextStage && (
                <button
                  type="button"
                  onClick={() => onUpdateStage(invention.id, nextStage)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Advance to {nextStage}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Stage Selector Strip */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 pt-2 border-t border-slate-800/70">
              {STAGE_ORDER.map((st) => {
                const isCurrent = invention.stage === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateStage(invention.id, st)}
                    className={`px-2 py-1.5 rounded-md text-[11px] font-medium text-center transition-colors cursor-pointer truncate ${
                      isCurrent
                        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Engineering Context */}
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-slate-300 mb-1.5">
                Problem Statement
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {invention.problemStatement}
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-slate-300 mb-1.5">
                Core Mechanism
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {invention.coreMechanism}
              </p>
            </div>
          </div>

          {invention.savedAnalysis && (
            <div className="p-4 rounded-xl bg-[#050914] border border-amber-500/30 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-cyan-300">
                  Saved Idea Intelligence Analysis
                </h3>
                <span className="text-[11px] text-amber-300">
                  Unverified AI Suggestions
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                <span className="text-slate-400 font-medium">Root Cause: </span>
                {invention.savedAnalysis.rootCauseAnalysis}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                <span className="text-slate-400 font-medium">Feasibility Note: </span>
                {invention.savedAnalysis.technicalFeasibility.summary}
              </p>
              <p className="text-xs text-slate-400">
                Scope: {invention.savedAnalysis.resourceRequirements.estimatedScope} ·{' '}
                {invention.savedAnalysis.developmentRoadmap.length} roadmap phases ·{' '}
                {invention.savedAnalysis.risksAndLimitations.length} risks logged
              </p>
            </div>
          )}

          {/* Milestones Checklist */}
          <div>
            <h3 className="text-xs font-semibold text-slate-300 mb-3">
              Lifecycle Milestones
            </h3>
            <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800/80 bg-[#050914]">
              {invention.milestones.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onToggleMilestone(invention.id, m.id)}
                  className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-slate-900/60 transition-colors cursor-pointer"
                >
                  {m.completed ? (
                    <CheckSquare className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm ${
                        m.completed ? 'text-slate-400 line-through' : 'text-slate-200'
                      }`}
                    >
                      {m.label}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Stage: {m.stage}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Module Deep Links */}
          <div>
            <h3 className="text-xs font-semibold text-slate-300 mb-3">
              Open in Specialized Module
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onJumpToModule(ModuleId.NoveltyAnalyzer, invention.id)}
                className="px-3.5 py-2.5 rounded-lg border border-slate-800 bg-[#050914] hover:border-cyan-500/40 text-xs font-medium text-slate-200 text-left transition-colors cursor-pointer"
              >
                Novelty Analyzer
              </button>
              <button
                type="button"
                onClick={() => onJumpToModule(ModuleId.DesignStudio, invention.id)}
                className="px-3.5 py-2.5 rounded-lg border border-slate-800 bg-[#050914] hover:border-cyan-500/40 text-xs font-medium text-slate-200 text-left transition-colors cursor-pointer"
              >
                Invention Design Studio
              </button>
              <button
                type="button"
                onClick={() => onJumpToModule(ModuleId.SimulationLab, invention.id)}
                className="px-3.5 py-2.5 rounded-lg border border-slate-800 bg-[#050914] hover:border-cyan-500/40 text-xs font-medium text-slate-200 text-left transition-colors cursor-pointer"
              >
                Simulation Lab
              </button>
              <button
                type="button"
                onClick={() => onJumpToModule(ModuleId.PrototypeBuilder, invention.id)}
                className="px-3.5 py-2.5 rounded-lg border border-slate-800 bg-[#050914] hover:border-cyan-500/40 text-xs font-medium text-slate-200 text-left transition-colors cursor-pointer"
              >
                Prototype Builder
              </button>
              <button
                type="button"
                onClick={() => onJumpToModule(ModuleId.EvolutionEngine, invention.id)}
                className="px-3.5 py-2.5 rounded-lg border border-slate-800 bg-[#050914] hover:border-cyan-500/40 text-xs font-medium text-slate-200 text-left transition-colors cursor-pointer"
              >
                Invention Evolution Engine
              </button>
              <button
                type="button"
                onClick={() => onJumpToModule(ModuleId.Reports, invention.id)}
                className="px-3.5 py-2.5 rounded-lg border border-slate-800 bg-[#050914] hover:border-cyan-500/40 text-xs font-medium text-slate-200 text-left transition-colors cursor-pointer"
              >
                Export Dossier Report
              </button>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-4 border-t border-slate-800/80 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => {
              onDeleteInvention(invention.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-950/40 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Remove Invention</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
