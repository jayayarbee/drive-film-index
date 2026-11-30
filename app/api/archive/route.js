import { createServerSupabaseClient } from '@/lib/supabase-server';
const BASE = 'https://letterboxd-strem.adamschmidt134.workers.dev';
const noStore = { 'Cache-Control': 'private, no-store' };

function errorResponse(error, status) {
  return Response.json({ error }, { status, headers: noStore });
}

function workerRequest(path, method = 'GET') {
  return fetch(BASE + path, {
    method,
    headers: { Authorization: 'Bearer ' + process.env.ARCHIVE_ADMIN_TOKEN },
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
}

function workerRejectedToken(response) {
  return response.status === 401 || response.status === 403;
}

function workerTokenError() {
  return errorResponse(
    'The Archive Worker rejected the configured token. Check that ARCHIVE_ADMIN_TOKEN matches its deployed ADMIN_TOKEN.',
    502,
  );
}

function hasSameOrigin(request) {
  const origin = request.headers.get('origin');
  const target = new URL(request.url);
  if (origin === target.origin) return true;

  // Next.js can use localhost in request.url even when the dev server was
  // reached at 127.0.0.1. Validate against the actual loopback Host in that case.
  const host = request.headers.get('host');
  const loopback = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;
  return process.env.NODE_ENV === 'development' && target.protocol === 'http:' &&
    loopback.test(target.host) && loopback.test(host ?? '') && origin === `http://${host}`;
}

async function handle(request, method) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return errorResponse('Authentication required', 401);
  if (!process.env.OWNER_USER_ID)
    return errorResponse('OWNER_USER_ID is required to manage Archive.', 503);
  if (user.id !== process.env.OWNER_USER_ID)
    return errorResponse('Forbidden', 403);
  if (!process.env.ARCHIVE_ADMIN_TOKEN)
    return errorResponse('ARCHIVE_ADMIN_TOKEN is required to manage Archive.', 503);
  const action = new URL(request.url).searchParams.get('action') || 'status';
  const allowed =
    method === 'GET'
      ? { status: '/status' }
      : { sync: '/sync', step: '/sync/step' };
  if (!Object.hasOwn(allowed, action))
    return errorResponse('Unsupported operation', 400);
  if (method === 'POST' && !hasSameOrigin(request))
    return errorResponse('Invalid origin', 403);
  try {
    if (method === 'POST') {
      const current = await workerRequest('/status');
      if (workerRejectedToken(current)) return workerTokenError();
      if (!current.ok) throw new Error('Status unavailable');
      const { job } = await current.json();
      const active = ['scan', 'build'].includes(job?.phase);
      if (job?.paused || (action === 'sync' ? active : !active)) {
        return Response.json(
          {
            code: job?.paused ? 'sync_paused' : active ? 'sync_active' : 'sync_inactive',
            error: job?.paused
              ? 'Synchronisation is paused.'
              : active
                ? 'Synchronisation is already running.'
                : 'There is no active synchronisation.',
          },
          { status: 409, headers: noStore },
        );
      }
    }
    const response = await workerRequest(allowed[action], method);
    if (workerRejectedToken(response)) return workerTokenError();
    return Response.json(await response.json(), {
      status: response.status,
      headers: noStore,
    });
  } catch {
    return Response.json(
      { error: 'Archive Worker did not respond successfully' },
      { status: 502, headers: noStore },
    );
  }
}
export function GET(request) {
  return handle(request, 'GET');
}
export function POST(request) {
  return handle(request, 'POST');
}
