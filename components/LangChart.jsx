'use client';

import { useMemo, useState } from 'react';
import { languageFamily, languageFamilyColor, FAMILY_COLORS } from '@/lib/languages';
import { profileColor } from '@/lib/colors';

export default function LangChart({ films, profiles }) {
  const [byProfile, setByProfile] = useState(false);

  const counts = useMemo(() => {
    const map = {};
    for (const f of films) {
      const lang = f.language || 'Unknown';
      if (!map[lang]) map[lang] = { total: 0, byProfile: {} };
      map[lang].total += 1;
      const p = f.accounts?.profile || '—';
      map[lang].byProfile[p] = (map[lang].byProfile[p] || 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1].total - a[1].total);
  }, [films]);

  const max = counts.length ? counts[0][1].total : 1;
  const families = [...new Set(counts.map(([lang]) => languageFamily(lang)))];

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-4 flex-wrap">
          {families.map((fam) => (
            <span key={fam} className="flex items-center gap-1.5 text-xs text-muted">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ background: FAMILY_COLORS[fam] }}
              />
              {fam}
            </span>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
          <input
            type="checkbox"
            checked={byProfile}
            onChange={(e) => setByProfile(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          Breakdown by profile
        </label>
      </div>

      <div className="flex flex-col gap-2.5">
        {counts.map(([lang, data]) => (
          <div key={lang} className="flex items-center gap-3">
            <span className="w-28 text-sm text-muted text-right shrink-0">{lang}</span>
            <div className="flex-1 bg-bg3 rounded h-5 overflow-hidden flex">
              {byProfile ? (
                Object.entries(data.byProfile).map(([profile, n]) => (
                  <div
                    key={profile}
                    style={{
                      width: `${(n / max) * 100}%`,
                      background: profile === '—' ? '#555' : profileColor(profile),
                    }}
                    title={`${profile}: ${n}`}
                  />
                ))
              ) : (
                <div
                  className="h-full rounded"
                  style={{
                    width: `${(data.total / max) * 100}%`,
                    background: languageFamilyColor(lang),
                  }}
                />
              )}
            </div>
            <span className="font-mono text-xs text-text w-8 shrink-0">{data.total}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
