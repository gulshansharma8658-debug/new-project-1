import { ArrowRight } from 'lucide-react';
import { Invention, STAGE_ORDER } from '../../types/invention';
import {
  formatShortDate,
  getInventionProgress,
  getNextStage,
  getStageIndex,
} from '../../utils/inventionHelpers';
import { MetadataLine } from '../ui/MetadataLine';
import { ProgressBar } from '../ui/ProgressBar';
import { StatusIndicator } from '../ui/StatusIndicator';

interface InventionProgressCardProps {
  invention: Invention;
  onInspect: (inventionId: string) => void;
  onAdvanceStage: (inventionId: string) => void;
}

export function InventionProgressCard({
  invention,
  onInspect,
  onAdvanceStage,
}: InventionProgressCardProps) {
  const progress = getInventionProgress(invention);
  const currentStageIndex = getStageIndex(invention.stage);
  const nextStage = getNextStage(invention.stage);

  return (
    <article className="flex flex-col justify-between p-5 rounded-xl bg-[#0A1122] border border-slate-800/80 hover:border-cyan-500/40 transition-colors duration-150">
      <div>
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="font-mono text-xs font-medium text-cyan-400">
            {invention.code}
          </span>
          <StatusIndicator status={invention.status} />
        </div>

        <button
          type="button"
          onClick={() => onInspect(invention.id)}
          className="text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-sm cursor-pointer"
        >
          <h3 className="font-display text-base font-semibold text-slate-100 group-hover:text-cyan-300 transition-colors leading-snug">
            {invention.title}
          </h3>
        </button>

        <MetadataLine
          items={[invention.domain, `Updated ${formatShortDate(invention.updatedAt)}`]}
          className="mt-1.5"
        />

        <p className="text-sm text-slate-400 mt-3 line-clamp-2 leading-relaxed">
          {invention.summary}
        </p>

        {/* 6-Stage Lifecycle Track */}
        <div className="mt-4 pt-4 border-t border-slate-800/70">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-400">Lifecycle Stage</span>
            <span className="font-medium text-slate-200">{invention.stage}</span>
          </div>
          <div
            className="grid grid-cols-6 gap-1"
            aria-label={`Lifecycle progress: ${invention.stage}`}
          >
            {STAGE_ORDER.map((stageName, idx) => {
              const isCompleted = idx < currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              return (
                <div
                  key={stageName}
                  title={stageName}
                  className={`h-1.5 rounded-xs transition-colors ${
                    isCurrent
                      ? 'bg-cyan-400'
                      : isCompleted
                      ? 'bg-blue-600'
                      : 'bg-slate-800'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-800/70 space-y-3">
        <ProgressBar
          percent={progress.percent}
          label={`${progress.completed} of ${progress.total} milestones`}
        />

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => onInspect(invention.id)}
            className="text-xs font-medium text-slate-300 hover:text-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
          >
            Inspect Details
          </button>

          {nextStage ? (
            <button
              type="button"
              onClick={() => onAdvanceStage(invention.id)}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Advance to {nextStage}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <span className="text-xs text-slate-500 whitespace-nowrap">
              Final Stage Reached
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
