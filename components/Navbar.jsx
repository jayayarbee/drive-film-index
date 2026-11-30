'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';
import ThemeControl from './ThemeControl';
import BrandMark from './BrandMark';
import GlobalSearchLink from './GlobalSearchLink';
const items = [
  ['/', 'Overview', 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
  [
    '/films',
    'Library',
    'M3 4h18v16H3z M7 4v16 M17 4v16 M3 9h4 M3 15h4 M17 9h4 M17 15h4',
  ],
  ['/storage', 'Storage', 'M3 5h18v14H3z M3 14h18 M7 17h1'],
  ['/archive', 'Archive', 'M4 7h16v14H4z M3 3h18v4H3z M9 11h6'],
  [
    '/languages',
    'Languages',
    'M3 5h12 M9 3v2 M5 5c0 6 4 9 9 11 M13 5c0 6-4 9-9 11 M14 21l4-10 4 10 M16 18h4',
  ],
  ['/manage', 'Manage', 'M12 3v18 M3 12h18'],
];
const mobileItems = items.slice(0, 4);
const moreItems = items.slice(4);
function Glyph({ path }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
export default function Navbar() {
  const pathname = usePathname(),
    router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    function openSearch(event) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
        !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      if (event.repeat) return;
      setMore(false);
      if (pathname === '/search') document.getElementById('library-search-input')?.focus();
      else router.push('/search');
    }

    window.addEventListener('keydown', openSearch);
    return () => window.removeEventListener('keydown', openSearch);
  }, [pathname, router]);
  async function signOut() {
    const { error } = await createClient().auth.signOut();
    if (error) {
      setError(error.message);
      return;
    }
    router.replace('/login');
    router.refresh();
  }
  const nav = ([href, label, icon]) => {
    const active = pathname === href || (href === '/films' && pathname === '/series');
    return (
      <Link
        key={href}
        href={href}
        aria-label={label}
        title={label}
        aria-current={active ? 'page' : undefined}
        onClick={() => setMore(false)}
        className={`nav-link${active ? ' active' : ''}`}
      >
        <Glyph path={icon} />
        <span>{label}</span>
      </Link>
    );
  };
  return (
    <>
      <aside className="desktop-nav" data-collapsed={collapsed}>
        <Link href="/" className="brand" aria-label="Drive Media Index home">
          <BrandMark />
          <span className="nav-brand-name">Drive Media Index</span>
        </Link>
        {items.map(nav)}
        <div className="nav-bottom">
          <button
            type="button"
            className="nav-link"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          >
            <Glyph path={collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} />
            <span>Collapse</span>
          </button>
          <button
            className="nav-link"
            aria-label="Sign out"
            title="Sign out"
            onClick={signOut}
          >
            <Glyph path="M10 4H4v16h6 M10 12h11 M17 8l4 4-4 4" />
            <span>Sign out</span>
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      </aside>
      <header className="mobile-header">
        <Link href="/" className="brand" aria-label="Drive Media Index home">
          <BrandMark />
          <span>Drive Media Index</span>
        </Link>
        <div className="mobile-header-actions">
          <ThemeControl />
          <GlobalSearchLink onClick={() => setMore(false)} />
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {mobileItems.map(nav)}
        <button
          className={`nav-link${moreItems.some(([href]) => href === pathname) ? ' active' : ''}`}
          aria-expanded={more}
          onClick={() => setMore(!more)}
        >
          <Glyph path="M4 6h16 M4 12h16 M4 18h16" />
          <span>More</span>
        </button>
      </nav>
      {more && (
        <div className="mobile-more">
          {moreItems.map(nav)}
          <button className="nav-link" onClick={signOut}>
            Sign out
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </>
  );
}
