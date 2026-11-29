'use client';

import ThemeControl from '@/components/ThemeControl';
import BrandMark from '@/components/BrandMark';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (signInError) {
      setError('Incorrect email or password.');
      return;
    }

    router.replace('/');
    router.refresh();
  }

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-8 login-screen">
      <div className="w-full max-w-sm">
        <div className="login-appearance"><ThemeControl iconOnly /></div>
        <div className="text-center mb-8">
          <div className="mb-2 flex justify-center"><BrandMark size={64} /></div>
          <h1 className="font-display text-3xl font-black text-accent mb-1">
            Drive Media Index
          </h1>
          <p className="text-sm text-muted">Personal media management</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-bg2 border border-border rounded-lg p-6 flex flex-col gap-4"
        >
          {error && (
            <div className="bg-danger/15 text-danger text-sm rounded-md px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="block text-xs uppercase tracking-wider text-muted mb-1.5"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-bg3 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs uppercase tracking-wider text-muted mb-1.5"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-bg3 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 bg-accent text-bg font-medium text-sm rounded-md py-2.5 hover:opacity-85 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  );
}
