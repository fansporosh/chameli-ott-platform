import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2.57.4';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** An error whose code is safe to show to the browser. */
export class PublicError extends Error {
  constructor(public code: string, public status = 400) {
    super(code);
  }
}

export interface Caller {
  user: User;
  /** Acts as the signed-in user, under row level security. */
  asUser: SupabaseClient;
  /** Bypasses row level security. */
  asService: SupabaseClient;
}

// Hosted projects now get dictionaries of keys; older and local ones get single keys.
function key(dictionary: string, single: string): string {
  const json = Deno.env.get(dictionary);
  return (json && JSON.parse(json).default) || Deno.env.get(single)!;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

/** Handles CORS, sign-in and errors around a POST handler. */
export function serveSignedIn(
  handler: (req: Request, body: Record<string, unknown>, caller: Caller) => Promise<unknown>,
) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    try {
      const url = Deno.env.get('SUPABASE_URL')!;
      const options = { auth: { persistSession: false, autoRefreshToken: false } };
      const authorization = req.headers.get('Authorization') ?? '';
      const asUser = createClient(url, key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'), {
        ...options,
        global: { headers: { Authorization: authorization } },
      });
      const { data, error } = await asUser.auth.getUser(authorization.replace(/^Bearer /i, ''));
      if (error || !data.user) throw new PublicError('not_signed_in', 401);

      const asService = createClient(url, key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), options);
      const body = await req.json().catch(() => ({}));
      return json(await handler(req, body ?? {}, { user: data.user, asUser, asService }));
    } catch (error) {
      if (error instanceof PublicError) return json({ error: error.code }, error.status);
      console.error(error);
      return json({ error: 'gateway_error' }, 502);
    }
  });
}
