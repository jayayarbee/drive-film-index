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
  return result;
}
