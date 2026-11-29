'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import EditSeriesPanel from './EditSeriesPanel';
import SeriesCard from './SeriesCard';
import { XIcon } from './icons';

export default function SeriesDetailPanel({ series, accounts, onClose, onChanged }) {
  const [editing, setEditing] = useState(false);
  const closeButton = useRef(null);

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="series-detail-title"
      className="bg-bg2 border border-border rounded-xl p-4 space-y-4"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
    >
      <div className="flex items-start justify-between gap-3">
        {series.poster_path && (
          <Image
            src={`https://image.tmdb.org/t/p/w185${series.poster_path}`}
            alt=""
            width={80}
            height={120}
            unoptimized
            className="w-16 shrink-0 rounded-md"
          />
        )}
        <div className="min-w-0 flex-1">
          <h2 id="series-detail-title" className="font-display text-xl font-bold">{series.name}</h2>
          {(series.year || series.languages.length > 0) && (
            <p className="text-sm text-muted">{[series.year, ...series.languages].filter(Boolean).join(' · ')}</p>
          )}
          <button
            type="button"
            aria-expanded={editing}
            onClick={() => setEditing((value) => !value)}
            className="mt-2 rounded-md border border-border px-3 py-2 text-sm hover:bg-bg3"
          >
            {editing ? 'Back to details' : 'Edit series'}
          </button>
        </div>
        <button ref={closeButton} type="button" onClick={onClose} aria-label="Close series details" className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-bg3">
          <XIcon size={18} />
        </button>
      </div>
      {editing ? (
        <EditSeriesPanel
          initialSeries={series}
          accounts={accounts}
          onChanged={({ resetEditor } = {}) => {
            if (resetEditor) setEditing(false);
            onChanged();
          }}
        />
      ) : (
        <SeriesCard series={series} />
      )}
    </section>
  );
}
