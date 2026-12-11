import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Trash2, Upload, UtensilsCrossed } from 'lucide-react';
import { SpotsManager } from '@/components/admin/SpotsManager';
import { uploadPublicMedia } from '@/services/adminService';
import { fetchLocalFoods } from '@/services/catalogService';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { LocalFood } from '@/types';

const FOOD_CATEGORIES = [
  'Scenic Dining',
  'Local Classics',
  'Cafes & Gelato',
  'Pasalubong',
] as const;

export default function AdminContentPage() {
  const [tab, setTab] = useState<'spots' | 'foods'>('spots');
  const [foods, setFoods] = useState<LocalFood[]>([]);
  const [loading, setLoading] = useState(true);

  // Food place form (create or edit)
  const [editingFoodId, setEditingFoodId] = useState<string | null>(null);
  const [stopName, setStopName] = useState('');
  const [foodName, setFoodName] = useState('');
  const [foodCategory, setFoodCategory] = useState<string>('Scenic Dining');
  const [foodDesc, setFoodDesc] = useState('');
  const [priceLabel, setPriceLabel] = useState('₱₱');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  async function loadFoods() {
    setLoading(true);
    const fd = await fetchLocalFoods(true);
    setFoods(fd);
    setLoading(false);
  }

  useEffect(() => {
    void loadFoods();
  }, []);

  function resetFoodForm() {
    setEditingFoodId(null);
    setStopName('');
    setFoodName('');
    setFoodCategory('Scenic Dining');
    setFoodDesc('');
    setPriceLabel('₱₱');
    setImageUrl('');
  }

  function startEditFood(fd: LocalFood) {
    setEditingFoodId(fd.id);
    setStopName(fd.stop_name);
    setFoodName(fd.food_name);
    setFoodCategory(fd.category || 'Local Classics');
    setFoodDesc(fd.description);
    setPriceLabel(fd.price_label);
    setImageUrl(fd.image_url || '');
  }

  async function handleSaveFood(e: FormEvent) {
    e.preventDefault();
    const payload = {
      stop_name: stopName.trim(),
      food_name: foodName.trim(),
      category: foodCategory,
      description: foodDesc.trim(),
      price_label: priceLabel.trim(),
      image_url: imageUrl.trim() || null,
    };

    if (editingFoodId) {
      await supabase.from('local_foods').update(payload).eq('id', editingFoodId);
    } else {
      await supabase
        .from('local_foods')
        .insert({ ...payload, sort_order: foods.length + 1 });
    }
    resetFoodForm();
    await loadFoods();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Spots &amp; Culinary Guide CMS
          </h1>
          <p className="text-sm text-muted">
            Manage public destinations and Bohol’s featured restaurants &amp; dining stops.
          </p>
        </div>

        <div className="flex gap-2">
          {(
            [
              ['spots', 'Spots to Visit'],
              ['foods', 'Food Places'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setTab(val)}
              className={cn(
                'h-10 rounded-full px-4 text-xs font-bold',
                tab === val
                  ? 'bg-primary text-white'
                  : 'border border-outline-variant bg-surface-low text-primary'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'spots' ? (
        <div className="floating-card p-5">
          <SpotsManager />
        </div>
      ) : (
        <div className="space-y-5">
          <form onSubmit={handleSaveFood} className="floating-card p-5 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-primary">
                {editingFoodId ? 'Edit Restaurant / Food Place' : 'Add Restaurant / Food Place'}
              </h2>
              {editingFoodId && (
                <button
                  type="button"
                  onClick={resetFoodForm}
                  className="text-xs font-semibold text-muted hover:text-primary"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                required
                placeholder="Town / Area (e.g. Panglao)"
                value={stopName}
                onChange={(e) => setStopName(e.target.value)}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              />
              <select
                value={foodCategory}
                onChange={(e) => setFoodCategory(e.target.value)}
                aria-label="Category"
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3 text-xs font-semibold"
              >
                {FOOD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Restaurant / Food Place *"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              />
              <input
                type="text"
                required
                placeholder="Price tier (₱ / ₱₱ / ₱₱₱)"
                value={priceLabel}
                onChange={(e) => setPriceLabel(e.target.value)}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-12 items-center">
              <input
                type="text"
                required
                placeholder="Must-Try specialty (e.g. Filipino Buffet + River Cruise) *"
                value={foodDesc}
                onChange={(e) => setFoodDesc(e.target.value)}
                className="sm:col-span-5 h-10 rounded-xl border border-outline-variant bg-surface px-3"
              />
              <input
                type="text"
                placeholder="Photo URL (optional)"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="sm:col-span-4 h-10 rounded-xl border border-outline-variant bg-surface px-3 text-xs"
              />
              <label className="sm:col-span-2 flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-outline bg-surface px-3 text-xs font-semibold text-primary">
                <Upload size={13} className="text-secondary shrink-0" aria-hidden="true" />
                <span>{uploading ? 'Uploading…' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploading(true);
                    try {
                      const res = await uploadPublicMedia('foods', file);
                      setImageUrl(res.publicUrl);
                    } finally {
                      setUploading(false);
                    }
                  }}
                />
              </label>
              <button
                type="submit"
                disabled={uploading}
                className="h-10 rounded-xl bg-secondary px-4 text-xs font-semibold text-white disabled:opacity-50"
              >
                {editingFoodId ? 'Save' : 'Add'}
              </button>
            </div>
          </form>

          {!loading && (
            <div className="floating-card overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-high font-bold text-muted">
                    <th className="p-3">Place</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Town</th>
                    <th className="p-3">Must-Try</th>
                    <th className="p-3">Tier</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/60">
                  {foods.map((fd) => (
                    <tr key={fd.id}>
                      <td className="p-3 font-bold text-primary">
                        <div className="flex items-center gap-2.5">
                          {fd.image_url ? (
                            <img
                              src={fd.image_url}
                              alt={fd.food_name}
                              className="h-9 w-9 shrink-0 rounded-lg object-cover border border-outline-variant"
                            />
                          ) : (
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-high text-muted">
                              <UtensilsCrossed size={14} aria-hidden="true" />
                            </span>
                          )}
                          <span>{fd.food_name}</span>
                        </div>
                      </td>
                      <td className="p-3 text-muted">{fd.category || 'Local Classics'}</td>
                      <td className="p-3 font-medium">{fd.stop_name}</td>
                      <td className="p-3 text-muted max-w-xs truncate">{fd.description}</td>
                      <td className="p-3 font-bold tabular-nums-ui">{fd.price_label}</td>
                      <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEditFood(fd)}
                          aria-label={`Edit ${fd.food_name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant bg-surface text-primary"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await supabase.from('local_foods').delete().eq('id', fd.id);
                            await loadFoods();
                          }}
                          aria-label={`Delete ${fd.food_name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-700"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
