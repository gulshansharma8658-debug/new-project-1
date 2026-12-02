interface MetadataLineProps {
  items: (string | undefined | null)[];
  className?: string;
}

export function MetadataLine({ items, className = '' }: MetadataLineProps) {
  const filtered = items.filter((item): item is string => Boolean(item && item.trim()));

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 ${className}`}>
      {filtered.map((item, idx) => (
        <span key={`${item}-${idx}`} className="inline-flex items-center gap-2">
          {idx > 0 && (
            <span aria-hidden="true" className="text-slate-600 select-none">
              ·
            </span>
          )}
          <span className="truncate">{item}</span>
        </span>
      ))}
    </div>
  );
}
