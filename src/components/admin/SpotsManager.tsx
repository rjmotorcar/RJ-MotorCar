import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { uploadPublicMedia } from '@/services/adminService';
import { fetchSpots, fetchTours } from '@/services/catalogService';
import { supabase } from '@/lib/supabase';
import { cn, slugify } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { Spot } from '@/types';

const SPOT_CATEGORIES = [
  'Heritage',
  'Nature',
  'Marine & Island',
  'Adventure',
  'Wildlife',
  'Dining & Culture',
  'Botanical Garden',
  'Resort & Leisure',
  'Geological Wonder',
];

export function SpotsManager() {
  const [spots, setSpots] = useState<Spot[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [photoFilter, setPhotoFilter] = useState<'all' | 'missing_photo'>('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add Spot Form
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMunicipality, setNewMunicipality] = useState('Bohol');
  const [newCategory, setNewCategory] = useState('Nature');
  const [newSummary, setNewSummary] = useState('');
  const [newFee, setNewFee] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newPublished, setNewPublished] = useState(true);

  // Edit Spot Modal
  const [editing, setEditing] = useState<Spot | null>(null);
  const [editName, setEditName] = useState('');
  const [editMunicipality, setEditMunicipality] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editFee, setEditFee] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editPublished, setEditPublished] = useState(true);

  async function load() {
    setLoading(true);
    const list = await fetchSpots(true);
    setSpots(list);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  const missingPhotoCount = useMemo(
    () => spots.filter((s) => !s.image_url?.trim()).length,
    [spots]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return spots.filter((s) => {
      if (photoFilter === 'missing_photo' && s.image_url?.trim()) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.municipality.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [spots, search, photoFilter]);

  function openEdit(sp: Spot) {
    setEditing(sp);
    setEditName(sp.name);
    setEditMunicipality(sp.municipality);
    setEditCategory(sp.category);
    setEditSummary(sp.summary);
    setEditFee(sp.entrance_fee_label || '');
    setEditImageUrl(sp.image_url || '');
    setEditPublished(sp.is_published);
    setError(null);
  }

  async function handleQuickPhotoUpload(spot: Spot, file: File) {
    setBusyKey(`upload-${spot.id}`);
    setError(null);
    setStatusMsg(null);
    try {
      const { publicUrl } = await uploadPublicMedia('spots', file);
      const { error: updErr } = await supabase
        .from('spots')
        .update({ image_url: publicUrl })
        .eq('id', spot.id);
      if (updErr) throw new Error(updErr.message);
      setStatusMsg(`Updated photo for ${spot.name}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload spot photo.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleClearPhoto(spot: Spot) {
    setBusyKey(`clear-${spot.id}`);
    setError(null);
    try {
      const { error: updErr } = await supabase
        .from('spots')
        .update({ image_url: '' })
        .eq('id', spot.id);
      if (updErr) throw new Error(updErr.message);
      setStatusMsg(`Removed photo for ${spot.name}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove spot photo.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleAddSpot(e: FormEvent) {
    e.preventDefault();
    setBusyKey('add');
    setError(null);
    setStatusMsg(null);
    try {
      const { error: insErr } = await supabase.from('spots').insert({
        slug: `${slugify(newName)}-${Date.now().toString(36).slice(-4)}`,
        name: newName.trim(),
        municipality: newMunicipality.trim() || 'Bohol',
        category: newCategory.trim() || 'Nature',
        summary: newSummary.trim() || `${newName.trim()} tour destination in Bohol.`,
        entrance_fee_label: newFee.trim() || null,
        image_url: newImageUrl.trim(),
        is_published: newPublished,
        sort_order: spots.length + 1,
      });
      if (insErr) throw new Error(insErr.message);
      setNewName('');
      setNewSummary('');
      setNewFee('');
      setNewImageUrl('');
      setAddOpen(false);
      setStatusMsg('Added new spot.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add spot.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusyKey('edit');
    setError(null);
    try {
      const { error: updErr } = await supabase
        .from('spots')
        .update({
          name: editName.trim(),
          municipality: editMunicipality.trim() || 'Bohol',
          category: editCategory.trim() || 'Nature',
          summary: editSummary.trim(),
          entrance_fee_label: editFee.trim() || null,
          image_url: editImageUrl.trim(),
          is_published: editPublished,
        })
        .eq('id', editing.id);
      if (updErr) throw new Error(updErr.message);
      setStatusMsg(`Saved changes to ${editName.trim()}.`);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update spot.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSyncFromTours() {
    setBusyKey('sync');
    setError(null);
    setStatusMsg(null);
    try {
      const tours = await fetchTours(true);
      const existingList = spots.map((s) => s.name.trim().toLowerCase());
      const existingSlugs = new Set(spots.map((s) => s.slug));
      const toInsert: Array<Record<string, unknown>> = [];
      let order = spots.length + 1;

      for (const tour of tours) {
        for (const stop of tour.stops) {
          const cleanName = stop.name.trim();
          const key = cleanName.toLowerCase();
          if (!cleanName) continue;
          const alreadyExists = existingList.some(
            (ex) => ex === key || ex.includes(key) || key.includes(ex)
          );
          if (alreadyExists) continue;
          existingList.push(key);

          let slug = slugify(cleanName) || `spot-${order}`;
          if (existingSlugs.has(slug)) {
            slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
          }
          existingSlugs.add(slug);

          toInsert.push({
            slug,
            name: cleanName,
            municipality: 'Bohol',
            category: tour.kind === 'boat' ? 'Marine & Island' : 'Tour Stop',
            summary: stop.note?.trim() || `Featured stop on ${tour.name}.`,
            entrance_fee_label: stop.fee_label?.trim() || null,
            image_url: stop.image_url?.trim() || '',
            is_published: true,
            sort_order: order++,
          });
        }
      }

      if (toInsert.length === 0) {
        setStatusMsg('All tour package stops are already listed in Spots.');
      } else {
        const { error: insErr } = await supabase.from('spots').insert(toInsert);
        if (insErr) throw new Error(insErr.message);
        setStatusMsg(`Imported ${toInsert.length} missing stop(s) from tour packages.`);
        await load();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync tour stops.');
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search spots…"
              aria-label="Search spots"
              className="h-9 w-52 rounded-full border border-outline-variant bg-surface pl-8 pr-3 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setPhotoFilter('all')}
            className={cn(
              'h-9 rounded-full px-3 text-xs font-semibold',
              photoFilter === 'all'
                ? 'bg-primary text-white'
                : 'border border-outline-variant bg-surface text-primary'
            )}
          >
            All ({spots.length})
          </button>
          <button
            type="button"
            onClick={() => setPhotoFilter('missing_photo')}
            className={cn(
              'h-9 rounded-full px-3 text-xs font-semibold',
              photoFilter === 'missing_photo'
                ? 'bg-tertiary text-white'
                : 'border border-outline-variant bg-surface text-primary'
            )}
          >
            Needs Photo ({missingPhotoCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyKey === 'sync'}
            onClick={() => void handleSyncFromTours()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-3.5 text-xs font-semibold text-primary hover:bg-surface-high disabled:opacity-50"
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>{busyKey === 'sync' ? 'Syncing…' : 'Sync Tour Stops'}</span>
          </button>
          <button
            type="button"
            onClick={() => setAddOpen((v) => !v)}
            className="floating-control inline-flex h-9 items-center gap-1.5 rounded-full bg-secondary px-4 text-xs font-semibold text-white"
          >
            <Plus size={14} aria-hidden="true" />
            <span>{addOpen ? 'Close Form' : 'Add Spot'}</span>
          </button>
        </div>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}</p>}
      {statusMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-secondary-container/60 p-3 text-xs font-semibold text-on-secondary-container"
        >
          <CheckCircle2 size={15} /> {statusMsg}
        </div>
      )}

      {addOpen && (
        <form
          onSubmit={handleAddSpot}
          className="rounded-2xl border border-outline-variant bg-surface p-4 space-y-3 text-sm"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Add New Spot</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Spot name *"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="h-10 rounded-xl border border-outline-variant bg-surface-low px-3 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Municipality"
              value={newMunicipality}
              onChange={(e) => setNewMunicipality(e.target.value)}
              className="h-10 rounded-xl border border-outline-variant bg-surface-low px-3 text-xs"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              aria-label="Spot category"
              className="h-10 rounded-xl border border-outline-variant bg-surface-low px-3 text-xs"
            >
              {SPOT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Short 1-line summary *"
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              className="sm:col-span-2 h-10 rounded-xl border border-outline-variant bg-surface-low px-3 text-xs"
            />
            <input
              type="text"
              placeholder="Entrance fee note (optional)"
              value={newFee}
              onChange={(e) => setNewFee(e.target.value)}
              className="h-10 rounded-xl border border-outline-variant bg-surface-low px-3 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
              <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-outline bg-surface-low px-3 text-xs font-semibold">
                <Upload size={13} className="text-secondary" aria-hidden="true" />
                <span>{busyKey === 'new-upload' ? 'Uploading…' : 'Upload Photo (optional)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    setBusyKey('new-upload');
                    try {
                      const res = await uploadPublicMedia('spots', f);
                      setNewImageUrl(res.publicUrl);
                    } finally {
                      setBusyKey(null);
                    }
                  }}
                />
              </label>
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Or paste photo URL (leave blank if none yet)"
                className="h-9 min-w-[200px] flex-1 rounded-xl border border-outline-variant bg-surface-low px-3 text-xs"
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                <input
                  type="checkbox"
                  checked={newPublished}
                  onChange={(e) => setNewPublished(e.target.checked)}
                />
                Published
              </label>
              <button
                type="submit"
                disabled={busyKey === 'add'}
                className="floating-control h-9 rounded-full bg-secondary px-4 text-xs font-semibold text-white"
              >
                {busyKey === 'add' ? 'Saving…' : 'Save Spot'}
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl bg-surface-high/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="rounded-xl border border-outline-variant bg-surface p-6 text-center text-xs text-muted">
          No spots match the current filter.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((sp) => (
            <div
              key={sp.id}
              className="flex items-start gap-3 rounded-2xl border border-outline-variant bg-surface p-3.5"
            >
              <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-outline-variant bg-surface-high">
                {sp.image_url ? (
                  <>
                    <img
                      src={sp.image_url}
                      alt={sp.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => void handleClearPhoto(sp)}
                      aria-label={`Remove photo for ${sp.name}`}
                      title="Delete photo"
                      className="absolute right-1 top-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow-xs"
                    >
                      <X size={11} />
                    </button>
                  </>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-[10px] text-muted">
                    <ImageIcon size={14} aria-hidden="true" />
                    <span>No photo</span>
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1">
                  <Badge tone="secondary">{sp.municipality}</Badge>
                  <Badge tone="neutral">{sp.category}</Badge>
                  {!sp.is_published && <Badge tone="danger">Hidden</Badge>}
                </div>
                <p className="truncate text-sm font-bold text-primary">{sp.name}</p>
                <p className="truncate text-xs text-muted">{sp.summary}</p>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-outline-variant bg-surface-low px-2.5 text-[11px] font-semibold text-primary hover:bg-surface-high">
                    <Upload size={11} className="text-secondary" aria-hidden="true" />
                    <span>
                      {busyKey === `upload-${sp.id}`
                        ? 'Uploading…'
                        : sp.image_url
                          ? 'Replace Photo'
                          : 'Upload Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) void handleQuickPhotoUpload(sp, file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => openEdit(sp)}
                    className="inline-flex h-7 items-center gap-1 rounded-full border border-outline-variant bg-surface-low px-2.5 text-[11px] font-semibold text-primary hover:bg-surface-high"
                  >
                    <Pencil size={11} aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete "${sp.name}" from Spots?`)) return;
                      await supabase.from('spots').delete().eq('id', sp.id);
                      await load();
                    }}
                    aria-label={`Delete ${sp.name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-50 text-red-700"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Edit ${editing.name}` : 'Edit Spot'}
      >
        {editing && (
          <form onSubmit={handleSaveEdit} className="space-y-3 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ed-sp-name" className="block text-xs font-bold text-muted mb-1">
                  Spot Name *
                </label>
                <input
                  id="ed-sp-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
                />
              </div>
              <div>
                <label htmlFor="ed-sp-muni" className="block text-xs font-bold text-muted mb-1">
                  Municipality *
                </label>
                <input
                  id="ed-sp-muni"
                  type="text"
                  required
                  value={editMunicipality}
                  onChange={(e) => setEditMunicipality(e.target.value)}
                  className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ed-sp-cat" className="block text-xs font-bold text-muted mb-1">
                  Category *
                </label>
                <input
                  id="ed-sp-cat"
                  type="text"
                  required
                  list="spot-category-list"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
                />
                <datalist id="spot-category-list">
                  {SPOT_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label htmlFor="ed-sp-fee" className="block text-xs font-bold text-muted mb-1">
                  Entrance / Fee Note
                </label>
                <input
                  id="ed-sp-fee"
                  type="text"
                  value={editFee}
                  onChange={(e) => setEditFee(e.target.value)}
                  className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ed-sp-sum" className="block text-xs font-bold text-muted mb-1">
                Short Summary *
              </label>
              <input
                id="ed-sp-sum"
                type="text"
                required
                value={editSummary}
                onChange={(e) => setEditSummary(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              />
            </div>

            <div className="rounded-xl border border-outline-variant bg-surface p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-primary">Spot Photo</span>
                <div className="flex items-center gap-1.5">
                  {editImageUrl && (
                    <button
                      type="button"
                      onClick={() => setEditImageUrl('')}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-red-50 px-2.5 text-[11px] font-semibold text-red-700"
                    >
                      <Trash2 size={11} /> Remove
                    </button>
                  )}
                  <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-secondary px-3 text-[11px] font-semibold text-white">
                    <Upload size={11} />
                    <span>{busyKey === 'edit-upload' ? 'Uploading…' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        setBusyKey('edit-upload');
                        try {
                          const res = await uploadPublicMedia('spots', f);
                          setEditImageUrl(res.publicUrl);
                        } finally {
                          setBusyKey(null);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <input
                type="text"
                value={editImageUrl}
                onChange={(e) => setEditImageUrl(e.target.value)}
                placeholder="Photo URL (leave blank if no picture yet)"
                className="h-9 w-full rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
              <input
                type="checkbox"
                checked={editPublished}
                onChange={(e) => setEditPublished(e.target.checked)}
              />
              Published on /spots page
            </label>

            <button
              type="submit"
              disabled={busyKey === 'edit'}
              className="floating-control h-11 w-full rounded-full bg-secondary text-sm font-semibold text-white"
            >
              {busyKey === 'edit' ? 'Saving…' : 'Save Spot'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
