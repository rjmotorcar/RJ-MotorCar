import { useState } from 'react';
import { ArrowDown, ArrowUp, Image as ImageIcon, Plus, Trash2, Upload, X } from 'lucide-react';
import { uploadPublicMedia } from '@/services/adminService';
import type { TourStop } from '@/types';

interface TourMediaStopsEditorProps {
  heroUrl: string;
  onHeroUrlChange: (url: string) => void;
  posterUrl: string | null;
  onPosterUrlChange: (url: string | null) => void;
  galleryUrls: string[];
  onGalleryUrlsChange: (urls: string[]) => void;
  stops: TourStop[];
  onStopsChange: (stops: TourStop[]) => void;
  onError?: (msg: string | null) => void;
}

export function TourMediaStopsEditor({
  heroUrl,
  onHeroUrlChange,
  posterUrl,
  onPosterUrlChange,
  galleryUrls,
  onGalleryUrlsChange,
  stops,
  onStopsChange,
  onError,
}: TourMediaStopsEditorProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function uploadTo(
    key: string,
    folder: string,
    file: File,
    apply: (publicUrl: string) => void
  ) {
    setBusyKey(key);
    onError?.(null);
    try {
      const { publicUrl } = await uploadPublicMedia(folder, file);
      apply(publicUrl);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setBusyKey(null);
    }
  }

  function updateStop(index: number, patch: Partial<TourStop>) {
    onStopsChange(stops.map((s, idx) => (idx === index ? { ...s, ...patch } : s)));
  }

  function moveStop(index: number, delta: -1 | 1) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= stops.length) return;
    const copy = [...stops];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    onStopsChange(copy);
  }

  function removeStop(index: number) {
    onStopsChange(stops.filter((_, idx) => idx !== index));
  }

  function addStop() {
    onStopsChange([...stops, { name: '', fee_label: '', note: '', image_url: '' }]);
  }

  function moveGallery(index: number, delta: -1 | 1) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= galleryUrls.length) return;
    const copy = [...galleryUrls];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    onGalleryUrlsChange(copy);
  }

  return (
    <div className="space-y-5 text-sm">
      {/* Hero & Promotional Flyer */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-outline-variant bg-surface p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-primary">Tour Cover Photo</span>
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-secondary px-3 text-[11px] font-semibold text-white">
              <Upload size={12} aria-hidden="true" />
              <span>{busyKey === 'hero' ? 'Uploading…' : 'Upload'}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) {
                    void uploadTo('hero', 'tours', file, (url) => {
                      onHeroUrlChange(url);
                      if (!galleryUrls.includes(url)) {
                        onGalleryUrlsChange([url, ...galleryUrls]);
                      }
                    });
                  }
                }}
              />
            </label>
          </div>
          <div className="flex items-center gap-2.5">
            {heroUrl ? (
              <img
                src={heroUrl}
                alt="Tour cover"
                className="h-14 w-20 shrink-0 rounded-xl border border-outline-variant object-cover bg-surface-high"
              />
            ) : (
              <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-outline text-muted">
                <ImageIcon size={16} aria-hidden="true" />
              </div>
            )}
            <input
              type="text"
              value={heroUrl}
              onChange={(e) => onHeroUrlChange(e.target.value)}
              placeholder="/images/... or https://..."
              aria-label="Tour cover photo URL"
              className="h-9 min-w-0 flex-1 rounded-xl border border-outline-variant bg-surface-low px-2.5 text-xs"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-outline-variant bg-surface p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-primary">Promo Flyer (Optional)</span>
            <div className="flex items-center gap-1.5">
              {posterUrl && (
                <button
                  type="button"
                  onClick={() => onPosterUrlChange(null)}
                  aria-label="Remove flyer photo"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-700"
                >
                  <Trash2 size={12} aria-hidden="true" />
                </button>
              )}
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3 text-[11px] font-semibold text-primary">
                <Upload size={12} className="text-secondary" aria-hidden="true" />
                <span>{busyKey === 'poster' ? 'Uploading…' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void uploadTo('poster', 'tours', file, onPosterUrlChange);
                  }}
                />
              </label>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {posterUrl ? (
              <img
                src={posterUrl}
                alt="Tour flyer"
                className="h-14 w-20 shrink-0 rounded-xl border border-outline-variant object-cover bg-surface-high"
              />
            ) : (
              <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-xl border border-dashed border-outline text-[10px] text-muted">
                None
              </div>
            )}
            <input
              type="text"
              value={posterUrl || ''}
              onChange={(e) => onPosterUrlChange(e.target.value || null)}
              placeholder="Optional flyer image URL"
              aria-label="Promo flyer URL"
              className="h-9 min-w-0 flex-1 rounded-xl border border-outline-variant bg-surface-low px-2.5 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Tour Highlight Gallery Photos */}
      <div className="rounded-2xl border border-outline-variant bg-surface p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-primary">Tour Highlight Gallery ({galleryUrls.length})</p>
            <p className="text-[11px] text-muted">Shown in the 3D slider alongside itinerary stop photos.</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onGalleryUrlsChange([...galleryUrls, ''])}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-outline-variant bg-surface-low px-3 text-[11px] font-semibold text-primary"
            >
              <Plus size={12} aria-hidden="true" />
              <span>Add URL</span>
            </button>
            <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-secondary px-3 text-[11px] font-semibold text-white">
              <Upload size={12} aria-hidden="true" />
              <span>{busyKey === 'gallery-add' ? 'Uploading…' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) {
                    void uploadTo('gallery-add', 'tours', file, (url) =>
                      onGalleryUrlsChange([...galleryUrls, url])
                    );
                  }
                }}
              />
            </label>
          </div>
        </div>

        {galleryUrls.length === 0 ? (
          <p className="text-xs text-muted">No extra highlight photos added yet.</p>
        ) : (
          <div className="space-y-2">
            {galleryUrls.map((url, idx) => (
              <div
                key={`gallery-row-${idx}`}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-outline-variant bg-surface-low p-2"
              >
                {url ? (
                  <img
                    src={url}
                    alt=""
                    className="h-11 w-16 shrink-0 rounded-lg border border-outline-variant object-cover bg-surface-high"
                  />
                ) : (
                  <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-outline text-muted">
                    <ImageIcon size={14} aria-hidden="true" />
                  </div>
                )}
                <input
                  type="text"
                  value={url}
                  onChange={(e) =>
                    onGalleryUrlsChange(
                      galleryUrls.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  placeholder="/images/..."
                  aria-label={`Gallery photo ${idx + 1} URL`}
                  className="h-9 min-w-[160px] flex-1 rounded-lg border border-outline-variant bg-surface px-2.5 text-xs"
                />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveGallery(idx, -1)}
                    aria-label="Move photo up"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant bg-surface text-muted disabled:opacity-40"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === galleryUrls.length - 1}
                    onClick={() => moveGallery(idx, 1)}
                    aria-label="Move photo down"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant bg-surface text-muted disabled:opacity-40"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <label
                    title="Replace photo"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-outline-variant bg-surface text-secondary"
                  >
                    <Upload size={13} />
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) {
                          void uploadTo(`gallery-${idx}`, 'tours', file, (newUrl) =>
                            onGalleryUrlsChange(
                              galleryUrls.map((item, i) => (i === idx ? newUrl : item))
                            )
                          );
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onGalleryUrlsChange(galleryUrls.filter((_, i) => i !== idx))
                    }
                    aria-label={`Delete gallery photo ${idx + 1}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-700"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Per-Itinerary Stop Photos & Details */}
      <div className="rounded-2xl border border-outline-variant bg-surface p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-primary">
              Itinerary Stops &amp; Site Preview Photos ({stops.length})
            </p>
            <p className="text-[11px] text-muted">
              Add, edit, or delete each site’s preview photo, entrance fee label, or note.
            </p>
          </div>
          <button
            type="button"
            onClick={addStop}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-primary px-3 text-[11px] font-semibold text-white"
          >
            <Plus size={12} aria-hidden="true" />
            <span>Add Stop</span>
          </button>
        </div>

        {stops.length === 0 ? (
          <p className="text-xs text-muted">No itinerary stops yet. Add your first stop above.</p>
        ) : (
          <div className="space-y-2.5">
            {stops.map((stop, idx) => (
              <div
                key={`stop-editor-${idx}`}
                className="rounded-xl border border-outline-variant bg-surface-low p-3 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                    Stop {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveStop(idx, -1)}
                      aria-label={`Move ${stop.name || `stop ${idx + 1}`} up`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-outline-variant bg-surface text-muted disabled:opacity-40"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === stops.length - 1}
                      onClick={() => moveStop(idx, 1)}
                      aria-label={`Move ${stop.name || `stop ${idx + 1}`} down`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-outline-variant bg-surface text-muted disabled:opacity-40"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStop(idx)}
                      aria-label={`Delete ${stop.name || `stop ${idx + 1}`}`}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-red-50 px-2 text-[11px] font-semibold text-red-700"
                    >
                      <Trash2 size={12} />
                      <span>Remove Stop</span>
                    </button>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-12 items-start">
                  <div className="sm:col-span-3 space-y-1.5">
                    {stop.image_url ? (
                      <div className="relative h-20 w-full overflow-hidden rounded-xl border border-outline-variant bg-surface-high">
                        <img
                          src={stop.image_url}
                          alt={stop.name || `Stop ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => updateStop(idx, { image_url: '' })}
                          aria-label={`Delete photo for ${stop.name || `stop ${idx + 1}`}`}
                          title="Delete stop photo"
                          className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-sm"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex h-20 w-full flex-col items-center justify-center rounded-xl border border-dashed border-outline bg-surface text-[11px] text-muted">
                        <ImageIcon size={15} aria-hidden="true" />
                        <span>No photo</span>
                      </div>
                    )}
                    <label className="flex h-8 w-full cursor-pointer items-center justify-center gap-1 rounded-lg border border-outline-variant bg-surface px-2 text-[11px] font-semibold text-primary hover:bg-surface-high">
                      <Upload size={12} className="text-secondary" aria-hidden="true" />
                      <span>
                        {busyKey === `stop-${idx}`
                          ? 'Uploading…'
                          : stop.image_url
                            ? 'Replace Photo'
                            : 'Add Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            void uploadTo(`stop-${idx}`, 'tour-stops', file, (url) =>
                              updateStop(idx, { image_url: url })
                            );
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="sm:col-span-9 grid gap-2 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        value={stop.name}
                        onChange={(e) => updateStop(idx, { name: e.target.value })}
                        placeholder="Stop Name * (e.g. Chocolate Hills)"
                        aria-label={`Stop ${idx + 1} name`}
                        className="h-9 w-full rounded-lg border border-outline-variant bg-surface px-2.5 text-xs font-semibold"
                      />
                    </div>
                    <input
                      type="text"
                      value={stop.fee_label || ''}
                      onChange={(e) => updateStop(idx, { fee_label: e.target.value })}
                      placeholder="Entrance / Label (optional, e.g. Entrance ₱50)"
                      aria-label={`Stop ${idx + 1} fee label`}
                      className="h-9 w-full rounded-lg border border-outline-variant bg-surface px-2.5 text-xs"
                    />
                    <input
                      type="text"
                      value={stop.note || ''}
                      onChange={(e) => updateStop(idx, { note: e.target.value })}
                      placeholder="Short note (optional)"
                      aria-label={`Stop ${idx + 1} note`}
                      className="h-9 w-full rounded-lg border border-outline-variant bg-surface px-2.5 text-xs"
                    />
                    <div className="sm:col-span-2 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={stop.image_url || ''}
                        onChange={(e) => updateStop(idx, { image_url: e.target.value })}
                        placeholder="Stop photo URL (/images/... or uploaded URL)"
                        aria-label={`Stop ${idx + 1} photo URL`}
                        className="h-9 min-w-0 flex-1 rounded-lg border border-outline-variant bg-surface px-2.5 text-xs"
                      />
                      {stop.image_url && (
                        <button
                          type="button"
                          onClick={() => updateStop(idx, { image_url: '' })}
                          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-red-50 px-2.5 text-[11px] font-semibold text-red-700"
                        >
                          <Trash2 size={12} />
                          <span>Delete Photo</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
