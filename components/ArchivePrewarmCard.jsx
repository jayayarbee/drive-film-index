'use client';
import { useEffect, useRef, useState } from 'react';
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const isActive = (job) => ['scan', 'build'].includes(job?.phase);
async function api(action = 'status', method = 'GET') {
  const r = await fetch(`/api/archive?action=${action}`, {
    method,
    cache: 'no-store',
  });
  let d;
  try {
    d = await r.json();
  } catch {
    throw new Error(
      'Invalid server response; sign in again if your session expired.',
    );
  }
  if (!r.ok || d.error) throw Object.assign(new Error(d.error || `HTTP ${r.status}`), { code: d.code });
  return d;
}
export default function ArchivePrewarmCard() {
  const [status, setStatus] = useState(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [logs, setLogs] = useState([]);
  const running = useRef(false),
    mounted = useRef(false);
  function log(s) {
    if (mounted.current)
      setLogs((old) =>
        [`${new Date().toLocaleTimeString()}  ${s}`, ...old].slice(0, 25),
      );
  }
  async function refresh() {
    try {
      const data = await api();
      if (mounted.current) setStatus(data);
      return data;
    } catch (e) {
      if (mounted.current) setMessage(e.message);
      return null;
    }
  }
  useEffect(() => {
    mounted.current = true;
    const initial = setTimeout(refresh, 0);
    const timer = setInterval(() => {
      if (!running.current) refresh();
    }, 30000);
    return () => {
      mounted.current = false;
      running.current = false;
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, []);
  async function sync() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setMessage('');
    try {
      let job = status?.job;
      if (!isActive(job)) {
        try {
          job = await api('sync', 'POST');
        } catch (error) {
          if (error.code !== 'sync_active') throw error;
          job = (await refresh())?.job;
          if (!isActive(job)) throw error;
        }
      }
      log(isActive(status?.job) ? 'Resuming sync batches' : `Sync ${job.phase || 'started'}`);
      let staleReads = 0;
      while (
        running.current &&
        mounted.current &&
        !job.paused &&
        isActive(job)
      ) {
        await delay(staleReads ? 5000 : 3500);
        if (!running.current || !mounted.current) break;
        try {
          const next = await api('step', 'POST');
          if (next.idle) throw Object.assign(new Error('No active batch was found.'), { code: 'sync_inactive' });
          job = next;
          staleReads = 0;
        } catch (error) {
          if (error.code !== 'sync_inactive') throw error;
          const current = (await refresh())?.job;
          if (current?.paused) throw new Error('Synchronisation is paused.');
          if (current?.phase === 'failed' && current.started === job.started) {
            throw new Error(current.lastError || 'Sync failed; previous catalogue retained.');
          }
          if (current?.phase === 'done' && current.started && current.started === job.started) {
            log('Sync completed');
            break;
          }
          if (++staleReads >= 12) throw new Error('Archive status did not settle. Refresh to check the job, then resume if it is still active.');
          if (staleReads === 1) log('Waiting for the Worker to confirm the active job');
          continue;
        }
        log(job.phase === 'done'
          ? 'Sync completed'
          : `${job.phase}: ${job.processed ?? 0}/${job.total ?? job.scanned ?? 0} processed`);
        await refresh();
        if (job.paused) {
          setMessage(job.reason || 'Paused until the quota resets.');
          break;
        }
        if (job.phase === 'failed') {
          setMessage(
            job.lastError || 'Sync failed; previous catalogue retained.',
          );
          break;
        }
      }
    } catch (e) {
      setMessage(e.message);
      log(e.message);
    } finally {
      running.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  const j = status?.job,
    total = j?.total ?? j?.scanned ?? 0,
    percent =
      total && j?.phase !== 'scan'
        ? Math.min(100, ((j.processed || 0) / total) * 100)
        : 0,
    writes = j?.syncWrites ?? 0,
    budget = j?.syncWriteBudget ?? 750;
  return (
    <div className="space-y-4">
      <div className="metric-grid">
        {[
          ['Published films', status?.total ?? '—'],
          ['Phase', j?.paused ? 'Paused' : j?.phase || (status ? 'Idle' : '—')],
          ['Missing', j?.missing?.length ?? '—'],
          ['Errors', j?.errors ?? '—'],
        ].map(([k, v]) => (
          <div className="metric" key={k}>
            <div className="metric-label">{k}</div>
            <div className="metric-value text-2xl capitalize mt-2">{v}</div>
          </div>
        ))}
      </div>
      <section className="section-card space-y-4">
        <div className="flex justify-between flex-wrap gap-2">
          <h2 className="font-medium">Synchronisation</h2>
          <span className="text-xs text-muted">Daily · 05:30 IST</span>
        </div>
        <p className="text-sm text-muted">
          Last successful sync:{' '}
          {status?.lastSuccess
            ? new Date(status.lastSuccess).toLocaleString()
            : 'Not reported'}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          <div>
            <p className="text-xs text-muted">Films scanned</p>
            <p className="font-medium">{j?.scanned ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Last additions</p>
            <p className="font-medium">{status?.last?.added ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Last removals</p>
            <p className="font-medium">{status?.last?.removed ?? '—'}</p>
          </div>
        </div>
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span>Build progress</span>
            <span>
              {j?.processed ?? 0} / {total || '—'}
            </span>
          </div>
          <progress max="100" value={percent} className="w-full h-2" />
        </div>
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span>Daily sync write budget</span>
            <span>
              {writes} / {budget}
            </span>
          </div>
          <progress
            max={budget}
            value={Math.min(budget, writes)}
            className="w-full h-2"
          />
          <p className="text-xs text-muted mt-2">
            Internal Worker estimate, not account-wide usage. Routine cache
            deletion is disabled in this manager.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={sync}
            disabled={
              busy ||
              !status ||
              j?.paused
            }
            className="bg-accent text-bg rounded-lg px-4 py-3 text-sm disabled:opacity-50"
          >
            {busy ? 'Syncing…' : isActive(j) ? 'Resume sync' : 'Sync now'}
          </button>
          <button
            onClick={refresh}
            className="border border-border rounded-lg px-4 py-3 text-sm"
          >
            Refresh
          </button>
          {busy && (
            <button
              onClick={() => {
                running.current = false;
              }}
              className="border border-border rounded-lg px-4 py-3 text-sm"
            >
              Stop manual batches
            </button>
          )}
        </div>
        {message && (
          <p role="status" className="text-sm text-warn break-words">
            {message}
          </p>
        )}
        {j?.lastError && (
          <p className="text-sm text-danger break-words">{j.lastError}</p>
        )}
        {j?.missing?.length > 0 && (
          <details className="border border-border rounded-lg p-3">
            <summary className="text-sm">
              Unresolved films ({j.missing.length})
            </summary>
            <div className="max-h-40 overflow-auto mt-2">
              {j.missing.map((slug) => (
                <p key={slug} className="text-xs text-muted break-words py-1">
                  {slug}
                </p>
              ))}
            </div>
          </details>
        )}
      </section>
      <section className="section-card">
        <h2 className="font-medium mb-3">Activity</h2>
        {logs.length ? (
          <div
            className="max-h-48 overflow-y-auto space-y-2 font-mono text-xs text-muted break-words"
            aria-live="polite"
          >
            {logs.map((x, i) => (
              <p key={i}>{x}</p>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">
            Manual sync activity appears here. Scheduled progress is shown
            above.
          </p>
        )}
      </section>
    </div>
  );
}
