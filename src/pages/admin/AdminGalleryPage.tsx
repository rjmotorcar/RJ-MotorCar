import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Plus, Trash2, Upload } from 'lucide-react';
import { uploadPublicMedia } from '@/services/adminService';
import { fetchGallery } from '@/services/catalogService';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { GalleryCategory, GalleryItem } from '@/types';

const CATEGORIES: GalleryCategory[] = [
  'vehicles',
  'destinations',
  'island_hopping',
  'boats',
  'moments',
];

export default function AdminGalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GalleryCategory>('vehicles');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const list = await fetchGallery(true);
    setItems(list);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleFileChange(file: File) {
    setUploading(true);
    setError(null);
    try {
      const res = await uploadPublicMedia('gallery', file);
      setImageUrl(res.publicUrl);
      setStoragePath(res.storagePath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!imageUrl) {
      setError('Upload a photo first.');
      return;
    }
    setSaving(true);
    try {
      const { error: insErr } = await supabase.from('gallery_items').insert({
        title: title.trim(),
        category,
        caption: caption.trim() || null,
        image_url: imageUrl,
        storage_path: storagePath,
        is_published: true,
        sort_order: items.length + 1,
      });
      if (insErr) throw new Error(insErr.message);
      setModalOpen(false);
      setTitle('');
      setCaption('');
      setImageUrl('');
      setStoragePath(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save photo.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(item: GalleryItem) {
    await supabase
      .from('gallery_items')
      .update({ is_published: !item.is_published })
      .eq('id', item.id);
    await load();
  }

  async function handleDelete(item: GalleryItem) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    if (item.storage_path) {
      await supabase.storage.from('public-media').remove([item.storage_path]);
    }
    await supabase.from('gallery_items').delete().eq('id', item.id);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Gallery Manager
          </h1>
          <p className="text-sm text-muted">
            Upload WebP-optimized vehicle, tour, and boat photos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setModalOpen(true);
          }}
          className="floating-control inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Upload Photo</span>
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="floating-card h-56 animate-pulse bg-surface-high/60" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.id} className="floating-card p-3 space-y-2.5">
              <div className="aspect-4/3 overflow-hidden rounded-xl bg-surface-high">
                <img src={item.image_url} alt={item.title} className="h-full w-full object-cover" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-bold text-primary">{item.title}</p>
                <Badge tone="neutral">{item.category.replace('_', ' ')}</Badge>
              </div>
              <div className="flex items-center justify-between border-t border-outline-variant pt-2.5">
                <button
                  type="button"
                  onClick={() => void togglePublish(item)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-outline-variant px-3 text-xs font-semibold text-primary"
                >
                  {item.is_published ? <Eye size={13} /> : <EyeOff size={13} />}
                  <span>{item.is_published ? 'Published' : 'Hidden'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item)}
                  aria-label={`Delete ${item.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-700"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Upload Gallery Photo">
        <form onSubmit={handleAdd} className="space-y-4 text-sm">
          <div>
            <label htmlFor="gal-title" className="block text-xs font-bold text-muted mb-1">
              Title *
            </label>
            <input
              id="gal-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="gal-cat" className="block text-xs font-bold text-muted mb-1">
                Category
              </label>
              <select
                id="gal-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as GalleryCategory)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="gal-caption" className="block text-xs font-bold text-muted mb-1">
                Caption
              </label>
              <input
                id="gal-caption"
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="gal-file"
              className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-outline bg-surface px-4 text-xs font-semibold text-primary"
            >
              <Upload size={15} className="text-secondary" aria-hidden="true" />
              <span>{uploading ? 'Compressing to WebP…' : imageUrl ? 'Photo ready (replace)' : 'Choose photo'}</span>
              <input
                id="gal-file"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileChange(file);
                }}
              />
            </label>
          </div>

          {error && <p className="rounded-xl bg-red-50 p-2.5 text-xs text-red-800">{error}</p>}

          <button
            type="submit"
            disabled={saving || uploading}
            className="floating-control h-11 w-full rounded-full bg-secondary text-sm font-semibold text-white"
          >
            {saving ? 'Saving…' : 'Publish Photo'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
