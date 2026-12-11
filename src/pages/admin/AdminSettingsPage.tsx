import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Compass, MapPin, Upload } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { HomeContentEditor } from '@/components/admin/HomeContentEditor';
import { SpotsManager } from '@/components/admin/SpotsManager';
import { TourMediaStopsEditor } from '@/components/admin/TourMediaStopsEditor';
import { updateSiteSettings, uploadPublicMedia } from '@/services/adminService';
import { fetchTours } from '@/services/catalogService';
import { supabase } from '@/lib/supabase';
import { centavosToPesosInput, pesosToCentavos } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { PublicSectionsConfig, SiteSettings, TourPackage, TourStop } from '@/types';

const SECTION_LABELS: { key: keyof PublicSectionsConfig; label: string }[] = [
  { key: 'vehicles', label: 'Vehicles Catalog' },
  { key: 'tours', label: 'Tours & Packages' },
  { key: 'gallery', label: 'Photo Gallery' },
  { key: 'spots', label: 'Spots to Visit' },
  { key: 'foods', label: 'Local Foods Guide' },
  { key: 'deals', label: 'Deals & Promos' },
  { key: 'news', label: 'News & Updates' },
  { key: 'video', label: 'Bohol Highlight Video' },
];

export default function AdminSettingsPage() {
  const { user } = useAuth();
  const { settings, setLocalSettings } = useSiteSettings();
  const [form, setForm] = useState<SiteSettings>(settings);
  const [otherPhonesText, setOtherPhonesText] = useState(settings.other_phones.join(', '));
  const [aboutHighlightsText, setAboutHighlightsText] = useState(
    settings.about_info.highlights.join('\n')
  );
  const [depositPesos, setDepositPesos] = useState(
    centavosToPesosInput(settings.booking_rules.self_drive_deposit_centavos)
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [tours, setTours] = useState<TourPackage[]>([]);
  const [selectedTourId, setSelectedTourId] = useState<string>('');
  const [tourHeroUrl, setTourHeroUrl] = useState('');
  const [tourPosterUrl, setTourPosterUrl] = useState<string | null>(null);
  const [tourGalleryUrls, setTourGalleryUrls] = useState<string[]>([]);
  const [tourStops, setTourStops] = useState<TourStop[]>([]);
  const [savingTourMedia, setSavingTourMedia] = useState(false);
  const [tourMediaMsg, setTourMediaMsg] = useState<string | null>(null);
  const [tourMediaError, setTourMediaError] = useState<string | null>(null);

  function loadTourDraft(t: TourPackage) {
    setSelectedTourId(t.id);
    setTourHeroUrl(t.hero_image_url);
    setTourPosterUrl(t.poster_url ?? null);
    setTourGalleryUrls(t.gallery_urls?.length ? t.gallery_urls : [t.hero_image_url]);
    setTourStops(
      t.stops.map((s) => ({
        name: s.name,
        fee_label: s.fee_label || '',
        note: s.note || '',
        image_url: s.image_url || '',
      }))
    );
    setTourMediaMsg(null);
    setTourMediaError(null);
  }

  useEffect(() => {
    void fetchTours(true).then((list) => {
      setTours(list);
      if (list.length > 0) loadTourDraft(list[0]);
    });
  }, []);

  async function handleSaveTourMedia() {
    if (!selectedTourId) return;
    setSavingTourMedia(true);
    setTourMediaError(null);
    setTourMediaMsg(null);
    try {
      const cleanedStops: TourStop[] = tourStops
        .filter((s) => s.name.trim())
        .map((s) => ({
          name: s.name.trim(),
          ...(s.fee_label?.trim() ? { fee_label: s.fee_label.trim() } : {}),
          ...(s.note?.trim() ? { note: s.note.trim() } : {}),
          ...(s.image_url?.trim() ? { image_url: s.image_url.trim() } : {}),
        }));
      const cleanGallery = tourGalleryUrls.map((u) => u.trim()).filter(Boolean);
      const nextHero = tourHeroUrl.trim() || cleanGallery[0] || '/images/6.jpg.webp';

      const { error: updErr } = await supabase
        .from('tour_packages')
        .update({
          hero_image_url: nextHero,
          poster_url: tourPosterUrl?.trim() || null,
          gallery_urls: cleanGallery.length ? cleanGallery : [nextHero],
          stops: cleanedStops,
        })
        .eq('id', selectedTourId);

      if (updErr) throw new Error(updErr.message);

      const refreshed = await fetchTours(true);
      setTours(refreshed);
      const match = refreshed.find((t) => t.id === selectedTourId);
      if (match) loadTourDraft(match);
      setTourMediaMsg('Tour photos and itinerary stops saved.');
    } catch (err) {
      setTourMediaError(err instanceof Error ? err.message : 'Unable to save tour photos.');
    } finally {
      setSavingTourMedia(false);
    }
  }

  useEffect(() => {
    setForm(settings);
    setOtherPhonesText(settings.other_phones.join(', '));
    setAboutHighlightsText(settings.about_info.highlights.join('\n'));
    setDepositPesos(centavosToPesosInput(settings.booking_rules.self_drive_deposit_centavos));
  }, [settings]);

  function toggleSection(key: keyof PublicSectionsConfig) {
    setForm((prev) => ({
      ...prev,
      public_sections: {
        ...prev.public_sections,
        [key]: !prev.public_sections[key],
      },
    }));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const updated = await updateSiteSettings({
        business_name: form.business_name.trim(),
        tagline: form.tagline.trim(),
        hero_title: form.hero_title.trim(),
        hero_subtitle: form.hero_subtitle.trim(),
        hero_image_url: form.hero_image_url,
        ticker_text: form.ticker_text.trim(),
        ticker_enabled: form.ticker_enabled,
        contact_name: form.contact_name.trim(),
        primary_phone: form.primary_phone.trim(),
        secondary_phone: form.secondary_phone.trim(),
        whatsapp_number: form.whatsapp_number.trim(),
        other_phones: otherPhonesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        contact_email: form.contact_email.trim(),
        address: form.address.trim(),
        facebook_url: form.facebook_url.trim(),
        map_embed_url: form.map_embed_url.trim(),
        video_embed_url: form.video_embed_url.trim(),
        public_sections: form.public_sections,
        booking_rules: {
          ...form.booking_rules,
          self_drive_deposit_centavos: pesosToCentavos(depositPesos),
        },
        payment_instructions: form.payment_instructions,
        about_info: {
          headline: form.about_info.headline.trim(),
          subtitle: form.about_info.subtitle.trim(),
          story: form.about_info.story.trim(),
          highlights: aboutHighlightsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          operating_hours: form.about_info.operating_hours.trim(),
          pickup_notes: form.about_info.pickup_notes.trim(),
          instagram_url: form.about_info.instagram_url?.trim() || '',
          tiktok_url: form.about_info.tiktok_url?.trim() || '',
          messenger_url: form.about_info.messenger_url?.trim() || '',
          team_members: (form.about_info.team_members ?? []).filter((m) => m.name.trim()),
        },
        home_content: {
          ...form.home_content,
          trust_badge: form.home_content.trust_badge.trim(),
          spotlight_badge: form.home_content.spotlight_badge.trim(),
          spotlight_title: form.home_content.spotlight_title.trim(),
          spotlight_description: form.home_content.spotlight_description.trim(),
          pickup_hubs: form.home_content.pickup_hubs.filter(Boolean),
          reviews: form.home_content.reviews.filter((r) => r.author.trim() && r.quote.trim()),
          multi_day_combos: form.home_content.multi_day_combos.filter((c) => c.title.trim()),
        },
        updated_by: user?.id ?? null,
      });
      setLocalSettings(updated);
      setSavedMsg('Public site settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Admin Settings &amp; Public Visibility
          </h1>
          <p className="text-sm text-muted">
            Control what appears publicly, hero branding, contacts, and booking rules without code changes.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving || uploading}
          className="floating-control h-11 rounded-full bg-secondary px-6 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}</p>}
      {savedMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-secondary-container/60 p-3 text-xs font-semibold text-on-secondary-container"
        >
          <CheckCircle2 size={15} /> {savedMsg}
        </div>
      )}

      {/* Public Visibility Toggles */}
      <section className="floating-card p-5 space-y-3">
        <h2 className="text-base font-bold text-primary">Public View Toggles</h2>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {SECTION_LABELS.map(({ key, label }) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-xs font-semibold text-primary cursor-pointer"
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={form.public_sections[key]}
                onChange={() => toggleSection(key)}
              />
            </label>
          ))}
        </div>
      </section>

      {/* Hero */}
      <section className="floating-card p-5 space-y-4 text-sm">
        <h2 className="text-base font-bold text-primary">Brand &amp; Hero</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="st-name" className="block text-xs font-bold text-muted mb-1">
              Business Name
            </label>
            <input
              id="st-name"
              type="text"
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
          <div>
            <label htmlFor="st-tag" className="block text-xs font-bold text-muted mb-1">
              Tagline
            </label>
            <input
              id="st-tag"
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="st-htitle" className="block text-xs font-bold text-muted mb-1">
              Hero Headline
            </label>
            <input
              id="st-htitle"
              type="text"
              value={form.hero_title}
              onChange={(e) => setForm({ ...form, hero_title: e.target.value })}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
          <div>
            <label htmlFor="st-hsub" className="block text-xs font-bold text-muted mb-1">
              Hero Subtitle
            </label>
            <input
              id="st-hsub"
              type="text"
              value={form.hero_subtitle}
              onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-outline bg-surface px-4 text-xs font-semibold">
            <Upload size={14} className="text-secondary" />
            <span>{uploading ? 'Uploading…' : 'Upload Hero Photo'}</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploading(true);
                try {
                  const res = await uploadPublicMedia('hero', file);
                  setForm((prev) => ({ ...prev, hero_image_url: res.publicUrl }));
                } finally {
                  setUploading(false);
                }
              }}
            />
          </label>
        </div>
      </section>

      {/* Contact & Embeds */}
      <section className="floating-card p-5 space-y-4 text-sm">
        <h2 className="text-base font-bold text-primary">Contacts &amp; Locations</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            placeholder="Contact Person"
            value={form.contact_name}
            onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
          />
          <input
            type="text"
            placeholder="Primary Phone"
            value={form.primary_phone}
            onChange={(e) => setForm({ ...form, primary_phone: e.target.value })}
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
          />
          <input
            type="text"
            placeholder="Secondary Phone"
            value={form.secondary_phone}
            onChange={(e) => setForm({ ...form, secondary_phone: e.target.value })}
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            placeholder="WhatsApp (639…)"
            value={form.whatsapp_number}
            onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
          />
          <input
            type="email"
            placeholder="Email"
            value={form.contact_email}
            onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
          />
          <input
            type="text"
            placeholder="Other phones (comma-separated)"
            value={otherPhonesText}
            onChange={(e) => setOtherPhonesText(e.target.value)}
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
          />
        </div>
        <input
          type="text"
          placeholder="Address"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="url"
            placeholder="Facebook Page URL"
            value={form.facebook_url}
            onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3 text-xs"
          />
          <input
            type="url"
            placeholder="Google Maps Embed URL"
            value={form.map_embed_url}
            onChange={(e) => setForm({ ...form, map_embed_url: e.target.value })}
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3 text-xs"
          />
          <input
            type="url"
            placeholder="YouTube Embed URL"
            value={form.video_embed_url}
            onChange={(e) => setForm({ ...form, video_embed_url: e.target.value })}
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3 text-xs"
          />
        </div>
      </section>

      {/* About Us Page Content */}
      <section className="floating-card p-5 space-y-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-primary">About Us Page (/about)</h2>
            <p className="text-xs text-muted">
              Company overview, hours, highlights, and pickup coverage shown alongside Contacts &amp; Map.
            </p>
          </div>
          <Link
            to="/about"
            className="inline-flex h-8 items-center rounded-full border border-outline-variant bg-surface px-3 text-xs font-semibold text-primary hover:bg-surface-high"
          >
            View /about
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="ab-head" className="block text-xs font-bold text-muted mb-1">
              About Headline
            </label>
            <input
              id="ab-head"
              type="text"
              value={form.about_info.headline}
              onChange={(e) =>
                setForm({
                  ...form,
                  about_info: { ...form.about_info, headline: e.target.value },
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
          <div>
            <label htmlFor="ab-sub" className="block text-xs font-bold text-muted mb-1">
              Subtitle
            </label>
            <input
              id="ab-sub"
              type="text"
              value={form.about_info.subtitle}
              onChange={(e) =>
                setForm({
                  ...form,
                  about_info: { ...form.about_info, subtitle: e.target.value },
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ab-story" className="block text-xs font-bold text-muted mb-1">
            Short Company Description
          </label>
          <textarea
            id="ab-story"
            rows={2}
            value={form.about_info.story}
            onChange={(e) =>
              setForm({
                ...form,
                about_info: { ...form.about_info, story: e.target.value },
              })
            }
            className="w-full rounded-xl border border-outline-variant bg-surface p-3 text-xs"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="ab-hours" className="block text-xs font-bold text-muted mb-1">
              Operating Hours
            </label>
            <input
              id="ab-hours"
              type="text"
              value={form.about_info.operating_hours}
              onChange={(e) =>
                setForm({
                  ...form,
                  about_info: { ...form.about_info, operating_hours: e.target.value },
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
          <div>
            <label htmlFor="ab-pickup" className="block text-xs font-bold text-muted mb-1">
              Pick-Up &amp; Coverage Note
            </label>
            <input
              id="ab-pickup"
              type="text"
              value={form.about_info.pickup_notes}
              onChange={(e) =>
                setForm({
                  ...form,
                  about_info: { ...form.about_info, pickup_notes: e.target.value },
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="ab-ig" className="block text-xs font-bold text-muted mb-1">
              Instagram URL
            </label>
            <input
              id="ab-ig"
              type="url"
              placeholder="https://www.instagram.com/rjmotorbikecarrental"
              value={form.about_info.instagram_url ?? ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  about_info: { ...form.about_info, instagram_url: e.target.value },
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
            />
          </div>
          <div>
            <label htmlFor="ab-tt" className="block text-xs font-bold text-muted mb-1">
              TikTok URL
            </label>
            <input
              id="ab-tt"
              type="url"
              placeholder="https://www.tiktok.com/@rjmotorbikecarrental"
              value={form.about_info.tiktok_url ?? ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  about_info: { ...form.about_info, tiktok_url: e.target.value },
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
            />
          </div>
          <div>
            <label htmlFor="ab-ms" className="block text-xs font-bold text-muted mb-1">
              Messenger URL
            </label>
            <input
              id="ab-ms"
              type="url"
              placeholder="https://m.me/rjmotorbikecarrental"
              value={form.about_info.messenger_url ?? ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  about_info: { ...form.about_info, messenger_url: e.target.value },
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ab-highlights" className="block text-xs font-bold text-muted mb-1">
            Highlights (one per line)
          </label>
          <textarea
            id="ab-highlights"
            rows={3}
            value={aboutHighlightsText}
            onChange={(e) => setAboutHighlightsText(e.target.value)}
            className="w-full rounded-xl border border-outline-variant bg-surface p-3 text-xs"
          />
        </div>
      </section>

      <HomeContentEditor
        homeContent={form.home_content}
        onHomeContentChange={(nextHome) => setForm({ ...form, home_content: nextHome })}
        teamMembers={form.about_info.team_members ?? []}
        onTeamMembersChange={(nextTeam) =>
          setForm({
            ...form,
            about_info: { ...form.about_info, team_members: nextTeam },
          })
        }
      />

      {/* Payment Instructions (GCash / Bank) */}
      <section className="floating-card p-5 space-y-4 text-sm">
        <h2 className="text-base font-bold text-primary">Payment Instructions (GCash &amp; Bank)</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            placeholder="GCash Account Name"
            value={form.payment_instructions.gcash_name}
            onChange={(e) =>
              setForm({
                ...form,
                payment_instructions: { ...form.payment_instructions, gcash_name: e.target.value },
              })
            }
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
          />
          <input
            type="text"
            placeholder="GCash Mobile Number"
            value={form.payment_instructions.gcash_number}
            onChange={(e) =>
              setForm({
                ...form,
                payment_instructions: { ...form.payment_instructions, gcash_number: e.target.value },
              })
            }
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            placeholder="Bank Name (Optional)"
            value={form.payment_instructions.bank_name}
            onChange={(e) =>
              setForm({
                ...form,
                payment_instructions: { ...form.payment_instructions, bank_name: e.target.value },
              })
            }
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
          />
          <input
            type="text"
            placeholder="Bank Account Name"
            value={form.payment_instructions.bank_account_name}
            onChange={(e) =>
              setForm({
                ...form,
                payment_instructions: {
                  ...form.payment_instructions,
                  bank_account_name: e.target.value,
                },
              })
            }
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
          />
          <input
            type="text"
            placeholder="Bank Account Number"
            value={form.payment_instructions.bank_account_no}
            onChange={(e) =>
              setForm({
                ...form,
                payment_instructions: {
                  ...form.payment_instructions,
                  bank_account_no: e.target.value,
                },
              })
            }
            className="h-10 rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
          />
        </div>
        <input
          type="text"
          placeholder="Checkout / payment note for clients"
          value={form.payment_instructions.notes}
          onChange={(e) =>
            setForm({
              ...form,
              payment_instructions: { ...form.payment_instructions, notes: e.target.value },
            })
          }
          className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
        />
      </section>

      {/* Booking Rules */}
      <section className="floating-card p-5 space-y-3 text-sm">
        <h2 className="text-base font-bold text-primary">Booking Rules</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="br-notice" className="block text-xs font-bold text-muted mb-1">
              Min Notice (hrs)
            </label>
            <input
              id="br-notice"
              type="number"
              value={form.booking_rules.min_notice_hours}
              onChange={(e) =>
                setForm({
                  ...form,
                  booking_rules: { ...form.booking_rules, min_notice_hours: Number(e.target.value) },
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
            />
          </div>
          <div>
            <label htmlFor="br-pct" className="block text-xs font-bold text-muted mb-1">
              Deposit (%)
            </label>
            <input
              id="br-pct"
              type="number"
              value={form.booking_rules.default_deposit_percent}
              onChange={(e) =>
                setForm({
                  ...form,
                  booking_rules: {
                    ...form.booking_rules,
                    default_deposit_percent: Number(e.target.value),
                  },
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
            />
          </div>
          <div>
            <label htmlFor="br-cancel" className="block text-xs font-bold text-muted mb-1">
              Cancel Window (hrs)
            </label>
            <input
              id="br-cancel"
              type="number"
              value={form.booking_rules.cancellation_window_hours}
              onChange={(e) =>
                setForm({
                  ...form,
                  booking_rules: {
                    ...form.booking_rules,
                    cancellation_window_hours: Number(e.target.value),
                  },
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
            />
          </div>
          <div>
            <label htmlFor="br-dep" className="block text-xs font-bold text-muted mb-1">
              Self-Drive Deposit (₱)
            </label>
            <input
              id="br-dep"
              type="number"
              value={depositPesos}
              onChange={(e) => setDepositPesos(e.target.value)}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
            />
          </div>
        </div>
      </section>
    </form>

      {/* Itinerary Stops & Photo Controls */}
      <section className="floating-card p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-primary">
              <Compass size={18} className="text-secondary" aria-hidden="true" />
              <h2 className="text-base sm:text-lg font-bold">
                Itinerary Stops &amp; Tour Photo Controls
              </h2>
            </div>
            <p className="mt-1 text-xs text-muted">
              Add, edit, upload, or delete cover photos, gallery slides, and per-stop site previews shown in the 3D tour slider.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/admin/vehicles"
              className="inline-flex h-9 items-center rounded-full border border-outline-variant bg-surface px-3.5 text-xs font-semibold text-primary hover:bg-surface-high"
            >
              Fleet Photos
            </Link>
            <Link
              to="/admin/gallery"
              className="inline-flex h-9 items-center rounded-full border border-outline-variant bg-surface px-3.5 text-xs font-semibold text-primary hover:bg-surface-high"
            >
              Public Gallery
            </Link>
            <button
              type="button"
              disabled={savingTourMedia || !selectedTourId}
              onClick={() => void handleSaveTourMedia()}
              className="floating-control h-9 rounded-full bg-secondary px-4 text-xs font-semibold text-white disabled:opacity-50"
            >
              {savingTourMedia ? 'Saving…' : 'Save Tour Photos'}
            </button>
          </div>
        </div>

        {tours.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tours.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => loadTourDraft(t)}
                className={cn(
                  'h-9 rounded-full px-3.5 text-xs font-semibold transition-colors',
                  selectedTourId === t.id
                    ? 'bg-primary text-white shadow-xs'
                    : 'border border-outline-variant bg-surface text-primary hover:bg-surface-high'
                )}
              >
                {t.name}
              </button>
            ))}
          </div>
        )}

        {tourMediaError && (
          <p className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{tourMediaError}</p>
        )}
        {tourMediaMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl bg-secondary-container/60 p-3 text-xs font-semibold text-on-secondary-container"
          >
            <CheckCircle2 size={15} /> {tourMediaMsg}
          </div>
        )}

        {selectedTourId ? (
          <TourMediaStopsEditor
            heroUrl={tourHeroUrl}
            onHeroUrlChange={setTourHeroUrl}
            posterUrl={tourPosterUrl}
            onPosterUrlChange={setTourPosterUrl}
            galleryUrls={tourGalleryUrls}
            onGalleryUrlsChange={setTourGalleryUrls}
            stops={tourStops}
            onStopsChange={setTourStops}
            onError={setTourMediaError}
          />
        ) : (
          <p className="text-xs text-muted">Loading tour packages…</p>
        )}
      </section>

      {/* Spots to Visit & Site Photos Manager */}
      <section className="floating-card p-5 space-y-4">
        <div>
          <div className="flex items-center gap-2 text-primary">
            <MapPin size={18} className="text-secondary" aria-hidden="true" />
            <h2 className="text-base sm:text-lg font-bold">
              Spots to Visit &amp; Site Photos (/spots)
            </h2>
          </div>
          <p className="mt-1 text-xs text-muted">
            Every destination from tour packages appears on the public Spots page. Add, edit, upload, or delete spot details and photos here.
          </p>
        </div>

        <SpotsManager />
      </section>
    </div>
  );
}
