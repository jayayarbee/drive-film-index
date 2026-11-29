// Parses the free-text `episode_info` field into a structured, human-readable
// description. The data has accumulated four distinct shapes over time:
//
//   "S01E02"      -> single episode, this account has just that one episode
//   "E07"         -> single episode, no season prefix
//   "E01-E02"     -> range of episodes, all in this one account
//   "E12-24"      -> range, shorthand (no leading "E" on the second number)
//   "S01" / null / "Series" -> the whole season/series lives in this account
//
// Returns { kind: 'single' | 'range' | 'whole', label } where `label` is
// ready to render directly.

export function parseEpisodeInfo(episodeInfo) {
  const raw = (episodeInfo || '').trim();

  if (!raw || raw.toLowerCase() === 'series') {
    return { kind: 'whole', label: 'Whole season' };
  }

  // Range: E01-E02, E12-24, S01E01-S01E05, etc. Two numbers separated by a dash.
  const rangeMatch = raw.match(/^(S\d{2})?E?(\d{1,4})\s*-\s*(?:S\d{2})?E?(\d{1,4})$/i);
  if (rangeMatch) {
    const [, season, from, to] = rangeMatch;
    const seasonLabel = season ? `${season.toUpperCase()} ` : '';
    return {
      kind: 'range',
      label: `${seasonLabel}Episodes ${from}–${to}`,
    };
  }

  // Whole season marker: just "S01", "S02", etc, no episode number.
  const seasonOnlyMatch = raw.match(/^S(\d{2})$/i);
  if (seasonOnlyMatch) {
    return { kind: 'whole', label: `Whole season ${seasonOnlyMatch[1]}` };
  }

  // Single episode: S01E02, or E07 alone.
  const singleMatch = raw.match(/^(S\d{2})?E(\d{1,4})$/i);
  if (singleMatch) {
    const [, season, ep] = singleMatch;
    return {
      kind: 'single',
      label: season ? `${season.toUpperCase()}E${ep.padStart(2, '0')}` : `Episode ${ep}`,
    };
  }

  // Fallback: show the raw text as-is rather than hiding it.
  return { kind: 'single', label: raw };
}

// Highest number represented by a single episode or range, including shorthand E12-24.
export function lastEpisodeNumber(info){const raw=String(info||'').trim();const range=raw.match(/^(?:S\d{2})?E?(\d{1,4})\s*[-–]\s*(?:S\d{2})?E?(\d{1,4})$/i);if(range)return Math.max(Number(range[1]),Number(range[2]));const single=raw.match(/^(?:S\d{2})?E(\d{1,4})$/i);return single?Number(single[1]):0;}
