import { lastEpisodeNumber, parseEpisodeInfo } from './episodes.js';

// One week's additions per series, ending at that series' latest addition.
const SERIES_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

function groupKey(row) {
  return row.series_id == null ? `row:${row.id}` : `series:${row.series_id}`;
}

function describeEpisode(row) {
  const info = row.episode_info?.trim() || '';
  const season = row.season_number || Number(info.match(/^S(\d+)/i)?.[1]) || null;
  const first = Number(info.match(/^(?:S\d{2})?E?(\d{1,4})(?=\s*[-–]|$)/i)?.[1]);
  const last = lastEpisodeNumber(info);
  return {
    id: row.id,
    accountId: row.account_id,
    season,
    first: first || null,
    count: first && last ? last - first + 1 : 0,
    label: parseEpisodeInfo(info).label,
  };
}

function describeSeries(entry) {
  const groups = new Map();
  for (const episode of entry.episodes.sort((a, b) =>
    (a.season ?? Infinity) - (b.season ?? Infinity) ||
    (a.first ?? Infinity) - (b.first ?? Infinity)
  )) {
    if (!groups.has(episode.season)) groups.set(episode.season, []);
    groups.get(episode.season).push(episode);
  }
  const countIsKnown = entry.episodes.every((episode) => episode.count > 0);
  return {
    ...entry,
    accountIds: [...new Set(entry.episodes.map((episode) => episode.accountId))].sort(),
    episodeCount: countIsKnown ? entry.episodes.reduce((count, episode) => count + episode.count, 0) : null,
    seasons: [...groups].map(([number, episodes]) => ({ number, episodes })),
  };
}

export async function readRecentAdditions(makeQuery, limit = 10, pageSize = 100) {
  const entries = new Map();
  let oldestCutoff = Infinity;
  let done = false;
  for (let start = 0; !done; start += pageSize) {
    const { data, error } = await makeQuery().range(start, start + pageSize - 1);
    if (error) throw new Error(error.message);
    const rows = data ?? [];
    for (const row of rows) {
      const timestamp = Date.parse(row.created_at);
      if (entries.size >= limit && (!Number.isFinite(timestamp) || timestamp < oldestCutoff)) {
        done = true;
        break;
      }

      const key = groupKey(row);
      const existing = entries.get(key);
      if (existing) {
        if (existing.kind === 'series' && timestamp >= existing.cutoff) {
          existing.episodes.push(describeEpisode(row));
        }
        continue;
      }
      if (entries.size >= limit) continue;

      if (row.series_id == null) {
        entries.set(key, { kind: 'film', key, ...row });
      } else {
        const cutoff = timestamp - SERIES_WINDOW_MS;
        if (Number.isFinite(cutoff)) oldestCutoff = Math.min(oldestCutoff, cutoff);
        entries.set(key, {
          kind: 'series',
          key,
          title: row.series?.name || row.series_name || row.title,
          year: row.series?.year,
          poster_path: row.series?.poster_path,
          cutoff,
          episodes: [describeEpisode(row)],
        });
      }
    }
    if (!rows.length || rows.length < pageSize) break;
  }
  return [...entries.values()].map((entry) => entry.kind === 'series' ? describeSeries(entry) : entry);
}
