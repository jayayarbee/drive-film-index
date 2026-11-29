// Stable ordering is supplied by callers. Avoid Supabase's default 1,000-row cap.
export async function readAll(makeQuery, size = 500) {
  const rows = [];
  for (let start = 0; ; start += size) {
    const { data, error } = await makeQuery().range(start, start + size - 1);
    if (error) throw new Error(error.message);
    const batch = data || [];
    rows.push(...batch);
    if (batch.length < size) return rows;
  }
}
