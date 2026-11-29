import { createServerSupabaseClient } from '@/lib/supabase-server';
import { getFilmsOnly } from '@/lib/data';
import { reconcile } from '@/lib/reconcile';
const BASE = 'https://letterboxd-strem.adamschmidt134.workers.dev';
export async function GET() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user)
    return Response.json({ error: 'Authentication required' }, { status: 401 });
  if (!process.env.OWNER_USER_ID)
    return Response.json(
      { error: 'OWNER_USER_ID not configured on Vercel' },
      { status: 503 },
    );
  if (user.id !== process.env.OWNER_USER_ID)
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  if (!process.env.ARCHIVE_ADMIN_TOKEN)
    return Response.json(
      { error: 'Archive admin token not configured' },
      { status: 503 },
    );
  try {
    const getStatus = async () => {
      const r = await fetch(BASE + '/status', {
        headers: { Authorization: `Bearer ${process.env.ARCHIVE_ADMIN_TOKEN}` },
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
      if (r.status === 401 || r.status === 403)
        throw new Error('The Archive Worker rejected the configured token. Check that ARCHIVE_ADMIN_TOKEN matches its deployed ADMIN_TOKEN.');
      if (!r.ok) throw new Error('Archive status unavailable');
      return r.json();
    };
    const before = await getStatus();
    if (
      !before.published ||
      !Number.isSafeInteger(before.total) ||
      !before.lastSuccess
    )
      throw new Error('Wait until the first catalogue is published.');
    if (before.total > 5000)
      throw new Error(
        'Catalogue exceeds this comparison endpoint’s 5,000-film safety cap.',
      );
    const pages = Math.ceil(before.total / 20),
      all = [];
    for (let i = 0; i < pages; i += 5) {
      const results = await Promise.all(
        Array.from({ length: Math.min(5, pages - i) }, (_, j) =>
          fetch(
            `${BASE}/catalog/movie/gdrive-collection/skip=${(i + j) * 20}.json`,
            { cache: 'no-store', signal: AbortSignal.timeout(15000) },
          ).then(async (r) => {
            if (!r.ok) throw new Error('Catalogue page unavailable');
            const d = await r.json();
            if (!Array.isArray(d.metas))
              throw new Error('Invalid catalogue response');
            return d.metas;
          }),
        ),
      );
      all.push(...results.flat());
    }
    const after = await getStatus();
    if (
      after.lastSuccess !== before.lastSuccess ||
      after.total !== before.total ||
      all.length !== before.total
    )
      throw new Error(
        'Catalogue changed or is incomplete. Retry after synchronisation.',
      );
    const films = (await getFilmsOnly()).map(
      ({ id, title, year, account_id }) => ({ id, title, year, account_id }),
    );
    return Response.json(
      {
        catalogCount: all.length,
        databaseCount: films.length,
        ...reconcile(all, films),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return Response.json({ error: e.message }, { status: 503 });
  }
}
