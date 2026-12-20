export interface ParsedVideo {
  provider: 'youtube' | 'vimeo' | 'drive' | 'unknown';
  embedUrl: string;
}

export function parseVideoUrl(url: string): ParsedVideo {
  if (isDriveFileId(url)) return { provider: 'drive', embedUrl: '' };
  let parsed: URL | null = null;
  try {
    parsed = new URL(url);
  } catch {
    return { provider: 'unknown', embedUrl: '' };
  }

  const host = parsed.hostname.replace(/^www\./, '');

  // youtu.be/<id> or youtube.com/watch?v=<id> / /shorts/<id> / /embed/<id>
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'm.youtube.com') {
    let id: string | null = null;
    if (host === 'youtu.be') {
      id = parsed.pathname.slice(1).split('/')[0] || null;
    } else if (parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/embed/')) {
      id = parsed.pathname.split('/')[2] || null;
    } else {
      id = parsed.searchParams.get('v');
    }
    if (id) return { provider: 'youtube', embedUrl: `https://www.youtube.com/embed/${id}` };
    return { provider: 'youtube', embedUrl: '' };
  }

  // vimeo.com/<id> (player.vimeo.com already embed-shaped)
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = host === 'player.vimeo.com' ? url : `https://player.vimeo.com/video/${parsed.pathname.slice(1).split('/')[0]}`;
    return { provider: 'vimeo', embedUrl: parsed.pathname.startsWith('/video/') || host === 'player.vimeo.com' ? url : id };
  }

  // drive.google.com/file/d/<id>/view
  if (host === 'drive.google.com') {
    const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    if (match) {
      return { provider: 'drive', embedUrl: `https://drive.google.com/file/d/${match[1]}/preview` };
    }
    return { provider: 'drive', embedUrl: url.replace(/^http/, 'https').replace('/view', '/preview') };
  }

  return { provider: 'unknown', embedUrl: '' };
}

/** True when the value is a bare Google Drive file ID (stored from private uploads), not a URL. */
export function isDriveFileId(value: string): boolean {
  return /^[A-Za-z0-9_-]{20,}$/.test(value.trim());
}

export function formatDuration(seconds: number | null): string {
  if (seconds == null) return '';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
