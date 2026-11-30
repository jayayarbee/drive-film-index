'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { FAMILY_COLORS, languageFamily } from '@/lib/languages';
import { profileColor } from '@/lib/colors';

const percentage = new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 });
const profileLabel = (profile) => profile ? `Profile ${profile}` : 'Unassigned';
const segmentColor = (profile) => profile ? profileColor(profile) : 'var(--muted)';

export default function LangChart({ films }) {
  const [byProfile, setByProfile] = useState(false);
  const { languages, profiles, families } = useMemo(() => {
    const counts = new Map();
    const profiles = new Set();
    for (const film of films) {
      const language = film.language || null;
      const profile = film.accounts?.profile || null;
      profiles.add(profile);
      if (!counts.has(language)) counts.set(language, { total: 0, profiles: new Map() });
      const entry = counts.get(language);
      entry.total++;
      entry.profiles.set(profile, (entry.profiles.get(profile) ?? 0) + 1);
    }
    const languages = [...counts].sort(([a, left], [b, right]) => right.total - left.total || (a ?? 'Unknown').localeCompare(b ?? 'Unknown'));
    return {
      languages,
      profiles: [...profiles].sort((a, b) => (a ?? '').localeCompare(b ?? '')),
      families: [...new Set(languages.map(([language]) => languageFamily(language)))],
    };
  }, [films]);

  const max = languages[0]?.[1].total ?? 1;
  const legend = byProfile ? profiles.map((profile) => [profileLabel(profile), segmentColor(profile)])
    : families.map((family) => [family, FAMILY_COLORS[family]]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <ul aria-label={byProfile ? 'Profile legend' : 'Language family legend'} className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
          {legend.map(([label, color]) => (
            <li key={label} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: color }} />
              {label}
            </li>
          ))}
        </ul>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={byProfile} onChange={(event) => setByProfile(event.target.checked)} className="accent-[var(--accent)]" />
          Breakdown by profile
        </label>
      </div>
      <ul className="overflow-hidden rounded-xl border border-border bg-bg2 divide-y divide-border">
        {languages.map(([language, data]) => {
          const label = language ?? 'Unknown';
          const segments = profiles.filter((profile) => data.profiles.has(profile));
          const content = (
            <>
              <span className="min-w-0 break-words font-medium">{label}</span>
              <span className="justify-self-end whitespace-nowrap text-xs tabular-nums text-muted sm:order-3">
                {data.total} · {percentage.format(data.total / films.length)}
              </span>
              <span aria-hidden="true" className="col-span-2 flex h-2.5 overflow-hidden rounded-full bg-bg3 sm:col-span-1">
                {byProfile ? segments.map((profile) => (
                  <span key={profile ?? ''} style={{ width: `${data.profiles.get(profile) / max * 100}%`, background: segmentColor(profile) }} />
                )) : (
                  <span className="rounded-full" style={{ width: `${data.total / max * 100}%`, background: FAMILY_COLORS[languageFamily(language)] }} />
                )}
              </span>
            </>
          );
          const rowClass = `grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 pt-3 text-sm ${byProfile
            ? 'pb-2 sm:grid-cols-[minmax(7rem,1fr)_minmax(0,3fr)_minmax(7rem,1fr)]'
            : 'pb-3 sm:grid-cols-[minmax(7rem,1fr)_minmax(0,3fr)_6rem]'}`;
          return (
            <li key={language ?? ''}>
              {language ? (
                <Link href={{ pathname: '/films', query: { language } }} prefetch={false} className={`${rowClass} hover:bg-bg3 focus-visible:outline-2 focus-visible:-outline-offset-2`}>
                  {content}
                </Link>
              ) : <div className={rowClass}>{content}</div>}
              {byProfile && (
                <details className="px-4 pb-1 text-center text-xs text-muted">
                  <summary aria-label={`Profile counts for ${label}`} className="mx-auto min-h-11 w-fit cursor-pointer px-2 py-3.5 hover:text-text sm:min-h-8 sm:py-2">Profile counts</summary>
                  <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 pb-2">
                    {segments.map((profile) => <li key={profile ?? ''}>{profileLabel(profile)} · {data.profiles.get(profile)}</li>)}
                  </ul>
                </details>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
