export default function StatCard({ label, value }) {
  return (
    <div className="bg-bg2 border border-border rounded-lg px-5 py-4">
      <div className="font-display text-3xl font-bold text-accent leading-none">{value}</div>
      <div className="text-xs uppercase tracking-wider text-muted mt-2">{label}</div>
    </div>
  );
}
