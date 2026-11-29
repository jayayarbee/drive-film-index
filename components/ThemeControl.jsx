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
export default function ThemeControl() {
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
  return (
    <select
      aria-label="Appearance"
      className="theme-select"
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
}
