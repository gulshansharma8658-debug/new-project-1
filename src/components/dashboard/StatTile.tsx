import { LucideIcon } from 'lucide-react';

interface StatTileProps {
  label: string;
  value: string | number;
  detail: string;
  icon: LucideIcon;
  highlight?: boolean;
}

export function StatTile({
  label,
  value,
  detail,
  icon: Icon,
  highlight = false,
}: StatTileProps) {
  return (
    <div
      className={`p-5 rounded-xl border transition-colors duration-150 ${
        highlight
          ? 'bg-[#0A1429] border-cyan-500/35'
          : 'bg-[#0A1122] border-slate-800/80'
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <Icon
          className={`w-4 h-4 shrink-0 ${
            highlight ? 'text-cyan-400' : 'text-slate-500'
          }`}
          aria-hidden="true"
        />
      </div>
      <div className="font-display text-3xl font-bold tracking-tight text-slate-50 tabular-nums">
        {value}
      </div>
      <div className="text-xs text-slate-400 mt-1.5 truncate">{detail}</div>
    </div>
  );
}
