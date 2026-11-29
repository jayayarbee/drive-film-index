function fillColor(pct) {
  if (pct >= 95) return 'var(--danger)';
  if (pct >= 80) return 'var(--warn)';
  return 'var(--good)';
}

export default function StorageBar({ pct }) {
  const fill = Math.max(0, Math.min(100, pct ?? 0));
  return (
    <div aria-hidden="true" className="bg-bg3 rounded-full h-1.5 overflow-hidden">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${fill}%`, background: fillColor(fill) }}
      />
    </div>
  );
}
