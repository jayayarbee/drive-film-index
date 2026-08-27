import { profileBadgeStyle } from '@/lib/colors';

export default function AccountBadge({ accountId, size = 'sm' }) {
  if (!accountId) {
    return <span className="font-mono text-xs text-muted-dim">unassigned</span>;
  }
  const profile = accountId[0]?.toUpperCase();
  const sizeClasses = size === 'sm' ? 'text-xs px-1.5 py-0.5' : 'text-sm px-2 py-1';

  return (
    <span
      className={`font-mono font-medium rounded ${sizeClasses}`}
      style={profileBadgeStyle(profile)}
    >
      {accountId}
    </span>
  );
}
