import { accountStorage } from './storage.js';
import { seriesLanguages } from './languages.js';

const mediaColumns = [
  'id', 'title', 'year', 'language', 'genre', 'letterboxd_url', 'poster_path',
  'is_series', 'series_id', 'series_name', 'season_number', 'episode_info',
  'account_id', 'created_at',
];

function csvCell(value) {
  if (value == null) return '';
  if (typeof value !== 'string') return String(value);
  // Quoting alone does not stop spreadsheet apps from running formulas.
  const safe = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function libraryCsv(columns, rows) {
  return '\uFEFF' + [columns.join(','), ...rows.map((row) =>
    columns.map((column) => csvCell(row[column])).join(',')),
  ].join('\r\n') + '\r\n';
}

export function libraryExports({ films, series, accounts }) {
  const isEpisode = (row) => row.is_series || row.series_id != null;
  return [
    { name: 'Films', file: 'films', columns: mediaColumns, rows: films.filter((row) => !isEpisode(row)) },
    {
      name: 'Series', file: 'series',
      columns: ['id', 'name', 'year', 'language', 'episode_languages', 'genre', 'letterboxd_url', 'poster_path', 'created_at'],
      rows: series.map((row) => ({ ...row, episode_languages: seriesLanguages(row.episodes ?? []).join(', ') })),
    },
    { name: 'Episodes', file: 'episodes', columns: mediaColumns, rows: films.filter(isEpisode) },
    {
      name: 'Storage accounts', file: 'storage-accounts',
      columns: ['id', 'profile', 'email', 'two_fa', 'used_gb', 'free_gb', 'capacity_gb', 'calculated_free_gb', 'utilisation_pct', 'created_at'],
      rows: accounts.map((row) => {
        const { capacity, free, pct } = accountStorage(row.used_gb);
        return { ...row, capacity_gb: capacity, calculated_free_gb: free, utilisation_pct: pct === null ? null : Number(pct.toFixed(1)) };
      }),
    },
  ];
}
