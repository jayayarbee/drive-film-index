'use client';

import { useState } from 'react';

const MANIFESTS = [
  {
    label: 'Archive manifest',
    url: 'https://letterboxd-strem.adamschmidt134.workers.dev/manifest.json',
  },
  {
    label: 'GDrive manifest',
    url: 'https://stremio-gdrive.bluraycinema-kl.workers.dev/manifest.json',
  },
];

export default function CatalogManifests() {
  const [copiedIdx, setCopiedIdx] = useState(null);

  async function copyURL(url, idx) {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      fallbackCopy(url);
    }
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx((v) => (v === idx ? null : v)), 2000);
  }

  return (
    <div className="flex flex-col gap-4 max-w-xl">
      <p className="text-sm text-muted">
        Stremio addon manifest URLs for this library. Copy and paste into Stremio&apos;s
        &ldquo;Add addon by URL&rdquo; field.
      </p>
      <div className="flex flex-col gap-2">
        {MANIFESTS.map((m, idx) => (
          <div
            key={m.url}
            className="flex items-center gap-3 bg-bg2 border border-border rounded-lg px-4 py-3"
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{m.label}</p>
              <p className="text-xs text-muted-dim font-mono truncate">{m.url}</p>
            </div>
            <button
              type="button"
              onClick={() => copyURL(m.url, idx)}
              className="shrink-0 text-xs px-3 py-2 rounded-md border border-border text-muted hover:text-text hover:border-border-hover transition-colors"
            >
              {copiedIdx === idx ? '✓ Copied' : '⎘ Copy'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}
