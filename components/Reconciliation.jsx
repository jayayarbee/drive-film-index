'use client';
import { useState } from 'react';
export default function Reconciliation() {
  const [data, setData] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function run() {
    setBusy(true);
    setError('');
    setData(null);
    try {
      const r = await fetch('/api/reconcile', { cache: 'no-store' });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Comparison failed');
      setData(d);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="section-card space-y-4">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h2 className="font-medium">Library reconciliation</h2>
          <p className="text-sm text-muted mt-1">
            Compare the published catalogue against indexed films.
          </p>
        </div>
        <button
          onClick={run}
          disabled={busy}
          className="border border-border rounded-lg px-4 py-2 text-sm disabled:opacity-50"
        >
          {busy ? 'Comparing…' : 'Compare libraries'}
        </button>
      </div>
      <p className="text-xs text-muted">
        Matches use normalised title and release year, not canonical IDs.
        Alternate titles and release years can produce false differences. Review
        all candidates manually; nothing is added or deleted.
      </p>
      {error && (
        <p className="text-danger text-sm" role="alert">
          {error}
        </p>
      )}
      {data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['Catalogue', data.catalogCount],
              ['Database', data.databaseCount],
              ['Catalogue only', data.catalogOnly.length],
              ['Database only', data.databaseOnly.length],
            ].map(([k, v]) => (
              <div key={k} className="border border-border rounded-lg p-3">
                <p className="text-xs text-muted">{k}</p>
                <p className="text-2xl font-medium">{v}</p>
              </div>
            ))}
          </div>
          {[
            ['Catalogue-only candidates', data.catalogOnly, 'Inventory'],
            ['Database-only candidates', data.databaseOnly, 'Catalogue'],
            ['Ambiguous catalogue matches', data.uncertain, 'Inventory'],
            ['Possible inventory duplicates', data.duplicateInventory],
            ['Possible catalogue duplicates', data.duplicateCatalogue],
            ['Database titles without year', data.unknownDatabase, 'Catalogue'],
          ].map(([k, list, comparison]) => (
            <details key={k} className="border border-border rounded-lg p-3">
              <summary className="text-sm cursor-pointer">
                {k} ({list.length})
              </summary>
              <div className="max-h-72 overflow-auto mt-2 divide-y divide-border">
                {list.map((f, i) => (
                  <div key={i} className={`gap-1 py-2 text-sm break-words ${comparison ? 'grid sm:grid-cols-2 sm:gap-3' : ''}`}>
                    <p>{f.title || f.name}{' '}<span className="text-muted">{f.year || f.releaseInfo || '—'}</span></p>
                    {comparison && (
                      <p className="text-xs text-muted">
                        {f.suggestion ? `${comparison} candidate · ${f.suggestion.title} (${f.suggestion.year || '—'})` : 'No close candidate'}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </details>
          ))}
        </>
      )}
    </section>
  );
}
