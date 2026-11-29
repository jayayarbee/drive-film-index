'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function GlobalSearchLink({ onClick }) {
  const active = usePathname() === '/search';

  return (
    <Link
      href="/search"
      aria-label="Search library"
      aria-current={active ? 'page' : undefined}
      aria-keyshortcuts="Control+K Meta+K"
      className={`nav-link global-search-link${active ? ' active' : ''}`}
      onClick={() => {
        onClick?.();
        if (active) document.getElementById('library-search-input')?.focus();
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <path d="M15.5 15.5 21 21 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0" />
      </svg>
      <span>Search library</span>
    </Link>
  );
}
