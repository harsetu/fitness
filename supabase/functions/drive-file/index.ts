/*
 * drive-file — streams a private Google Drive file to an authorized user.
 *
 * GET /drive-file?fileId=<drive-file-id> with the caller's Bearer token.
 *
 * Permission rules:
 *  - Admins can read any file.
 *  - Customers can read a file only when it lives inside their own folder
 *    (their folder name contains their user id: "<name> - <user id>").
 *    The function walks the file's ancestor folders to verify this.
 *
 * The file bytes are proxied through this function, so files are never public.
 * Range headers are forwarded so video/audio can seek.
 */
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/drive';

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

function b64u(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function getAccessToken(svc: ServiceAccount): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) return cachedToken.token;

  const pem = svc.private_key.replace(/-----[\w\s]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    'pkcs8',
    der,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const enc = new TextEncoder();
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claims = b64u(
    enc.encode(
      JSON.stringify({
        iss: svc.client_email,
        scope: SCOPE,
        aud: TOKEN_URL,
        iat: now,
        exp: now + 3600,
      })
    )
  );
  const unsigned = `${head}.${claims}`;
  const sig = b64u(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(unsigned))));

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${sig}`,
    }),
  });
  if (!res.ok) throw new Error(`Token exchange failed (${res.status})`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { token: json.access_token, expiresAt: Date.now() + json.expires_in * 1000 };
  return json.access_token;
}

async function fileMeta(token: string, fileId: string) {
  const res = await fetch(
    `${DRIVE_API}/files/${encodeURIComponent(fileId)}?fields=id,name,parents,mimeType&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) return null;
  return (await res.json()) as { id: string; name: string; parents?: string[]; mimeType: string };
}

// Only folder names count: a file's own name is chosen by whoever uploaded it.
async function userOwnsFile(token: string, parents: string[], userId: string): Promise<boolean> {
  let frontier = parents;
  for (let depth = 0; depth < 8 && frontier.length > 0; depth++) {
    const next: string[] = [];
    for (const id of frontier) {
      const meta = await fileMeta(token, id);
      if (!meta) continue;
      if (meta.name?.endsWith(` - ${userId}`)) return true;
      if (meta.parents) next.push(...meta.parents);
    }
    frontier = next;
  }
  return false;
}

// Library videos live outside customer folders; access follows the assigned categories.
async function userHasVideo(supabase: SupabaseClient, fileId: string, userId: string): Promise<boolean> {
  const { data: assigned } = await supabase
    .from('customer_categories')
    .select('category_id')
    .eq('user_id', userId);
  const ids = (assigned ?? []).map((r: { category_id: number }) => r.category_id);
  if (ids.length === 0) return false;
  const { data } = await supabase
    .from('videos')
    .select('id')
    .eq('video_url', fileId)
    .in('category_id', ids)
    .limit(1);
  return (data?.length ?? 0) > 0;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const svcJson = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_JSON');
    if (!svcJson) {
      return new Response(JSON.stringify({ error: 'Google Drive is not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const svc = JSON.parse(svcJson) as ServiceAccount;

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace('Bearer ', '');
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Not signed in' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const fileId = new URL(req.url).searchParams.get('fileId');
    if (!fileId) {
      return new Response(JSON.stringify({ error: 'fileId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const accessToken = await getAccessToken(svc);
    const meta = await fileMeta(accessToken, fileId);
    if (!meta) {
      return new Response(JSON.stringify({ error: 'File not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, plan_status')
      .eq('id', userData.user.id)
      .maybeSingle();

    const userId = userData.user.id;
    const allowed =
      profile?.role === 'admin' ||
      (profile?.plan_status !== 'deactivated' &&
        ((await userHasVideo(supabase, fileId, userId)) ||
          (await userOwnsFile(accessToken, meta.parents ?? [], userId))));
    if (!allowed) {
      return new Response(JSON.stringify({ error: 'Not allowed' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const range = req.headers.get('Range');
    const media = await fetch(`${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`, {
      headers: { Authorization: `Bearer ${accessToken}`, ...(range ? { Range: range } : {}) },
    });
    if (!media.ok || !media.body) {
      return new Response(JSON.stringify({ error: 'Could not read file' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const headers: Record<string, string> = {
      ...corsHeaders,
      'Content-Type': media.headers.get('Content-Type') ?? 'application/octet-stream',
      'Cache-Control': 'private, max-age=300',
    };
    const contentRange = media.headers.get('Content-Range');
    const contentLength = media.headers.get('Content-Length');
    if (contentRange) headers['Content-Range'] = contentRange;
    if (contentLength) headers['Content-Length'] = contentLength;

    return new Response(media.body, { status: media.status, headers });
  } catch (err) {
    console.error('drive-file error', err);
    return new Response(JSON.stringify({ error: 'Unexpected error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
