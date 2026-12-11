import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { uploadPublicMedia } from '@/services/adminService';
import { fetchVehicles } from '@/services/catalogService';
import { supabase } from '@/lib/supabase';
import { centavosToPesosInput, formatPeso, pesosToCentavos } from '@/lib/currency';
import { slugify } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { Vehicle, VehicleCategory, VehicleStatus, VehicleTransmission } from '@/types';

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<VehicleCategory>('sedan');
  const [transmission, setTransmission] = useState<VehicleTransmission>('automatic');
  const [seats, setSeats] = useState(4);
  const [ratePesos, setRatePesos] = useState('1500');
  const [driverSurchargePesos, setDriverSurchargePesos] = useState('500');
  const [supportsSelfDrive, setSupportsSelfDrive] = useState(true);
  const [supportsWithDriver, setSupportsWithDriver] = useState(true);
  const [plateNumber, setPlateNumber] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/vehicles/vios.jpg');
  const [galleryUrls, setGalleryUrls] = useState<string[]>(['/images/vehicles/vios.jpg']);
  const [capacityLabel, setCapacityLabel] = useState('1–4 pax');
  const [modelBadge, setModelBadge] = useState('');
  const [bestFor, setBestFor] = useState('');
  const [comfortSpec, setComfortSpec] = useState('');
  const [status, setStatus] = useState<VehicleStatus>('available');
  const [isPublished, setIsPublished] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const list = await fetchVehicles(true);
    setVehicles(list);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  function openCreate() {
    setEditing(null);
    setName('');
    setCategory('sedan');
    setTransmission('automatic');
    setSeats(4);
    setRatePesos('1500');
    setDriverSurchargePesos('500');
    setSupportsSelfDrive(true);
    setSupportsWithDriver(true);
    setPlateNumber('');
    setImageUrl('/images/vehicles/vios.jpg');
    setGalleryUrls(['/images/vehicles/vios.jpg']);
    setCapacityLabel('1–4 pax');
    setModelBadge('2024 Model · Clean');
    setBestFor('');
    setComfortSpec('Dual AC');
    setStatus('available');
    setIsPublished(true);
    setSortOrder(vehicles.length + 1);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(v: Vehicle) {
    setEditing(v);
    setName(v.name);
    setCategory(v.category);
    setTransmission(v.transmission);
    setSeats(v.seats);
    setRatePesos(centavosToPesosInput(v.daily_rate_centavos));
    setDriverSurchargePesos(centavosToPesosInput(v.with_driver_surcharge_centavos));
    setSupportsSelfDrive(v.supports_self_drive);
    setSupportsWithDriver(v.supports_with_driver);
    setPlateNumber(v.plate_number || '');
    setImageUrl(v.image_url);
    setGalleryUrls(v.gallery_urls?.length ? v.gallery_urls : [v.image_url]);
    setCapacityLabel(v.specs?.capacity || `${v.seats} pax`);
    setModelBadge(v.specs?.model_badge || '');
    setBestFor(v.specs?.best_for || '');
    setComfortSpec(v.specs?.aircon || v.specs?.helmet || '');
    setStatus(v.status);
    setIsPublished(v.is_published);
    setSortOrder(v.sort_order);
    setError(null);
    setModalOpen(true);
  }

  async function handleImageUpload(file: File, galleryIdx?: number) {
    setUploading(true);
    setError(null);
    try {
      const { publicUrl } = await uploadPublicMedia('vehicles', file);
      if (typeof galleryIdx === 'number') {
        setGalleryUrls((prev) => prev.map((u, idx) => (idx === galleryIdx ? publicUrl : u)));
      } else if (galleryIdx === -1) {
        setGalleryUrls((prev) => [...prev, publicUrl]);
      } else {
        setImageUrl(publicUrl);
        setGalleryUrls((prev) => (prev.includes(publicUrl) ? prev : [publicUrl, ...prev]));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const cleanGallery = galleryUrls.map((u) => u.trim()).filter(Boolean);
      const payload = {
        slug: editing?.slug || `${slugify(name)}-${Date.now().toString(36).slice(-4)}`,
        name: name.trim(),
        category,
        transmission,
        seats,
        daily_rate_centavos: pesosToCentavos(ratePesos),
        with_driver_surcharge_centavos: pesosToCentavos(driverSurchargePesos),
        supports_self_drive: supportsSelfDrive,
        supports_with_driver: supportsWithDriver,
        plate_number: plateNumber.trim() || null,
        image_url: imageUrl.trim(),
        gallery_urls: cleanGallery.length ? cleanGallery : [imageUrl.trim()],
        specs: {
          ...(editing?.specs ?? {}),
          capacity: capacityLabel.trim(),
          ...(modelBadge.trim() ? { model_badge: modelBadge.trim() } : {}),
          ...(bestFor.trim() ? { best_for: bestFor.trim() } : {}),
          ...(comfortSpec.trim()
            ? category === 'motorbike'
              ? { helmet: comfortSpec.trim() }
              : { aircon: comfortSpec.trim() }
            : {}),
        },
        status,
        is_published: isPublished,
        sort_order: sortOrder,
      };

      const res = editing
        ? await supabase.from('vehicles').update(payload).eq('id', editing.id)
        : await supabase.from('vehicles').insert(payload);

      if (res.error) throw new Error(res.error.message);
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save vehicle.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(v: Vehicle) {
    if (!window.confirm(`Delete ${v.name}?`)) return;
    await supabase.from('vehicles').delete().eq('id', v.id);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Fleet Management
          </h1>
          <p className="text-sm text-muted">
            Edit daily rental rates, self-drive options, availability, and photos.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="floating-control inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Vehicle</span>
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="floating-card h-64 animate-pulse bg-surface-high/60" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => (
            <div key={v.id} className="floating-card p-4 flex flex-col gap-3">
              <div className="aspect-16/10 overflow-hidden rounded-xl bg-surface-high">
                <img src={v.image_url} alt={v.name} className="h-full w-full object-cover" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="primary">{v.category.toUpperCase()}</Badge>
                <Badge tone={v.status === 'available' ? 'success' : 'danger'}>{v.status}</Badge>
                {!v.is_published && <Badge tone="neutral">Hidden</Badge>}
              </div>
              <div>
                <h2 className="font-bold text-primary">{v.name}</h2>
                <p className="text-sm font-extrabold text-secondary tabular-nums-ui">
                  {formatPeso(v.daily_rate_centavos)} / day
                </p>
              </div>
              <div className="mt-auto flex items-center justify-end gap-2 border-t border-outline-variant pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(v)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-outline-variant px-3 text-xs font-semibold text-primary hover:bg-surface-high"
                >
                  <Pencil size={13} aria-hidden="true" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(v)}
                  aria-label={`Delete ${v.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-700 hover:bg-red-100"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Vehicle'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="veh-name" className="block text-xs font-bold text-muted mb-1">
                Vehicle Name *
              </label>
              <input
                id="veh-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              />
            </div>
            <div>
              <label htmlFor="veh-cat" className="block text-xs font-bold text-muted mb-1">
                Category *
              </label>
              <select
                id="veh-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as VehicleCategory)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              >
                <option value="sedan">Sedan</option>
                <option value="mpv">MPV</option>
                <option value="suv">SUV</option>
                <option value="van">Van</option>
                <option value="motorbike">Motorbike</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="veh-rate" className="block text-xs font-bold text-muted mb-1">
                Daily Rate (₱) *
              </label>
              <input
                id="veh-rate"
                type="number"
                required
                min={0}
                value={ratePesos}
                onChange={(e) => setRatePesos(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
              />
            </div>
            <div>
              <label htmlFor="veh-driver-fee" className="block text-xs font-bold text-muted mb-1">
                With-Driver Add-on (₱)
              </label>
              <input
                id="veh-driver-fee"
                type="number"
                min={0}
                value={driverSurchargePesos}
                onChange={(e) => setDriverSurchargePesos(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
              />
            </div>
            <div>
              <label htmlFor="veh-seats" className="block text-xs font-bold text-muted mb-1">
                Seats *
              </label>
              <input
                id="veh-seats"
                type="number"
                required
                min={1}
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="veh-cap" className="block text-xs font-bold text-muted mb-1">
                Capacity Label
              </label>
              <input
                id="veh-cap"
                type="text"
                value={capacityLabel}
                onChange={(e) => setCapacityLabel(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              />
            </div>
            <div>
              <label htmlFor="veh-trans" className="block text-xs font-bold text-muted mb-1">
                Transmission
              </label>
              <select
                id="veh-trans"
                value={transmission}
                onChange={(e) => setTransmission(e.target.value as VehicleTransmission)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              >
                <option value="automatic">Automatic</option>
                <option value="manual">Manual</option>
              </select>
            </div>
            <div>
              <label htmlFor="veh-status" className="block text-xs font-bold text-muted mb-1">
                Status
              </label>
              <select
                id="veh-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as VehicleStatus)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              >
                <option value="available">Available</option>
                <option value="maintenance">Maintenance</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="veh-plate" className="block text-xs font-bold text-muted mb-1">
                Plate No.
              </label>
              <input
                id="veh-plate"
                type="text"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              />
            </div>
            <div>
              <label htmlFor="veh-upload" className="block text-xs font-bold text-muted mb-1">
                Upload WebP Photo
              </label>
              <label
                htmlFor="veh-upload"
                className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-outline bg-surface px-3 text-xs font-semibold text-primary"
              >
                <Upload size={14} className="text-secondary" aria-hidden="true" />
                <span>{uploading ? 'Optimizing…' : 'Choose image'}</span>
                <input
                  id="veh-upload"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleImageUpload(file);
                  }}
                />
              </label>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="veh-badge" className="block text-xs font-bold text-muted mb-1">
                Model Badge
              </label>
              <input
                id="veh-badge"
                type="text"
                placeholder="2024 Model · Clean"
                value={modelBadge}
                onChange={(e) => setModelBadge(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
              />
            </div>
            <div>
              <label htmlFor="veh-best" className="block text-xs font-bold text-muted mb-1">
                Best For Tag
              </label>
              <input
                id="veh-best"
                type="text"
                placeholder="Best for Couples & Countryside"
                value={bestFor}
                onChange={(e) => setBestFor(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
              />
            </div>
            <div>
              <label htmlFor="veh-comfort" className="block text-xs font-bold text-muted mb-1">
                AC / Helmet Note
              </label>
              <input
                id="veh-comfort"
                type="text"
                placeholder="Dual AC / 2 helmets included"
                value={comfortSpec}
                onChange={(e) => setComfortSpec(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-outline-variant bg-surface p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-primary">
                Vehicle Slider Gallery ({galleryUrls.length})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setGalleryUrls((prev) => [...prev, ''])}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-outline-variant bg-surface-low px-3 text-[11px] font-semibold text-primary"
                >
                  <Plus size={12} aria-hidden="true" />
                  <span>Add URL</span>
                </button>
                <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-secondary px-3 text-[11px] font-semibold text-white">
                  <Upload size={12} aria-hidden="true" />
                  <span>{uploading ? 'Uploading…' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) void handleImageUpload(file, -1);
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="space-y-2">
              {galleryUrls.map((url, idx) => (
                <div key={`vg-${idx}`} className="flex items-center gap-2">
                  {url && (
                    <img
                      src={url}
                      alt=""
                      className="h-10 w-14 shrink-0 rounded-lg border border-outline-variant object-cover"
                    />
                  )}
                  <input
                    type="text"
                    value={url}
                    onChange={(e) =>
                      setGalleryUrls((prev) =>
                        prev.map((item, i) => (i === idx ? e.target.value : item))
                      )
                    }
                    placeholder="/images/vehicles/..."
                    aria-label={`Vehicle photo ${idx + 1} URL`}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs"
                  />
                  <label
                    title="Replace photo"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-outline-variant bg-surface-low text-secondary"
                  >
                    <Upload size={13} />
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) void handleImageUpload(file, idx);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={`Delete vehicle photo ${idx + 1}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-700"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
              <input
                type="checkbox"
                checked={supportsSelfDrive}
                onChange={(e) => setSupportsSelfDrive(e.target.checked)}
              />
              Self-Drive Enabled
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
              <input
                type="checkbox"
                checked={supportsWithDriver}
                onChange={(e) => setSupportsWithDriver(e.target.checked)}
              />
              With-Driver Enabled
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Published Publicly
            </label>
          </div>

          {error && <p className="rounded-xl bg-red-50 p-2.5 text-xs text-red-800">{error}</p>}

          <button
            type="submit"
            disabled={saving || uploading}
            className="floating-control h-11 w-full rounded-full bg-secondary text-sm font-semibold text-white"
          >
            {saving ? 'Saving…' : 'Save Vehicle'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
