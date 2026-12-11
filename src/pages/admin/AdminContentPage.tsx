import { useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { SpotsManager } from '@/components/admin/SpotsManager';
import { fetchLocalFoods } from '@/services/catalogService';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { LocalFood } from '@/types';

export default function AdminContentPage() {
  const [tab, setTab] = useState<'spots' | 'foods'>('spots');
  const [foods, setFoods] = useState<LocalFood[]>([]);
  const [loading, setLoading] = useState(true);

  // Food form
  const [stopName, setStopName] = useState('');
  const [foodName, setFoodName] = useState('');
  const [foodDesc, setFoodDesc] = useState('');
  const [priceLabel, setPriceLabel] = useState('');

  async function loadFoods() {
    setLoading(true);
    const fd = await fetchLocalFoods(true);
    setFoods(fd);
    setLoading(false);
  }

  useEffect(() => {
    void loadFoods();
  }, []);

  async function handleAddFood(e: FormEvent) {
    e.preventDefault();
    await supabase.from('local_foods').insert({
      stop_name: stopName.trim(),
      food_name: foodName.trim(),
      description: foodDesc.trim(),
      price_label: priceLabel.trim(),
      sort_order: foods.length + 1,
    });
    setFoodName('');
    setFoodDesc('');
    setPriceLabel('');
    await loadFoods();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Spots &amp; Local Foods CMS
          </h1>
          <p className="text-sm text-muted">Manage public destinations and stop food guides.</p>
        </div>

        <div className="flex gap-2">
          {(
            [
              ['spots', 'Spots to Visit'],
              ['foods', 'Local Foods'],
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
          <form onSubmit={handleAddFood} className="floating-card p-5 space-y-3 text-sm">
            <h2 className="text-sm font-bold text-primary">Add Local Food Entry</h2>
            <div className="grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                required
                placeholder="Stop (e.g. Chocolate Hills)"
                value={stopName}
                onChange={(e) => setStopName(e.target.value)}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              />
              <input
                type="text"
                required
                placeholder="Food / Dish *"
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              />
              <input
                type="text"
                required
                placeholder="Short description *"
                value={foodDesc}
                onChange={(e) => setFoodDesc(e.target.value)}
                className="h-10 rounded-xl border border-outline-variant bg-surface px-3"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="₱50–₱100"
                  value={priceLabel}
                  onChange={(e) => setPriceLabel(e.target.value)}
                  className="h-10 flex-1 rounded-xl border border-outline-variant bg-surface px-3"
                />
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-secondary px-4 text-xs font-semibold text-white"
                >
                  Add
                </button>
              </div>
            </div>
          </form>

          {!loading && (
            <div className="floating-card overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-high font-bold text-muted">
                    <th className="p-3">Stop</th>
                    <th className="p-3">Dish</th>
                    <th className="p-3">Price</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/60">
                  {foods.map((fd) => (
                    <tr key={fd.id}>
                      <td className="p-3 font-medium">{fd.stop_name}</td>
                      <td className="p-3 font-bold text-primary">{fd.food_name}</td>
                      <td className="p-3 tabular-nums-ui">{fd.price_label}</td>
                      <td className="p-3 text-right">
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
