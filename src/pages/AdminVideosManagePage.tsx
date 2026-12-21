import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, X, Upload, FolderPlus } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { uploadToDrive, fetchDriveUrl } from '@/lib/drive';
import { parseVideoUrl, formatDuration } from '@/lib/videoUtils';
import AdminNav from '@/components/AdminNav';

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent';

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

export default function AdminVideosManagePage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [editing, setEditing] = useState<VideoRow | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [catModal, setCatModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [cats, vids] = await Promise.all([
      supabase.from('video_categories').select('*').order('sort_order'),
      supabase.from('videos').select('*').order('sort_order'),
    ]);
    setCategories((cats.data as CategoryRow[]) ?? []);
    setVideos((vids.data as VideoRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const activeCat = categories.find((c) => c.id === active) ?? null;
  const visible = active ? videos.filter((v) => v.category_id === active) : [];

  const deleteVideo = async (id: string) => {
    setVideos((prev) => prev.filter((v) => v.id !== id));
    await supabase.from('videos').delete().eq('id', id);
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Video Management</h1>
      <AdminNav />

      {loading ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActive(null)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                active === null ? 'bg-brand text-onbrand' : 'bg-card text-muted hover:text-ink'
              }`}
            >
              All
            </button>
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
            <button
              onClick={() => setCatModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <FolderPlus className="h-3.5 w-3.5" /> Categories
            </button>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">
              {activeCat ? activeCat.name : 'All Videos'} <span className="text-sm font-normal text-muted">({visible.length})</span>
            </h2>
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03]"
            >
              <Plus className="h-4 w-4" /> Add Video
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {visible.length === 0 && (
              <p className="rounded-card bg-card p-8 text-center text-sm text-muted">
                No videos in this category yet.
              </p>
            )}
            {visible.map((v) => (
              <div key={v.id} className="flex items-center gap-4 rounded-card bg-card p-4">
                <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-xl bg-black/5 sm:w-44">
                  <VideoThumb video={v} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-semibold text-ink">{v.title}</p>
                  <p className="truncate text-xs text-muted">
                    {categories.find((c) => c.id === v.category_id)?.name ?? 'Uncategorized'}
                    {v.duration != null && ` · ${formatDuration(v.duration)}`}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted/70">{v.video_url}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => setEditing(v)}
                    className="rounded-full p-2 text-muted transition-colors hover:text-accent"
                    aria-label="Edit video"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteVideo(v.id)}
                    className="rounded-full p-2 text-muted transition-colors hover:text-red-600"
                    aria-label="Delete video"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {(showAdd || editing) && (
        <VideoModal
          categories={categories}
          row={editing}
          defaultCategory={active}
          onClose={() => {
            setShowAdd(false);
            setEditing(null);
          }}
          onSaved={() => {
            setShowAdd(false);
            setEditing(null);
            load();
          }}
        />
      )}
      {catModal && (
        <CategoriesModal
          categories={categories}
          onClose={() => setCatModal(false)}
          onSaved={() => {
            setCatModal(false);
            load();
          }}
        />
      )}
    </section>
  );
}

function VideoThumb({ video }: { video: VideoRow }) {
  const parsed = parseVideoUrl(video.video_url);
  const ytId =
    parsed.provider === 'youtube' ? parsed.embedUrl.split('/').pop() ?? null : null;

  if (video.thumbnail_url) {
    return <img src={video.thumbnail_url} alt={video.title} className="h-full w-full object-cover" />;
  }
  if (ytId) {
    return <img src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`} alt={video.title} className="h-full w-full object-cover" />;
  }
  if (parsed.provider === 'drive') {
    return <VideoDriveThumb fileId={video.video_url} />;
  }
  return (
    <div className="flex h-full w-full items-center justify-center text-[10px] text-muted">No preview</div>
  );
}

function VideoDriveThumb({ fileId }: { fileId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetchDriveUrl(fileId)
      .then((u) => {
        if (!cancelled) setUrl(u);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [fileId]);
  if (!url) return <div className="h-full w-full" />;
  return <img src={url} alt="" className="h-full w-full object-cover" />;
}

function VideoModal({
  categories,
  row,
  defaultCategory,
  onClose,
  onSaved,
}: {
  categories: CategoryRow[];
  row: VideoRow | null;
  defaultCategory: number | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(row?.title ?? '');
  const [description, setDescription] = useState(row?.description ?? '');
  const [videoUrl, setVideoUrl] = useState(row?.video_url ?? '');
  const [categoryId, setCategoryId] = useState(String(row?.category_id ?? defaultCategory ?? categories[0]?.id ?? ''));
  const [duration, setDuration] = useState(row?.duration != null ? String(row.duration) : '');
  const [thumbnailUrl, setThumbnailUrl] = useState(row?.thumbnail_url ?? '');
  const [uploadedFileId, setUploadedFileId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const effectiveUrl = uploadedFileId ?? videoUrl.trim();

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const fileId = await uploadToDrive(file, 'videos');
      setUploadedFileId(fileId);
      if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, ''));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!effectiveUrl || !title.trim() || !categoryId) {
      setError('Give the video a title, a category, and a link or file.');
      return;
    }
    setSaving(true);
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      video_url: effectiveUrl,
      category_id: Number(categoryId),
      duration: duration ? Number(duration) : null,
      thumbnail_url: thumbnailUrl.trim() || null,
    };
    const { error: err } = row
      ? await supabase.from('videos').update(payload).eq('id', row.id)
      : await supabase.from('videos').insert(payload);
    setSaving(false);
    if (err) {
      setError('Could not save. Please try again.');
      return;
    }
    onSaved();
  };

  const driveFile = effectiveUrl && !effectiveUrl.includes('/') ? effectiveUrl : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/60 p-4 sm:items-center">
      <form onSubmit={submit} className="w-full max-w-md rounded-card bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink">{row ? 'Edit' : 'Add'} Video</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted hover:text-ink" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col gap-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Video title" className={inputClass} />
          <select required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            value={videoUrl}
            onChange={(e) => {
              setVideoUrl(e.target.value);
              setUploadedFileId(null);
            }}
            placeholder="YouTube / Vimeo / Drive link"
            className={inputClass}
          />
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted">or</span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-full border border-black/15 px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Uploading...' : uploadedFileId ? 'File uploaded ✓' : 'Upload video file'}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = '';
              }}
            />
          </div>
          {uploadedFileId && (
            <p className="rounded-2xl bg-brand/10 px-4 py-2 text-xs text-accent">
              Saved to your Google Drive. Customers will stream it privately.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={0}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Duration (seconds)"
              className={inputClass}
            />
            <input
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="Thumbnail URL (optional)"
              className={inputClass}
            />
          </div>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            className={`${inputClass} resize-none`}
          />
          {driveFile && (
            <p className="text-[11px] text-muted">
              This video is a private Drive file. It plays in the customer library through the secure streaming function —
              link previews and YouTube thumbnails do not apply.
            </p>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <div className="mt-5 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-full border border-black/15 px-4 py-2.5 text-sm font-medium text-ink">
            Cancel
          </button>
          <button type="submit" disabled={saving || uploading} className="flex-1 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-onbrand disabled:opacity-50">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

function CategoriesModal({
  categories,
  onClose,
  onSaved,
}: {
  categories: CategoryRow[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const { error: err } = await supabase.from('video_categories').insert({
      name: name.trim(),
      description: description.trim() || null,
      sort_order: categories.length,
    });
    setSaving(false);
    if (err) {
      setError('Could not add the category. Please try again.');
      return;
    }
    onSaved();
  };

  const remove = async (id: number) => {
    const { error: err } = await supabase.from('video_categories').delete().eq('id', id);
    if (err) {
      setError('This category still has videos or assigned customers. Move or unassign them first.');
      return;
    }
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <form onSubmit={add} className="w-full max-w-md rounded-card bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink">Video Categories</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted hover:text-ink" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {categories.length === 0 && <p className="text-sm text-muted">No categories yet.</p>}
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 rounded-2xl bg-black/5 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{c.name}</p>
                {c.description && <p className="truncate text-xs text-muted">{c.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => remove(c.id)}
                className="rounded-full p-2 text-muted transition-colors hover:text-red-600"
                aria-label={`Delete ${c.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <div className="mt-2 flex flex-col gap-2 border-t border-black/10 pt-4">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" className={inputClass} />
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" className={inputClass} />
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-onbrand disabled:opacity-50"
            >
              {saving ? 'Adding...' : 'Add Category'}
            </button>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </form>
    </div>
  );
}
