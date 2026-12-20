import { supabase } from '@/lib/supabase';

export type DriveFolder = 'progress' | 'meals' | 'plans' | 'videos';

/** Uploads a file to Google Drive via the drive-upload edge function. Returns the Drive file ID. */
export async function uploadToDrive(
  file: File,
  folder: DriveFolder,
  customerId?: string
): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  if (customerId) form.append('customerId', customerId);

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('Not signed in');

  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/drive-upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const json = (await res.json().catch(() => ({}))) as { fileId?: string; error?: string };
  if (!res.ok || !json.fileId) {
    throw new Error(json.error || 'Upload failed. Please try again.');
  }
  return json.fileId;
}

/** Returns a blob URL for a Drive file, streamed through the permission-checking drive-file function. */
export async function fetchDriveUrl(fileId: string): Promise<string> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('Not signed in');

  const res = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/drive-file?fileId=${encodeURIComponent(fileId)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) throw new Error('Could not load file');
  return URL.createObjectURL(await res.blob());
}
