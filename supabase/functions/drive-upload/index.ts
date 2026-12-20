/*
 * drive-upload — uploads a file to Google Drive using a service account.
 *
 * Expects multipart/form-data with:
 *  - file: the binary file
 *  - folder: "progress" | "meals" | "plans" | "videos"
 *  - customerId (optional): required when an admin uploads on behalf of a customer
 *
 * Folder layout under the root folder (GOOGLE_DRIVE_ROOT_FOLDER_ID):
 *  Root / Customers / "<customer name> - <customer id>" / Progress Photos
 *  Root / Customers / "<customer name> - <customer id>" / Meal Photos
 *  Root / Customers / "<customer name> - <customer id>" / Plans
 *  Root / Videos
 *
 * Returns { fileId } — the Google Drive file ID to store in the database.
 * Files stay private; access goes through the drive-file function.
 */
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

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

async function ensureFolder(token: string, parentId: string, name: string): Promise<string> {
  const q = `'${parentId}' in parents and name = '${name.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const find = await fetch(
    `${DRIVE_API}/files?q=${encodeURIComponent(q)}&fields=files(id)&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (find.ok) {
    const json = (await find.json()) as { files?: { id: string }[] };
    if (json.files?.length) return json.files[0].id;
  }
  const create = await fetch(`${DRIVE_API}/files?supportsAllDrives=true&fields=id`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', parents: [parentId] }),
  });
  if (!create.ok) throw new Error(`Could not create folder "${name}" (${create.status})`);
  const json = (await create.json()) as { id: string };
  return json.id;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const svcJson = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_JSON');
    const rootFolderId = Deno.env.get('GOOGLE_DRIVE_ROOT_FOLDER_ID');
    if (!svcJson || !rootFolderId) {
      return new Response(
        JSON.stringify({ error: 'Google Drive is not configured yet. Add the secrets and share the root folder.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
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
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, full_name, plan_status')
      .eq('id', userData.user.id)
      .maybeSingle();

    const form = await req.formData();
    const file = form.get('file');
    const folder = String(form.get('folder') ?? '');
    const customerId = form.get('customerId') ? String(form.get('customerId')) : null;

    if (!(file instanceof File)) {
      return new Response(JSON.stringify({ error: 'No file provided' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (!['progress', 'meals', 'plans', 'videos'].includes(folder)) {
      return new Response(JSON.stringify({ error: 'Unknown folder' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const isAdmin = profile?.role === 'admin';
    // Customers upload only their own photos; plans and videos come from the trainer.
    if (!isAdmin && (profile?.plan_status === 'deactivated' || folder === 'plans' || folder === 'videos')) {
      return new Response(JSON.stringify({ error: 'Not allowed' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    let ownerId = userData.user.id;
    let ownerName = profile?.full_name ?? '';
    if (customerId && customerId !== ownerId) {
      if (!isAdmin) {
        return new Response(JSON.stringify({ error: 'Not allowed' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      ownerId = customerId;
      const { data: cust } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', customerId)
        .maybeSingle();
      ownerName = cust?.full_name ?? 'Customer';
    }

    const accessToken = await getAccessToken(svc);

    let folderId = rootFolderId;
    if (folder === 'videos') {
      folderId = await ensureFolder(accessToken, folderId, 'Videos');
    } else {
      const customersRoot = await ensureFolder(accessToken, folderId, 'Customers');
      const customerFolder = await ensureFolder(
        accessToken,
        customersRoot,
        `${ownerName || 'Customer'} - ${ownerId}`
      );
      const sub = folder === 'progress' ? 'Progress Photos' : folder === 'meals' ? 'Meal Photos' : 'Plans';
      folderId = await ensureFolder(accessToken, customerFolder, sub);
    }

    // Multipart upload: metadata + media in one request.
    const boundary = `bolt${Date.now()}${Math.floor(Math.random() * 1e6)}`;
    const enc = new TextEncoder();
    const safeName = file.name.replace(/[\r\n]/g, ' ');
    const meta = JSON.stringify({ name: safeName, parents: [folderId] });
    const pre = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${
      file.type || 'application/octet-stream'
    }\r\n\r\n`;
    const preBytes = enc.encode(pre);
    const fileBytes = new Uint8Array(await file.arrayBuffer());
    const endBytes = enc.encode(`\r\n--${boundary}--\r\n`);
    const body = new Uint8Array(preBytes.length + fileBytes.length + endBytes.length);
    body.set(preBytes, 0);
    body.set(fileBytes, preBytes.length);
    body.set(endBytes, preBytes.length + fileBytes.length);

    const upRes = await fetch(`${DRIVE_API}/files?uploadType=multipart&supportsAllDrives=true&fields=id`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    });
    if (!upRes.ok) {
      const detail = await upRes.text();
      console.error('Drive upload failed', upRes.status, detail.slice(0, 500));
      return new Response(JSON.stringify({ error: 'Upload to Google Drive failed' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { id } = (await upRes.json()) as { id: string };

    return new Response(JSON.stringify({ fileId: id }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('drive-upload error', err);
    return new Response(JSON.stringify({ error: 'Unexpected error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
