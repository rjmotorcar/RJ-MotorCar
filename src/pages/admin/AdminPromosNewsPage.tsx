import { useEffect, useState, type FormEvent } from 'react';
import { Pin, Plus, Trash2, Upload } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { uploadPublicMedia } from '@/services/adminService';
import { fetchDiscounts, fetchNews } from '@/services/catalogService';
import { supabase } from '@/lib/supabase';
import { formatPeso, pesosToCentavos } from '@/lib/currency';
import { cn, slugify } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import type { Discount, NewsUpdate } from '@/types';

export default function AdminPromosNewsPage() {
  const { user, role } = useAuth();
  const canEditPromos = Boolean(role && ['admin', 'owner', 'superadmin'].includes(role));

  const [tab, setTab] = useState<'promos' | 'news'>(canEditPromos ? 'promos' : 'news');
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [news, setNews] = useState<NewsUpdate[]>([]);

  // Promo form
  const [code, setCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [appliesTo, setAppliesTo] = useState<'all' | 'vehicle' | 'tour'>('all');
  const [minSpendPesos, setMinSpendPesos] = useState('0');

  // News form
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCat, setNewsCat] = useState<NewsUpdate['category']>('announcement');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsCover, setNewsCover] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  async function load() {
    const [d, n] = await Promise.all([fetchDiscounts(true), fetchNews(true)]);
    setDiscounts(d);
    setNews(n);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleAddPromo(e: FormEvent) {
    e.preventDefault();
    const numericVal =
      discountType === 'percent' ? Number(discountValue) : pesosToCentavos(discountValue);
    await supabase.from('discounts').insert({
      code: code.trim().toUpperCase(),
      title: promoTitle.trim(),
      description: promoDesc.trim() || null,
      discount_type: discountType,
      discount_value: numericVal,
      applies_to: appliesTo,
      min_spend_centavos: pesosToCentavos(minSpendPesos),
      is_active: true,
      is_published: true,
    });
    setCode('');
    setPromoTitle('');
    setPromoDesc('');
    await load();
  }

  async function handleAddNews(e: FormEvent) {
    e.preventDefault();
    await supabase.from('news_updates').insert({
      slug: `${slugify(newsTitle)}-${Date.now().toString(36).slice(-4)}`,
      title: newsTitle.trim(),
      category: newsCat,
      summary: newsSummary.trim(),
      content: newsContent.trim(),
      cover_image_url: newsCover || null,
      is_pinned: isPinned,
      is_published: true,
      author_id: user?.id ?? null,
    });
    setNewsTitle('');
    setNewsSummary('');
    setNewsContent('');
    setNewsCover('');
    setIsPinned(false);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Discounts &amp; News CMS
          </h1>
          <p className="text-sm text-muted">
            Control public promo codes, seasonal deals, and travel advisories.
          </p>
        </div>
        <div className="flex gap-2">
          {canEditPromos && (
            <button
              type="button"
              onClick={() => setTab('promos')}
              className={cn(
                'h-10 rounded-full px-4 text-xs font-bold',
                tab === 'promos'
                  ? 'bg-primary text-white'
                  : 'border border-outline-variant bg-surface-low text-primary'
              )}
            >
              Promo Codes
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('news')}
            className={cn(
              'h-10 rounded-full px-4 text-xs font-bold',
              tab === 'news'
                ? 'bg-primary text-white'
                : 'border border-outline-variant bg-surface-low text-primary'
            )}
          >
            News &amp; Updates
          </button>
        </div>
      </div>

      {tab === 'promos' && canEditPromos ? (
        <div className="space-y-5">
          <form onSubmit={handleAddPromo} className="floating-card p-5 space-y-3 text-sm">
            <h2 className="text-sm font-bold text-primary">Create Promo Code</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="CODE (e.g. SUMMER15)"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3 uppercase font-bold"
              />
              <input
                type="text"
                required
                placeholder="Title *"
                value={promoTitle}
                onChange={(e) => setPromoTitle(e.target.value)}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              />
              <input
                type="text"
                placeholder="Short note"
                value={promoDesc}
                onChange={(e) => setPromoDesc(e.target.value)}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              >
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed (₱)</option>
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Value"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
              />
              <select
                value={appliesTo}
                onChange={(e) => setAppliesTo(e.target.value as 'all' | 'vehicle' | 'tour')}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              >
                <option value="all">All Services</option>
                <option value="vehicle">Vehicles Only</option>
                <option value="tour">Tours Only</option>
              </select>
              <input
                type="number"
                min={0}
                placeholder="Min spend ₱"
                value={minSpendPesos}
                onChange={(e) => setMinSpendPesos(e.target.value)}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3 tabular-nums-ui"
              />
            </div>

            <button
              type="submit"
              className="floating-control inline-flex h-10 items-center gap-1.5 rounded-full bg-secondary px-5 text-xs font-semibold text-white"
            >
              <Plus size={14} /> Add Promo
            </button>
          </form>

          <div className="grid gap-3 sm:grid-cols-2">
            {discounts.map((d) => (
              <div key={d.id} className="floating-card flex items-center justify-between gap-3 p-4">
                <div>
                  <div className="flex gap-1.5 mb-1">
                    <Badge tone="tertiary">{d.code}</Badge>
                    <Badge tone={d.is_active ? 'success' : 'neutral'}>
                      {d.is_active ? 'Active' : 'Paused'}
                    </Badge>
                  </div>
                  <p className="font-bold text-primary text-sm">{d.title}</p>
                  <p className="text-xs text-muted tabular-nums-ui">
                    {d.discount_type === 'percent'
                      ? `${d.discount_value}% off`
                      : `${formatPeso(d.discount_value)} off`}
                    {' · Used '}
                    {d.used_count}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase
                        .from('discounts')
                        .update({ is_active: !d.is_active })
                        .eq('id', d.id);
                      await load();
                    }}
                    className="h-8 rounded-full border border-outline-variant px-3 text-xs font-semibold"
                  >
                    {d.is_active ? 'Pause' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('discounts').delete().eq('id', d.id);
                      await load();
                    }}
                    aria-label={`Delete ${d.code}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-700"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <form onSubmit={handleAddNews} className="floating-card p-5 space-y-3 text-sm">
            <h2 className="text-sm font-bold text-primary">Publish News or Advisory</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Headline *"
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                className="sm:col-span-2 h-10 rounded-xl border border-outline-variant bg-surface px-3"
              />
              <select
                value={newsCat}
                onChange={(e) => setNewsCat(e.target.value as NewsUpdate['category'])}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              >
                <option value="announcement">Announcement</option>
                <option value="promo">Promo</option>
                <option value="fleet">Fleet Update</option>
                <option value="advisory">Travel Advisory</option>
                <option value="travel_tip">Travel Tip</option>
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="1-line summary *"
              value={newsSummary}
              onChange={(e) => setNewsSummary(e.target.value)}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3"
            />
            <textarea
              rows={3}
              required
              placeholder="Full post details *"
              value={newsContent}
              onChange={(e) => setNewsContent(e.target.value)}
              className="w-full rounded-xl border border-outline-variant bg-surface p-3"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-outline bg-surface px-3 text-xs font-semibold">
                  <Upload size={14} className="text-secondary" /> Cover Image
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const res = await uploadPublicMedia('news', f);
                        setNewsCover(res.publicUrl);
                      }
                    }}
                  />
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                  />
                  <Pin size={13} /> Pin on Deals Page
                </label>
              </div>
              <button
                type="submit"
                className="floating-control inline-flex h-10 items-center gap-1.5 rounded-full bg-secondary px-5 text-xs font-semibold text-white"
              >
                <Plus size={14} /> Publish
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {news.map((item) => (
              <div key={item.id} className="floating-card flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <div className="flex gap-1.5 mb-1">
                    <Badge tone="secondary">{item.category}</Badge>
                    {item.is_pinned && <Badge tone="tertiary">Pinned</Badge>}
                  </div>
                  <p className="font-bold text-primary truncate">{item.title}</p>
                  <p className="text-xs text-muted truncate">{item.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('news_updates').delete().eq('id', item.id);
                    await load();
                  }}
                  aria-label={`Delete ${item.title}`}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
