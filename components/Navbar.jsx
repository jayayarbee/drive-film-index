'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard' },
  { href: '/films', label: 'Films' },
  { href: '/series', label: 'Series' },
  { href: '/storage', label: 'Storage' },
  { href: '/languages', label: 'Languages' },
  { href: '/archive', label: 'Archive' },
  { href: '/manage', label: 'Manage' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  return (
    <nav className="app-navbar border-b border-border bg-bg2 flex items-center overflow-x-auto">
      <div className="flex">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`px-5 py-3 text-xs font-medium uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors ${
                active
                  ? 'text-accent border-accent'
                  : 'text-muted border-transparent hover:text-text'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
      <button
        onClick={handleSignOut}
        className="ml-auto px-5 py-3 text-xs font-medium uppercase tracking-wider text-muted hover:text-danger transition-colors whitespace-nowrap"
      >
        Sign out
      </button>
    </nav>
  );
}
