interface ProgressBarProps {
  percent: number;
  label?: string;
  showPercentText?: boolean;
}

export function ProgressBar({ percent, label, showPercentText = true }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div className="w-full">
      {(label || showPercentText) && (
        <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
          {label ? <span className="text-slate-400 truncate">{label}</span> : <span />}
          {showPercentText && (
            <span className="font-mono tabular-nums font-medium text-cyan-300 shrink-0">
              {clamped}%
            </span>
          )}
        </div>
      )}
      <div
        className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Completion progress'}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-transform duration-200 ease-out origin-left"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
