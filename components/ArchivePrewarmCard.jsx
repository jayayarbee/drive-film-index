'use client';

import { useState, useRef } from 'react';

const BASE = 'https://letterboxd-strem.adamschmidt134.workers.dev';

export default function ArchivePrewarmCard({ defaultExpanded = false }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Ready');
  const [pct, setPct] = useState(0);
  const [log, setLog] = useState([]);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const logEndRef = useRef(null);

  function addLog(msg) {
    setLog((l) => [...l, msg]);
    requestAnimationFrame(() => logEndRef.current?.scrollIntoView({ block: 'nearest' }));
  }

  async function clearCache() {
    setBusy(true);
    setLog([]);
    setPct(0);
    setStatus('Clearing KV cache…');
    try {
      const res = await fetch(`${BASE}/clear`);
      const data = await res.json();
      addLog(`✓ Cleared ${data.cleared} keys from KV`);
      setStatus(`Cache cleared — ${data.cleared} keys removed`);
      setPct(100);
      setTimeout(() => setPct(0), 1000);
    } catch (e) {
      addLog(`✗ Error: ${e.message}`);
      setStatus('Error clearing cache');
    }
    setBusy(false);
  }

  async function startPrewarm() {
    setBusy(true);
    setLog([]);
    setPct(0);
    setStatus('Fetching film count…');

    try {
      const debugRes = await fetch(`${BASE}/debug`);
      const debugData = await debugRes.json();
      const total = debugData.total || 0;
      const pages = Math.ceil(total / 20);

      addLog(`Total films: ${total} — ${pages} pages`);
      setStatus(`Prewarming ${pages} pages…`);

      let totalResolved = 0;

      for (let i = 0; i < pages; i++) {
        try {
          const res = await fetch(`${BASE}/prewarm/${i}`);
          const data = await res.json();
          totalResolved += data.resolved || 0;
          const p = Math.round(((i + 1) / pages) * 100);
          setPct(p);
          setStatus(`Page ${i + 1}/${pages} — ${totalResolved} films cached`);
          addLog(`✓ Page ${i + 1} — ${data.resolved}/${data.total} resolved`);
        } catch (e) {
          addLog(`✗ Page ${i + 1} — ${e.message}`);
        }
      }

      setStatus(`Done — ${totalResolved}/${total} films cached`);
      addLog('✅ Complete');
    } catch (e) {
      addLog(`✗ Error: ${e.message}`);
      setStatus('Error during prewarm');
    }

    setBusy(false);
  }

  return (
    <div className="bg-bg2 border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-bg3 transition-colors"
      >
        <span className="font-display font-bold text-base flex-1">Archive cache</span>
        <span className="font-mono text-xs text-muted whitespace-nowrap">{status}</span>
        <span className="text-muted text-xs">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="border-t border-border p-4 flex flex-col gap-3">
          <p className="text-xs text-muted-dim">letterboxd-strem.adamschmidt134.workers.dev</p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={startPrewarm}
              disabled={busy}
              className="flex-1 bg-accent text-bg font-medium text-sm rounded-md py-2 hover:bg-[#f0d88a] transition-colors disabled:opacity-40"
            >
              ▶ Prewarm
            </button>
            <button
              type="button"
              onClick={clearCache}
              disabled={busy}
              className="px-4 rounded-md border border-border text-sm text-muted hover:text-text hover:border-border-hover transition-colors disabled:opacity-40"
            >
              🗑 Clear cache
            </button>
          </div>

          <div className="h-1.5 bg-bg3 rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          {log.length > 0 && (
            <div className="bg-bg border border-border rounded-md p-3 font-mono text-xs text-good h-36 overflow-y-auto leading-relaxed">
              {log.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
              <div ref={logEndRef} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
