export function normalizeSearchText(value) {
  return value.trim().toLowerCase();
}

export function filterLibraryTitles(entries, query) {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];

  const terms = normalized.split(/\s+/);
  return entries.filter(({ title, year }) => {
    const text = normalizeSearchText(`${title} ${year ?? ''}`);
    return terms.every((term) => text.includes(term));
  });
}
