import { Plus, Star, Trash2 } from 'lucide-react';
import { centavosToPesosInput, pesosToCentavos } from '@/lib/currency';
import type {
  HomeContentConfig,
  HomeReviewItem,
  MultiDayComboItem,
  TeamMember,
} from '@/types';

interface HomeContentEditorProps {
  homeContent: HomeContentConfig;
  onHomeContentChange: (next: HomeContentConfig) => void;
  teamMembers: TeamMember[];
  onTeamMembersChange: (next: TeamMember[]) => void;
}

/** Admin Settings sub-editor for Home hero/spotlight, multi-day combos, traveler reviews, and local team cards. */
export function HomeContentEditor({
  homeContent,
  onHomeContentChange,
  teamMembers,
  onTeamMembersChange,
}: HomeContentEditorProps) {
  function updateCombo(idx: number, patch: Partial<MultiDayComboItem>) {
    onHomeContentChange({
      ...homeContent,
      multi_day_combos: homeContent.multi_day_combos.map((c, i) =>
        i === idx ? { ...c, ...patch } : c
      ),
    });
  }

  function updateReview(idx: number, patch: Partial<HomeReviewItem>) {
    onHomeContentChange({
      ...homeContent,
      reviews: homeContent.reviews.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    });
  }

  function updateTeamMember(idx: number, patch: Partial<TeamMember>) {
    onTeamMembersChange(teamMembers.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  }

  return (
    <div className="space-y-6">
      {/* Home Spotlight & Pickup Hubs */}
      <section className="floating-card p-5 space-y-4 text-sm">
        <div>
          <h2 className="text-base font-bold text-primary">
            Home Hero Trust Badge, Pickup Hubs &amp; Spotlight
          </h2>
          <p className="text-xs text-muted">
            Controls the hero badge, pickup hub dropdowns across Home &amp; Booking, and the Driver-Guide spotlight card.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="hc-badge" className="block text-xs font-bold text-muted mb-1">
              Hero Trust Badge
            </label>
            <input
              id="hc-badge"
              type="text"
              placeholder="4.9 · Rated by 200+ Bohol Travelers"
              value={homeContent.trust_badge}
              onChange={(e) =>
                onHomeContentChange({ ...homeContent, trust_badge: e.target.value })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
          <div>
            <label htmlFor="hc-hubs" className="block text-xs font-bold text-muted mb-1">
              Pickup Hubs (comma-separated)
            </label>
            <input
              id="hc-hubs"
              type="text"
              value={homeContent.pickup_hubs.join(', ')}
              onChange={(e) =>
                onHomeContentChange({
                  ...homeContent,
                  pickup_hubs: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="hc-spot-badge" className="block text-xs font-bold text-muted mb-1">
              Spotlight Eyebrow Badge
            </label>
            <input
              id="hc-spot-badge"
              type="text"
              value={homeContent.spotlight_badge}
              onChange={(e) =>
                onHomeContentChange({ ...homeContent, spotlight_badge: e.target.value })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
          <div>
            <label htmlFor="hc-spot-title" className="block text-xs font-bold text-muted mb-1">
              Spotlight Headline
            </label>
            <input
              id="hc-spot-title"
              type="text"
              value={homeContent.spotlight_title}
              onChange={(e) =>
                onHomeContentChange({ ...homeContent, spotlight_title: e.target.value })
              }
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
          </div>
        </div>

        <div>
          <label htmlFor="hc-spot-desc" className="block text-xs font-bold text-muted mb-1">
            Spotlight Description
          </label>
          <textarea
            id="hc-spot-desc"
            rows={2}
            value={homeContent.spotlight_description}
            onChange={(e) =>
              onHomeContentChange({ ...homeContent, spotlight_description: e.target.value })
            }
            className="w-full rounded-xl border border-outline-variant bg-surface p-3 text-xs"
          />
        </div>
      </section>

      {/* Multi-Day Bohol Combos (Deals Page) */}
      <section className="floating-card p-5 space-y-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-primary">Multi-Day Bohol Combos (/deals)</h2>
            <p className="text-xs text-muted">
              Bundled multi-day packages shown on Deals &amp; Updates.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onHomeContentChange({
                ...homeContent,
                multi_day_combos: [
                  ...homeContent.multi_day_combos,
                  {
                    id: `combo-${Date.now().toString(36)}`,
                    tag: 'Bundle Deal',
                    badge: 'Special Rate',
                    title: 'New Multi-Day Combo',
                    description: 'Custom multi-day package description.',
                    price_centavos: 350000,
                    price_unit: '/ group',
                    promo_code: '',
                  },
                ],
              })
            }
            className="inline-flex h-9 items-center gap-1 rounded-full bg-primary-container px-3.5 text-xs font-semibold text-on-primary-container"
          >
            <Plus size={14} aria-hidden="true" />
            <span>Add Combo</span>
          </button>
        </div>

        <div className="space-y-3">
          {homeContent.multi_day_combos.map((combo, idx) => (
            <div
              key={combo.id}
              className="rounded-2xl border border-outline-variant bg-surface p-3.5 space-y-2.5"
            >
              <div className="grid gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  placeholder="Title"
                  value={combo.title}
                  onChange={(e) => updateCombo(idx, { title: e.target.value })}
                  className="sm:col-span-2 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs font-semibold"
                />
                <input
                  type="text"
                  placeholder="Tag (e.g. Best-Seller)"
                  value={combo.tag}
                  onChange={(e) => updateCombo(idx, { tag: e.target.value })}
                  className="h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Badge (Save ₱600)"
                  value={combo.badge}
                  onChange={(e) => updateCombo(idx, { badge: e.target.value })}
                  className="h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs"
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-12 items-center">
                <input
                  type="text"
                  placeholder="Short description"
                  value={combo.description}
                  onChange={(e) => updateCombo(idx, { description: e.target.value })}
                  className="sm:col-span-5 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Price ₱"
                  value={centavosToPesosInput(combo.price_centavos)}
                  onChange={(e) =>
                    updateCombo(idx, { price_centavos: pesosToCentavos(e.target.value) })
                  }
                  className="sm:col-span-2 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs tabular-nums-ui"
                />
                <input
                  type="text"
                  placeholder="/ group"
                  value={combo.price_unit}
                  onChange={(e) => updateCombo(idx, { price_unit: e.target.value })}
                  className="sm:col-span-2 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Promo code"
                  value={combo.promo_code ?? ''}
                  onChange={(e) => updateCombo(idx, { promo_code: e.target.value.toUpperCase() })}
                  className="sm:col-span-2 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs uppercase"
                />
                <button
                  type="button"
                  onClick={() =>
                    onHomeContentChange({
                      ...homeContent,
                      multi_day_combos: homeContent.multi_day_combos.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label={`Remove ${combo.title}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-700 justify-self-end"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Traveler Reviews Carousel */}
      <section className="floating-card p-5 space-y-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-base font-bold text-primary">
              <Star size={16} className="text-tertiary-gold" aria-hidden="true" />
              Traveler Reviews (Home)
            </h2>
            <p className="text-xs text-muted">
              Verified guest quotes displayed on the Home page. Leave empty to hide the section.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onHomeContentChange({
                ...homeContent,
                reviews: [
                  ...homeContent.reviews,
                  {
                    author: 'Guest Name',
                    origin: 'Manila',
                    trip_label: 'Countryside Tour',
                    rating: 5,
                    quote: 'Clean vehicle, cold AC, and smooth Bohol trip.',
                  },
                ],
              })
            }
            className="inline-flex h-9 items-center gap-1 rounded-full bg-primary-container px-3.5 text-xs font-semibold text-on-primary-container"
          >
            <Plus size={14} aria-hidden="true" />
            <span>Add Review</span>
          </button>
        </div>

        <div className="space-y-3">
          {homeContent.reviews.map((rev, idx) => (
            <div
              key={`rev-${idx}`}
              className="rounded-2xl border border-outline-variant bg-surface p-3.5 space-y-2"
            >
              <div className="grid gap-2 sm:grid-cols-12 items-center">
                <input
                  type="text"
                  placeholder="Guest Name"
                  value={rev.author}
                  onChange={(e) => updateReview(idx, { author: e.target.value })}
                  className="sm:col-span-4 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs font-semibold"
                />
                <input
                  type="text"
                  placeholder="Origin (e.g. Manila)"
                  value={rev.origin}
                  onChange={(e) => updateReview(idx, { origin: e.target.value })}
                  className="sm:col-span-3 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Trip / Vehicle"
                  value={rev.trip_label}
                  onChange={(e) => updateReview(idx, { trip_label: e.target.value })}
                  className="sm:col-span-4 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    onHomeContentChange({
                      ...homeContent,
                      reviews: homeContent.reviews.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label={`Delete review by ${rev.author}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-700 justify-self-end"
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="Guest review quote"
                value={rev.quote}
                onChange={(e) => updateReview(idx, { quote: e.target.value })}
                className="w-full rounded-lg border border-outline-variant bg-surface-low p-2.5 text-xs"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Meet Your Local Team (/about) */}
      <section className="floating-card p-5 space-y-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-primary">Local Team &amp; Drivers (/about)</h2>
            <p className="text-xs text-muted">
              Team cards featured under “Meet Your Local Team” on the About Us page.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onTeamMembersChange([
                ...teamMembers,
                {
                  name: 'Driver / Team Name',
                  role: 'Driver-Guide & Photographer',
                  bio: 'Friendly Boholano local guide.',
                },
              ])
            }
            className="inline-flex h-9 items-center gap-1 rounded-full bg-primary-container px-3.5 text-xs font-semibold text-on-primary-container"
          >
            <Plus size={14} aria-hidden="true" />
            <span>Add Member</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {teamMembers.map((member, idx) => (
            <div
              key={`tm-${idx}`}
              className="grid gap-2 sm:grid-cols-12 items-center rounded-2xl border border-outline-variant bg-surface p-3"
            >
              <input
                type="text"
                placeholder="Name"
                value={member.name}
                onChange={(e) => updateTeamMember(idx, { name: e.target.value })}
                className="sm:col-span-3 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs font-semibold"
              />
              <input
                type="text"
                placeholder="Role"
                value={member.role}
                onChange={(e) => updateTeamMember(idx, { role: e.target.value })}
                className="sm:col-span-4 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs"
              />
              <input
                type="text"
                placeholder="Short bio"
                value={member.bio}
                onChange={(e) => updateTeamMember(idx, { bio: e.target.value })}
                className="sm:col-span-4 h-9 rounded-lg border border-outline-variant bg-surface-low px-2.5 text-xs"
              />
              <button
                type="button"
                onClick={() => onTeamMembersChange(teamMembers.filter((_, i) => i !== idx))}
                aria-label={`Remove ${member.name}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-700 justify-self-end"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
