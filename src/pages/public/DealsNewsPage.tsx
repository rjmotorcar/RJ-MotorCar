import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Copy, Newspaper, Pin, Tag } from 'lucide-react';
import { useBookingDraft } from '@/context/BookingDraftContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { fetchDiscounts, fetchNews } from '@/services/catalogService';
import { formatPeso } from '@/lib/currency';
import { formatManilaDate } from '@/lib/dates';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { Discount, NewsUpdate } from '@/types';

export default function DealsNewsPage() {
  const { settings } = useSiteSettings();
  const { saveDraft } = useBookingDraft();
  const navigate = useNavigate();
  const sec = settings.public_sections;

  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [news, setNews] = useState<NewsUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<NewsUpdate | null>(null);

  useEffect(() => {
    Promise.all([fetchDiscounts(), fetchNews()]).then(([d, n]) => {
      setDiscounts(d);
      setNews(n);
      setLoading(false);
    });
  }, []);

  function copyCode(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10">
      <div>
        <h1 className="font-display text-3xl font-semibold text-primary">Deals &amp; Updates</h1>
        <p className="text-sm text-muted">
          Active promo codes, seasonal rates, and RJ Motorbike and Car Rental announcements.
        </p>
      </div>

      {sec.deals && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Tag size={18} className="text-tertiary" aria-hidden="true" />
            <h2 className="text-xl font-bold text-primary">Active Promos</h2>
          </div>

          {loading ? (
            <div className="floating-card h-32 animate-pulse bg-surface-high/60" />
          ) : discounts.length === 0 ? (
            <div className="floating-card p-6 text-sm text-muted">No active promos right now.</div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {discounts.map((d) => (
                <div
                  key={d.id}
                  className="floating-card flex flex-wrap items-center justify-between gap-4 border-tertiary-gold/45 bg-tertiary-container/35 p-5"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="tertiary">
                        {d.discount_type === 'percent'
                          ? `${d.discount_value}% OFF`
                          : `${formatPeso(d.discount_value)} OFF`}
                      </Badge>
                      <Badge tone="neutral">{d.applies_to}</Badge>
                    </div>
                    <h3 className="text-base font-bold text-primary">{d.title}</h3>
                    {d.description && <p className="text-xs text-muted">{d.description}</p>}
                    {d.min_spend_centavos > 0 && (
                      <p className="text-xs font-medium text-primary tabular-nums-ui">
                        Min spend: {formatPeso(d.min_spend_centavos)}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyCode(d.code)}
                      className="floating-control inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-xs font-bold text-white"
                    >
                      <Copy size={14} aria-hidden="true" />
                      <span>{copiedCode === d.code ? 'Copied' : d.code}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        saveDraft({
                          serviceType: d.applies_to === 'vehicle' ? 'vehicle' : 'tour',
                          promoCode: d.code,
                        });
                        navigate('/book');
                      }}
                      className="floating-control inline-flex h-10 items-center gap-1.5 rounded-full bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary/92"
                    >
                      <span>Apply &amp; Book</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {sec.deals && settings.home_content.multi_day_combos.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Tag size={18} className="text-secondary" aria-hidden="true" />
            <h2 className="text-xl font-bold text-primary">Multi-Day Bohol Combos</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {settings.home_content.multi_day_combos.map((combo) => (
              <div
                key={combo.id}
                className="floating-card floating-card-interactive flex flex-col justify-between gap-3 p-5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                      {combo.tag}
                    </span>
                    <Badge tone="tertiary">{combo.badge}</Badge>
                  </div>
                  <h3 className="text-lg font-bold text-primary">{combo.title}</h3>
                  <p className="text-xs leading-relaxed text-muted">{combo.description}</p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-outline-variant/65 pt-3">
                  <p className="text-base font-extrabold text-primary tabular-nums-ui">
                    {formatPeso(combo.price_centavos)}{' '}
                    <span className="text-xs font-normal text-muted">{combo.price_unit}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      saveDraft({
                        serviceType: 'tour',
                        notes: `Combo Package Request: ${combo.title} (${combo.description})`,
                        promoCode: combo.promo_code || undefined,
                      });
                      navigate('/book');
                    }}
                    className="floating-control inline-flex h-9 items-center gap-1 rounded-full bg-secondary px-3.5 text-xs font-semibold text-white hover:bg-secondary/92"
                  >
                    <span>Book Combo</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {sec.news && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Newspaper size={18} className="text-secondary" aria-hidden="true" />
            <h2 className="text-xl font-bold text-primary">News &amp; Travel Advisories</h2>
          </div>

          {loading ? (
            <div className="floating-card h-48 animate-pulse bg-surface-high/60" />
          ) : news.length === 0 ? (
            <div className="floating-card p-6 text-sm text-muted">No updates posted yet.</div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {news.map((item) => (
                <article
                  key={item.id}
                  className="floating-card floating-card-interactive flex flex-col overflow-hidden p-5"
                >
                  {item.cover_image_url && (
                    <div className="aspect-16/9 overflow-hidden rounded-xl bg-surface-high mb-3.5">
                      <img
                        src={item.cover_image_url}
                        alt={item.title}
                        width={640}
                        height={360}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Badge tone="secondary">{item.category}</Badge>
                    {item.is_pinned && (
                      <Badge tone="tertiary">
                        <Pin size={11} aria-hidden="true" /> Pinned
                      </Badge>
                    )}
                    <span className="text-xs text-muted ml-auto">
                      {formatManilaDate(item.published_at)}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-primary">{item.title}</h3>
                  <p className="mt-1 text-sm text-muted line-clamp-2">{item.summary}</p>
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(item)}
                    className="mt-4 self-start text-sm font-semibold text-secondary hover:underline"
                  >
                    Read update →
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <Modal
        open={Boolean(selectedArticle)}
        onClose={() => setSelectedArticle(null)}
        title={selectedArticle?.title || 'Update'}
      >
        {selectedArticle && (
          <div className="space-y-4">
            {selectedArticle.cover_image_url && (
              <img
                src={selectedArticle.cover_image_url}
                alt={selectedArticle.title}
                className="w-full max-h-72 rounded-2xl object-cover"
              />
            )}
            <div className="flex items-center gap-2">
              <Badge tone="secondary">{selectedArticle.category}</Badge>
              <span className="text-xs text-muted">
                {formatManilaDate(selectedArticle.published_at)}
              </span>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-on-surface">
              {selectedArticle.content}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
