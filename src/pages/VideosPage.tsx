import { useEffect, useState } from 'react';
import { Play, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/authContext';
import DietNav from '@/components/DietNav';
import { parseVideoUrl, formatDuration, isDriveFileId } from '@/lib/videoUtils';
import { fetchDriveUrl } from '@/lib/drive';

interface VideoRow {
  id: string;
  category_id: number;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  duration: number | null;
}

interface CategoryRow {
  id: number;
  name: string;
  description: string | null;
  sort_order: number;
}

export default function VideosPage() {
  const [categories, setCategories] = useState<CategoryRow[] | null>(null);
  const [videos, setVideos] = useState<VideoRow[] | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [playing, setPlaying] = useState<VideoRow | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([
      supabase
        .from('customer_categories')
        .select('category_id')
        .eq('user_id', user.id),
      supabase
        .from('video_categories')
        .select('*')
        .order('sort_order'),
      supabase.from('videos').select('*').order('sort_order'),
    ]).then(([assigned, cats, vids]) => {
      const allowedIds = new Set((assigned.data ?? []).map((r: { category_id: number }) => r.category_id));
      setCategories((cats.data as CategoryRow[])?.filter((c) => allowedIds.has(c.id)) ?? []);
      setVideos((vids.data as VideoRow[]) ?? []);
      setLoading(false);
    });
  }, [user]);

  const visible = categories && videos ? videos.filter((v) => v.category_id === active) : [];
  const activeCat = categories?.find((c) => c.id === active);

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Videos</h1>
      <p className="mt-2 text-sm text-muted">Your assigned video library.</p>

      <div className="mt-6">
        <DietNav />
      </div>

      {loading ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : !categories || categories.length === 0 ? (
        <div className="mt-10 rounded-card bg-card p-10 text-center">
          <p className="font-display text-lg font-bold text-ink">No videos assigned yet</p>
          <p className="mt-2 text-sm text-muted">
            Your trainer hasn't assigned any video categories to your account. Check back soon.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setActive(c.id)}
                className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                  active === c.id ? 'bg-brand text-onbrand' : 'bg-card text-muted hover:text-ink'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {activeCat?.description && (
            <p className="mt-4 text-sm text-muted">{activeCat.description}</p>
          )}

          {visible.length === 0 ? (
            <p className="mt-10 rounded-card bg-card p-8 text-center text-sm text-muted">
              No videos in this category yet.
            </p>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((v) => {
                const parsedThumb = parseVideoUrl(v.video_url);
                const thumb =
                  v.thumbnail_url ??
                  (parsedThumb.provider === 'youtube' && parsedThumb.embedUrl
                    ? `https://i.ytimg.com/vi/${parsedThumb.embedUrl.split('/').pop()}/hqdefault.jpg`
                    : null);
                return (
                  <button
                    key={v.id}
                    onClick={() => setPlaying(v)}
                    className="group flex flex-col overflow-hidden rounded-card bg-card text-left transition-transform hover:-translate-y-1"
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-black/5">
                      {thumb && (
                        <img
                          src={thumb}
                          alt={v.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 transition-colors group-hover:bg-black/20">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-onbrand">
                          <Play className="ml-0.5 h-5 w-5 fill-onbrand" />
                        </div>
                      </div>
                      {v.duration != null && (
                        <span className="absolute bottom-2 right-2 rounded-full bg-black/80 px-2 py-0.5 text-[11px] text-white">
                          {formatDuration(v.duration)}
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-display text-base font-semibold leading-snug text-ink">
                        {v.title}
                      </h3>
                      {v.description && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                          {v.description}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {playing && <PlayerModal video={playing} onClose={() => setPlaying(null)} />}
    </section>
  );
}

function PlayerModal({ video, onClose }: { video: VideoRow; onClose: () => void }) {
  const parsed = parseVideoUrl(video.video_url);
  const isPrivate = isDriveFileId(video.video_url);
  const [privateUrl, setPrivateUrl] = useState<string | null>(null);
  const [privateError, setPrivateError] = useState(false);

  useEffect(() => {
    if (!isPrivate) return;
    let objectUrl: string | null = null;
    fetchDriveUrl(video.video_url)
      .then((u) => {
        objectUrl = u;
        setPrivateUrl(u);
      })
      .catch(() => setPrivateError(true));
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isPrivate, video.video_url]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-card bg-card p-4 sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-4">
          <h3 className="font-display text-lg font-bold text-ink">{video.title}</h3>
          <button onClick={onClose} className="rounded-full p-1 text-muted hover:text-ink" aria-label="Close player">
            <X className="h-5 w-5" />
          </button>
        </div>
        {isPrivate ? (
          privateUrl ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
              <video src={privateUrl} controls autoPlay className="absolute inset-0 h-full w-full" />
            </div>
          ) : (
            <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-black text-sm text-muted">
              {privateError ? 'This video could not be loaded.' : 'Loading video...'}
            </div>
          )
        ) : parsed.provider !== 'unknown' && parsed.embedUrl ? (
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
            <iframe
              src={parsed.embedUrl}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
            />
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-muted">
            This video link can't be played here.{' '}
            <a href={video.video_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
              Open in a new tab
            </a>
          </p>
        )}
        {video.description && <p className="mt-3 text-sm leading-relaxed text-muted">{video.description}</p>}
      </div>
    </div>
  );
}
