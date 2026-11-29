function fillColor(pct) {
  if (pct >= 95) return 'var(--danger)';
  if (pct >= 80) return 'var(--warn)';
  return 'var(--good)';
}

export default function StorageBar({ usedGb, freeGb }) {
  const total = Math.max(0, usedGb + freeGb);
  const pct = total > 0 ? Math.max(0, Math.min(100, (usedGb / total) * 100)) : 0;

  return (
    <div className="bg-bg3 rounded-full h-1.5 overflow-hidden">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${pct}%`, background: fillColor(pct) }}
      />
    </div>
  );
}
