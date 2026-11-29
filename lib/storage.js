export const ACCOUNT_CAPACITY = 15;
export function validUsed(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= ACCOUNT_CAPACITY;
}
export function freeSpace(used) {
  return Math.max(0, Math.round((ACCOUNT_CAPACITY - Number(used)) * 100) / 100);
}
export function accountStorage(value) {
  const capacity = ACCOUNT_CAPACITY;
  const used = typeof value === 'number' || (typeof value === 'string' && value.trim())
    ? Number(value)
    : NaN;
  if (!Number.isFinite(used) || used < 0) {
    return { capacity, used: null, free: null, pct: null };
  }
  return { capacity, used, free: freeSpace(used), pct: (used / capacity) * 100 };
}
export function storageTotals(accounts) {
  const used = accounts.reduce((n, a) => n + (Number(a.used_gb) || 0), 0),
    capacity = accounts.length * ACCOUNT_CAPACITY;
  return {
    used,
    capacity,
    free: Math.max(0, capacity - used),
    pct: capacity ? (used / capacity) * 100 : 0,
  };
}
