import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Food } from '@/lib/dietTypes';
import AdminNav from '@/components/AdminNav';

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent';

export default function AdminFoodsPage() {
  const [foods, setFoods] = useState<Food[]>([]);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Food | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from('foods').select('*').order('name');
    setFoods((data as Food[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? foods.filter((f) => f.name.toLowerCase().includes(q)) : foods;
  }, [foods, query]);

  const deleteFood = async (id: number) => {
    setFoods((prev) => prev.filter((f) => f.id !== id));
    await supabase.from('foods').delete().eq('id', id);
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Foods</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-onbrand transition-transform hover:scale-[1.03]"
        >
          <Plus className="h-4 w-4" /> Add Food
        </button>
      </div>
      <AdminNav />

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search foods..."
        className={`${inputClass} mt-6`}
      />

      {loading ? (
        <p className="mt-12 text-center text-muted">Loading...</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-card bg-card">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/5 text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3.5 font-medium">Name</th>
                <th className="px-5 py-3.5 font-medium">Serving</th>
                <th className="px-5 py-3.5 font-medium">Calories</th>
                <th className="px-5 py-3.5 font-medium">Protein</th>
                <th className="px-5 py-3.5 font-medium">Carbs</th>
                <th className="px-5 py-3.5 font-medium">Fat</th>
                <th className="px-5 py-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-muted">No foods found.</td>
                </tr>
              )}
              {filtered.map((f) => (
                <tr key={f.id} className="transition-colors hover:bg-black/[0.03]">
                  <td className="px-5 py-3.5 font-medium text-ink">{f.name}</td>
                  <td className="px-5 py-3.5 text-muted">{f.serving_unit}</td>
                  <td className="px-5 py-3.5 text-muted">{Math.round(Number(f.calories))}</td>
                  <td className="px-5 py-3.5 text-muted">{Number(f.protein_g)}g</td>
                  <td className="px-5 py-3.5 text-muted">{Number(f.carbs_g)}g</td>
                  <td className="px-5 py-3.5 text-muted">{Number(f.fat_g)}g</td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setEditing(f)}
                        className="rounded-full p-2 text-muted transition-colors hover:text-accent"
                        aria-label="Edit food"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteFood(f.id)}
                        className="rounded-full p-2 text-muted transition-colors hover:text-red-600"
                        aria-label="Delete food"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(showAdd || editing) && (
        <FoodModal
          food={editing}
          onClose={() => {
            setShowAdd(false);
            setEditing(null);
          }}
          onSaved={() => {
            setShowAdd(false);
            setEditing(null);
            load();
          }}
        />
      )}
    </section>
  );
}

function FoodModal({
  food,
  onClose,
  onSaved,
}: {
  food: Food | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(food?.name ?? '');
  const [serving, setServing] = useState(food?.serving_unit ?? '');
  const [cal, setCal] = useState(String(food?.calories ?? ''));
  const [protein, setProtein] = useState(String(food?.protein_g ?? ''));
  const [carbs, setCarbs] = useState(String(food?.carbs_g ?? ''));
  const [fat, setFat] = useState(String(food?.fat_g ?? ''));
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const row = {
      name: name.trim(),
      serving_unit: serving.trim() || '1 serving',
      calories: Number(cal) || 0,
      protein_g: Number(protein) || 0,
      carbs_g: Number(carbs) || 0,
      fat_g: Number(fat) || 0,
    };
    if (food) {
      await supabase.from('foods').update(row).eq('id', food.id);
    } else {
      await supabase.from('foods').insert(row);
    }
    setSaving(false);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <form onSubmit={submit} className="w-full max-w-md rounded-card bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink">{food ? 'Edit Food' : 'Add Food'}</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-muted hover:text-ink" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col gap-3">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Food name" className={inputClass} />
          <input required value={serving} onChange={(e) => setServing(e.target.value)} placeholder="Serving unit (e.g. 1 roti, 100 g)" className={inputClass} />
          <div className="grid grid-cols-4 gap-2">
            <input required type="number" min={0} value={cal} onChange={(e) => setCal(e.target.value)} placeholder="kcal" className={inputClass} />
            <input type="number" min={0} step="0.1" value={protein} onChange={(e) => setProtein(e.target.value)} placeholder="P (g)" className={inputClass} />
            <input type="number" min={0} step="0.1" value={carbs} onChange={(e) => setCarbs(e.target.value)} placeholder="C (g)" className={inputClass} />
            <input type="number" min={0} step="0.1" value={fat} onChange={(e) => setFat(e.target.value)} placeholder="F (g)" className={inputClass} />
          </div>
        </div>
        <div className="mt-5 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-full border border-black/15 px-4 py-2.5 text-sm font-medium text-ink">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="flex-1 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-onbrand disabled:opacity-50">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
