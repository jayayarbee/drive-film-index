'use client';

import { useEffect, useState } from 'react';

const paths = {
  light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5 19 19 M19 5l-1.5 1.5 M6.5 17.5 5 19',
  dark: 'M20 15.6A8.5 8.5 0 0 1 8.4 4 8.5 8.5 0 1 0 20 15.6z',
};

export default function ThemeControl() {
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    const sync = () => setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
    sync();
    window.addEventListener('dfi-theme-change', sync);
    return () => window.removeEventListener('dfi-theme-change', sync);
  }, []);

  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  const label = `Switch to ${nextTheme} theme`;

  function toggleTheme() {
    document.documentElement.dataset.theme = nextTheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', nextTheme === 'light' ? '#f8f9fa' : '#141416');
    try {
      localStorage.setItem('dfi-theme', nextTheme);
    } catch {
      // Keep the selected theme for this page even when storage is unavailable.
    }
    window.dispatchEvent(new Event('dfi-theme-change'));
  }

  return (
    <button type="button" className="theme-icon" title={label} aria-label={label} onClick={toggleTheme}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={paths[theme]} />
      </svg>
    </button>
  );
}
