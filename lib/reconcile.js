function normaliseTitle(title) {
  return typeof title === 'string'
    ? title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
    : '';
}

export function titleKey(title, year) {
  const name = normaliseTitle(title);
  const releaseYear = Number(year);
  return name && Number.isInteger(releaseYear) && releaseYear > 0
    ? name + '|' + releaseYear
    : null;
}

function groupByKey(rows, keyOf) {
  const groups = new Map();
  for (const row of rows) {
    const key = keyOf(row);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return groups;
}

function duplicateGroups(groups) {
  return [...groups.values()].filter((rows) => rows.length > 1).flat();
}

function candidateIndex(rows) {
  return rows.map((row) => {
    const title = row.title || row.name;
    const normalized = normaliseTitle(title);
    return { title, year: row.year || row.releaseInfo || null, normalized, words: new Set(normalized.split(' ')) };
  });
}

function closestCandidate(row, index) {
  const title = normaliseTitle(row.title || row.name);
  if (!title) return null;
  const year = Number(row.year || row.releaseInfo);
  const words = new Set(title.split(' '));
  let best = null;
  let bestScore = 0;
  for (const candidate of index) {
    if (!candidate.normalized) continue;
    let shared = 0;
    for (const word of words) {
      if (candidate.words.has(word)) shared++;
    }
    const similarity = 2 * shared / (words.size + candidate.words.size);
    if (candidate.normalized !== title && (shared < 2 || similarity < 0.6)) continue;
    const otherYear = Number(candidate.year);
    const difference = year && otherYear ? Math.abs(year - otherYear) : Infinity;
    const score = (candidate.normalized === title ? 2 : similarity) + (difference === 0 ? 0.2 : difference === 1 ? 0.1 : 0);
    if (score > bestScore) {
      best = { title: candidate.title, year: candidate.year };
      bestScore = score;
    }
  }
  return best;
}

export function reconcile(catalogue, films) {
  const filmKey = (film) => titleKey(film.title, film.year);
  const catalogueKey = (film) => titleKey(film.name, film.year || film.releaseInfo);
  const inventory = groupByKey(films, filmKey);
  const archive = groupByKey(catalogue, catalogueKey);
  const inventoryTitles = groupByKey(films, (film) => normaliseTitle(film.title));
  const archiveTitles = groupByKey(catalogue, (film) => normaliseTitle(film.name));

  const result = {
    catalogOnly: [],
    databaseOnly: [],
    uncertain: [],
    unknownDatabase: films.filter((film) => !filmKey(film)),
    duplicateInventory: duplicateGroups(inventory),
    duplicateCatalogue: duplicateGroups(archive),
    matched: 0,
  };

  for (const film of catalogue) {
    const key = catalogueKey(film);
    const candidates = inventory.get(key) ?? [];
    if (!key || archive.get(key).length > 1 || candidates.length > 1) {
      result.uncertain.push(film);
    } else if (candidates.length === 1) {
      result.matched++;
    } else if (inventoryTitles.has(normaliseTitle(film.name))) {
      result.uncertain.push(film);
    } else {
      result.catalogOnly.push(film);
    }
  }

  for (const film of films) {
    const key = filmKey(film);
    if (key && !archive.has(key) && !archiveTitles.has(normaliseTitle(film.title))) {
      result.databaseOnly.push(film);
    }
  }
  const inventoryCandidates = candidateIndex(films);
  const archiveCandidates = candidateIndex(catalogue);
  return {
    ...result,
    catalogOnly: result.catalogOnly.map((film) => ({ ...film, suggestion: closestCandidate(film, inventoryCandidates) })),
    uncertain: result.uncertain.map((film) => ({ ...film, suggestion: closestCandidate(film, inventoryCandidates) })),
    databaseOnly: result.databaseOnly.map((film) => ({ ...film, suggestion: closestCandidate(film, archiveCandidates) })),
    unknownDatabase: result.unknownDatabase.map((film) => ({ ...film, suggestion: closestCandidate(film, archiveCandidates) })),
  };
}
