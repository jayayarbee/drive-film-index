'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import AddFilmForm from './AddFilmForm';
import AddSeriesForm from './AddSeriesForm';
import AddAccountForm from './AddAccountForm';
import { XIcon } from './icons';

const OPTIONS = [
  { id: 'film', label: 'Add Film' },
  { id: 'series', label: 'Add Series' },
  { id: 'account', label: 'Add Account' },
];

export default function QuickAddButton({ accounts = [] }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeForm, setActiveForm] = useState(null); // 'film' | 'series' | 'account' | null
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  function openForm(id) {
    setActiveForm(id);
    setMenuOpen(false);
  }

  function closeForm() {
    setActiveForm(null);
  }

  function handleAdded() {
    router.refresh();
  }

  const activeOption = OPTIONS.find((o) => o.id === activeForm);

  return (
    <>
      {/* Floating action button, fixed bottom-right, respects iOS safe area */}
      <div
        ref={menuRef}
        className="quick-add fixed z-40 flex flex-col items-end gap-2"
        style={{
          right: 'max(1rem, env(safe-area-inset-right))',
          bottom: 'calc(1.25rem + env(safe-area-inset-bottom))',
        }}
      >
        {menuOpen && (
          <div className="flex flex-col gap-1 bg-bg2 border border-border rounded-lg shadow-lg overflow-hidden mb-1 min-w-[10rem]">
            {OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => openForm(opt.id)}
                className="text-left px-4 py-2.5 text-sm hover:bg-bg3 transition-colors whitespace-nowrap"
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Quick add"
          aria-expanded={menuOpen}
          className={`w-14 h-14 rounded-full bg-accent text-bg shadow-lg flex items-center justify-center text-2xl leading-none font-medium transition-transform hover:opacity-85 active:scale-95 ${
            menuOpen ? 'rotate-45' : ''
          }`}
          style={{ transition: 'transform 0.15s ease, background-color 0.15s ease' }}
        >
          +
        </button>
      </div>

      {/* Add-form modal, reuses the same forms as /manage */}
      {activeForm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={closeForm}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-bg2 border border-border rounded-lg p-4 w-full max-w-md max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-lg">{activeOption?.label}</h3>
              <button
                onClick={closeForm}
                aria-label="Close"
                className="p-1.5 rounded-md text-muted hover:text-text hover:bg-bg3 transition-colors"
              >
                <XIcon size={16} />
              </button>
            </div>

            {activeForm === 'film' && (
              <AddFilmForm accounts={accounts} onAdded={handleAdded} />
            )}
            {activeForm === 'series' && (
              <AddSeriesForm accounts={accounts} onAdded={handleAdded} />
            )}
            {activeForm === 'account' && <AddAccountForm onAdded={handleAdded} />}
          </div>
        </div>
      )}
    </>
  );
}
