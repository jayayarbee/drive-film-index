'use client';

import { useEffect, useState } from 'react';

export default function ArchiveStatus() {
  const [message, setMessage] = useState('Checking synchronisation status…');

  useEffect(() => {
    const controller = new AbortController();
    async function loadStatus() {
      try {
        const response = await fetch('/api/archive', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Status unavailable');
        const { job, total, published } = await response.json();
        const phase = job?.paused ? 'Paused' : {
          scan: 'Scanning',
          build: 'Building catalogue',
          failed: 'Sync failed',
        }[job?.phase] ?? (published ? 'Catalogue published' : 'Awaiting publication');
        setMessage(Number.isInteger(total) && published ? phase + ' · ' + total + ' films' : phase);
      } catch {
        if (!controller.signal.aborted) setMessage('Synchronisation status unavailable.');
      }
    }
    loadStatus();
    return () => controller.abort();
  }, []);

  return <span role="status">{message}</span>;
}
