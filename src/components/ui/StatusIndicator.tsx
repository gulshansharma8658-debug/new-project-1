import { CheckCircle2, Clock, PauseCircle } from 'lucide-react';
import { InventionStatus } from '../../types/invention';

interface StatusIndicatorProps {
  status: InventionStatus | 'Configured' | 'Pending Execution' | 'Blocked';
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
  if (status === InventionStatus.Active || status === 'Configured') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (status === InventionStatus.InReview || status === 'Pending Execution') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
      <PauseCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
