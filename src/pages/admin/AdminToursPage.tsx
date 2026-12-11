import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { TourMediaStopsEditor } from '@/components/admin/TourMediaStopsEditor';
import { fetchTours } from '@/services/catalogService';
import { supabase } from '@/lib/supabase';
import { centavosToPesosInput, formatPeso, pesosToCentavos } from '@/lib/currency';
import { slugify } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { TourAddon, TourKind, TourPackage, TourStop, TourTier } from '@/types';

export default function AdminToursPage() {
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [loading, setLoading] = useState(true);

  const [tourModal, setTourModal] = useState(false);
  const [editingTour, setEditingTour] = useState<TourPackage | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<TourKind>('vehicle');
  const [blurb, setBlurb] = useState('');
  const [heroUrl, setHeroUrl] = useState('/images/6.jpg.webp');
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [galleryUrls, setGalleryUrls] = useState<string[]>(['/images/6.jpg.webp']);
  const [inclusionsText, setInclusionsText] = useState('');
  const [durationLabel, setDurationLabel] = useState('8–9 Hours');
  const [badgeLabel, setBadgeLabel] = useState('Driver-Guide & Photographer');
  const [exclusionsNote, setExclusionsNote] = useState('');
  const [stops, setStops] = useState<TourStop[]>([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  // Tiers & Add-ons Manager Modal
  const [ratesTour, setRatesTour] = useState<TourPackage | null>(null);
  const [tierLabel, setTierLabel] = useState('');
  const [tierPax, setTierPax] = useState('');
  const [tierPesos, setTierPesos] = useState('');
  const [addonGroup, setAddonGroup] = useState('Optional Add-on');
  const [addonLabel, setAddonLabel] = useState('');
  const [addonPesos, setAddonPesos] = useState('');
  const [addonIsQty, setAddonIsQty] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const list = await fetchTours(true);
    setTours(list);
    setRatesTour((prev) => (prev ? list.find((t) => t.id === prev.id) ?? null : null));
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  function openCreate() {
    setEditingTour(null);
    setName('');
    setKind('vehicle');
    setBlurb('');
    setHeroUrl('/images/6.jpg.webp');
    setPosterUrl(null);
    setGalleryUrls(['/images/6.jpg.webp']);
    setInclusionsText('Driver (guide & photographer), Pick-up / drop-off');
    setDurationLabel('8–9 Hours');
    setBadgeLabel('Driver-Guide & Photographer');
    setExclusionsNote('Fuel, entrance fees, and meals (paid directly at stops).');
    setStops([]);
    setIsFeatured(false);
    setIsPublished(true);
    setError(null);
    setTourModal(true);
  }

  function openEdit(t: TourPackage) {
    setEditingTour(t);
    setName(t.name);
    setKind(t.kind);
    setBlurb(t.blurb);
    setHeroUrl(t.hero_image_url);
    setPosterUrl(t.poster_url ?? null);
    setGalleryUrls(t.gallery_urls?.length ? t.gallery_urls : [t.hero_image_url]);
    setInclusionsText(t.inclusions.join(', '));
    setDurationLabel(t.duration_label || '');
    setBadgeLabel(t.badge_label || '');
    setExclusionsNote(t.exclusions_note || '');
    setStops(
      t.stops.map((s) => ({
        name: s.name,
        fee_label: s.fee_label || '',
        note: s.note || '',
        image_url: s.image_url || '',
      }))
    );
    setIsFeatured(t.is_featured);
    setIsPublished(t.is_published);
    setError(null);
    setTourModal(true);
  }

  async function handleSaveTour(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const inclusions = inclusionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const cleanedStops: TourStop[] = stops
        .filter((s) => s.name.trim())
        .map((s) => ({
          name: s.name.trim(),
          ...(s.fee_label?.trim() ? { fee_label: s.fee_label.trim() } : {}),
          ...(s.note?.trim() ? { note: s.note.trim() } : {}),
          ...(s.image_url?.trim() ? { image_url: s.image_url.trim() } : {}),
        }));
      const cleanGallery = galleryUrls.map((u) => u.trim()).filter(Boolean);

      const payload = {
        slug: editingTour?.slug || `${slugify(name)}-${Date.now().toString(36).slice(-4)}`,
        name: name.trim(),
        kind,
        blurb: blurb.trim(),
        poster_url: posterUrl?.trim() || null,
        hero_image_url: heroUrl.trim(),
        gallery_urls: cleanGallery.length ? cleanGallery : [heroUrl.trim()],
        inclusions,
        duration_label: durationLabel.trim() || null,
        badge_label: badgeLabel.trim() || null,
        exclusions_note: exclusionsNote.trim() || null,
        stops: cleanedStops,
        is_featured: isFeatured,
        is_published: isPublished,
        sort_order: editingTour?.sort_order ?? tours.length + 1,
      };

      const res = editingTour
        ? await supabase.from('tour_packages').update(payload).eq('id', editingTour.id)
        : await supabase.from('tour_packages').insert(payload);

      if (res.error) throw new Error(res.error.message);
      setTourModal(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save tour.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTour(t: TourPackage) {
    if (!window.confirm(`Delete tour "${t.name}"?`)) return;
    await supabase.from('tour_packages').delete().eq('id', t.id);
    await load();
  }

  async function handleAddTier(e: FormEvent) {
    e.preventDefault();
    if (!ratesTour) return;
    await supabase.from('tour_tiers').insert({
      tour_id: ratesTour.id,
      code: slugify(`${tierLabel}-${tierPax}`),
      label: tierLabel.trim(),
      pax_label: tierPax.trim(),
      price_centavos: pesosToCentavos(tierPesos),
      sort_order: (ratesTour.tiers?.length ?? 0) + 1,
    });
    setTierLabel('');
    setTierPax('');
    setTierPesos('');
    await load();
  }

  async function handleUpdateTierPrice(tier: TourTier, pesosStr: string) {
    const val = pesosToCentavos(pesosStr);
    if (val < 0) return;
    await supabase.from('tour_tiers').update({ price_centavos: val }).eq('id', tier.id);
    await load();
  }

  async function handleDeleteTier(id: string) {
    await supabase.from('tour_tiers').delete().eq('id', id);
    await load();
  }

  async function handleAddAddon(e: FormEvent) {
    e.preventDefault();
    if (!ratesTour) return;
    await supabase.from('tour_addons').insert({
      tour_id: ratesTour.id,
      group_label: addonGroup.trim(),
      label: addonLabel.trim(),
      price_centavos: pesosToCentavos(addonPesos),
      is_quantity: addonIsQty,
      max_qty: addonIsQty ? 16 : 1,
      sort_order: (ratesTour.addons?.length ?? 0) + 1,
    });
    setAddonLabel('');
    setAddonPesos('');
    await load();
  }

  async function handleDeleteAddon(addon: TourAddon) {
    await supabase.from('tour_addons').delete().eq('id', addon.id);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Tour Packages &amp; Rates
          </h1>
          <p className="text-sm text-muted">
            Adjust tour package details, tier rates (Sedan/MPV/Van/Boat), and add-ons.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="floating-control inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Tour</span>
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="floating-card h-28 animate-pulse bg-surface-high/60" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {tours.map((t) => (
            <div key={t.id} className="floating-card p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
                    <Badge tone="secondary">{t.kind}</Badge>
                    {t.duration_label && <Badge tone="neutral">{t.duration_label}</Badge>}
                    <Badge tone="neutral">{t.tiers?.length ?? 0} tiers</Badge>
                    {!t.is_published && <Badge tone="danger">Hidden</Badge>}
                  </div>
                  <h2 className="text-lg font-bold text-primary">{t.name}</h2>
                  <p className="text-xs text-muted line-clamp-2">{t.blurb}</p>
                </div>
                <img
                  src={t.hero_image_url}
                  alt={t.name}
                  className="h-16 w-24 shrink-0 rounded-xl object-cover border border-outline-variant"
                />
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                {(t.tiers ?? []).map((tr) => (
                  <span key={tr.id} className="rounded-lg bg-surface px-2.5 py-1 font-semibold tabular-nums-ui">
                    {tr.pax_label}: {formatPeso(tr.price_centavos)}
                  </span>
                ))}
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-outline-variant pt-3">
                <button
                  type="button"
                  onClick={() => setRatesTour(t)}
                  className="inline-flex h-9 items-center rounded-full bg-primary-container px-3.5 text-xs font-semibold text-on-primary-container"
                >
                  Edit Rates &amp; Add-ons
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(t)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-outline-variant px-3 text-xs font-semibold text-primary"
                >
                  <Pencil size={13} aria-hidden="true" /> Details
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteTour(t)}
                  aria-label={`Delete ${t.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-700"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tour Details Modal */}
      <Modal
        open={tourModal}
        onClose={() => setTourModal(false)}
        title={editingTour ? `Edit ${editingTour.name}` : 'Add Tour Package'}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSaveTour} className="space-y-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tour-name" className="block text-xs font-bold text-muted mb-1">
                Tour Name *
              </label>
              <input
                id="tour-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              />
            </div>
            <div>
              <label htmlFor="tour-kind" className="block text-xs font-bold text-muted mb-1">
                Type
              </label>
              <select
                id="tour-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as TourKind)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
              >
                <option value="vehicle">Land Tour (Vehicle)</option>
                <option value="boat">Island Hopping (Boat)</option>
                <option value="mixed">Specialty / Mixed</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tour-blurb" className="block text-xs font-bold text-muted mb-1">
              Short Summary *
            </label>
            <input
              id="tour-blurb"
              type="text"
              required
              value={blurb}
              onChange={(e) => setBlurb(e.target.value)}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>

          <div>
            <label htmlFor="tour-inc" className="block text-xs font-bold text-muted mb-1">
              Inclusions (comma-separated)
            </label>
            <input
              id="tour-inc"
              type="text"
              value={inclusionsText}
              onChange={(e) => setInclusionsText(e.target.value)}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tour-dur" className="block text-xs font-bold text-muted mb-1">
                Duration Label
              </label>
              <input
                id="tour-dur"
                type="text"
                placeholder="8–9 Hours / Full Day"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
              />
            </div>
            <div>
              <label htmlFor="tour-badge" className="block text-xs font-bold text-muted mb-1">
                Highlight Badge
              </label>
              <input
                id="tour-badge"
                type="text"
                placeholder="Driver-Guide & Photographer"
                value={badgeLabel}
                onChange={(e) => setBadgeLabel(e.target.value)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tour-exc" className="block text-xs font-bold text-muted mb-1">
              Exclusions Note (Fuel, entrances, meals)
            </label>
            <input
              id="tour-exc"
              type="text"
              placeholder="Fuel, entrance fees, and meals (paid directly at stops)."
              value={exclusionsNote}
              onChange={(e) => setExclusionsNote(e.target.value)}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
            />
          </div>

          <TourMediaStopsEditor
            heroUrl={heroUrl}
            onHeroUrlChange={setHeroUrl}
            posterUrl={posterUrl}
            onPosterUrlChange={setPosterUrl}
            galleryUrls={galleryUrls}
            onGalleryUrlsChange={setGalleryUrls}
            stops={stops}
            onStopsChange={setStops}
            onError={setError}
          />

          <div className="flex gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured on Home
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Published
            </label>
          </div>

          {error && <p className="rounded-xl bg-red-50 p-2.5 text-xs text-red-800">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="floating-control h-11 w-full rounded-full bg-secondary text-sm font-semibold text-white"
          >
            {busy ? 'Saving…' : 'Save Tour'}
          </button>
        </form>
      </Modal>

      {/* Tiers & Add-ons Modal */}
      <Modal
        open={Boolean(ratesTour)}
        onClose={() => setRatesTour(null)}
        title={`Rates & Add-ons · ${ratesTour?.name || ''}`}
      >
        {ratesTour && (
          <div className="space-y-6 text-sm">
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                Rate Tiers
              </h3>
              {(ratesTour.tiers ?? []).map((tier) => (
                <div
                  key={tier.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-outline-variant bg-surface p-2.5"
                >
                  <div className="text-xs font-semibold text-primary">
                    {tier.label} ({tier.pax_label})
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      defaultValue={centavosToPesosInput(tier.price_centavos)}
                      onBlur={(e) => void handleUpdateTierPrice(tier, e.target.value)}
                      aria-label={`Price for ${tier.label} ${tier.pax_label}`}
                      className="h-9 w-28 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs font-bold tabular-nums-ui"
                    />
                    <button
                      type="button"
                      onClick={() => void handleDeleteTier(tier.id)}
                      aria-label={`Remove ${tier.label}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-700"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}

              <form onSubmit={handleAddTier} className="grid gap-2 sm:grid-cols-4 pt-1">
                <input
                  type="text"
                  required
                  placeholder="Tier (Sedan)"
                  value={tierLabel}
                  onChange={(e) => setTierLabel(e.target.value)}
                  className="h-9 rounded-lg border border-outline-variant bg-surface px-2.5 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Pax (1–4 pax)"
                  value={tierPax}
                  onChange={(e) => setTierPax(e.target.value)}
                  className="h-9 rounded-lg border border-outline-variant bg-surface px-2.5 text-xs"
                />
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="Price ₱"
                  value={tierPesos}
                  onChange={(e) => setTierPesos(e.target.value)}
                  className="h-9 rounded-lg border border-outline-variant bg-surface px-2.5 text-xs tabular-nums-ui"
                />
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-primary text-xs font-semibold text-white"
                >
                  Add Tier
                </button>
              </form>
            </div>

            <div className="space-y-2.5 border-t border-outline-variant pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                Optional Add-ons
              </h3>
              {(ratesTour.addons ?? []).map((addon) => (
                <div
                  key={addon.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-outline-variant bg-surface p-2.5 text-xs"
                >
                  <span>
                    <strong>{addon.label}</strong> ({addon.group_label}) ·{' '}
                    <span className="tabular-nums-ui">{formatPeso(addon.price_centavos)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAddon(addon)}
                    aria-label={`Delete ${addon.label}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-700"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}

              <form onSubmit={handleAddAddon} className="grid gap-2 sm:grid-cols-4 pt-1">
                <input
                  type="text"
                  required
                  placeholder="Group"
                  value={addonGroup}
                  onChange={(e) => setAddonGroup(e.target.value)}
                  className="h-9 rounded-lg border border-outline-variant bg-surface px-2.5 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Add-on label"
                  value={addonLabel}
                  onChange={(e) => setAddonLabel(e.target.value)}
                  className="h-9 rounded-lg border border-outline-variant bg-surface px-2.5 text-xs"
                />
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="Price ₱"
                  value={addonPesos}
                  onChange={(e) => setAddonPesos(e.target.value)}
                  className="h-9 rounded-lg border border-outline-variant bg-surface px-2.5 text-xs tabular-nums-ui"
                />
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1 text-[11px] font-semibold">
                    <input
                      type="checkbox"
                      checked={addonIsQty}
                      onChange={(e) => setAddonIsQty(e.target.checked)}
                    />
                    Qty
                  </label>
                  <button
                    type="submit"
                    className="h-9 flex-1 rounded-lg bg-secondary text-xs font-semibold text-white"
                  >
                    Add
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
