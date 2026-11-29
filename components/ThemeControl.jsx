'use client';
import { useEffect, useState } from 'react';
const modes = ['light', 'dark', 'system'];
function getMode() {
  try {
    const m = localStorage.getItem('dfi-theme');
    return modes.includes(m) ? m : 'system';
  } catch {
    return 'system';
  }
}
export default function ThemeControl({ iconOnly = false }) {
  const [mode, setMode] = useState('system');
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const value = getMode();
      setMode(value);
      document.documentElement.dataset.theme =
        value === 'system' ? (media.matches ? 'dark' : 'light') : value;
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute(
          'content',
          document.documentElement.dataset.theme === 'dark'
            ? '#101113'
            : '#f8f9fa',
        );
    };
    apply();
    media.addEventListener('change', apply);
    window.addEventListener('dfi-theme-change', apply);
    return () => {
      media.removeEventListener('change', apply);
      window.removeEventListener('dfi-theme-change', apply);
    };
  }, []);
  const select = (
    <select
      aria-label="Appearance"
      className={iconOnly ? 'theme-icon-select' : 'theme-select'}
      value={mode}
      onChange={(e) => {
        try {
          localStorage.setItem('dfi-theme', e.target.value);
        } catch {}
        window.dispatchEvent(new Event('dfi-theme-change'));
      }}
    >
      <option value="system">System</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  );
  if (!iconOnly) return select;

  const paths = {
    system: 'M3 4h18v13H3z M12 17v3 M8 20h8',
    light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5 19 19 M19 5l-1.5 1.5 M6.5 17.5 5 19',
    dark: 'M20 15.6A8.5 8.5 0 0 1 8.4 4 8.5 8.5 0 1 0 20 15.6z',
  };
  return (
    <div className="theme-icon" title="Appearance">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={paths[mode]} />
      </svg>
      {select}
    </div>
  );
}
