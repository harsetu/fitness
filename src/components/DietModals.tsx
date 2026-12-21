import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Food, MealType, MacroTotals, DietLog } from '@/lib/dietTypes';
import { MEAL_LABELS } from '@/lib/dietTypes';
import { scale } from '@/lib/dietUtils';

const inputClass =
  'w-full rounded-2xl border border-black/10 bg-bg px-4 py-2.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent';

export interface FoodPickerProps {
  meal: MealType;
  logDate: string;
  /** When set, the entry is created for this user (admin acting for customer). */
  ownerId: string;
  onClose: () => void;
  onSaved: () => void;
}

export function FoodPicker({ meal, logDate, ownerId, onClose, onSaved }: FoodPickerProps) {
  const [query, setQuery] = useState('');
  const [foods, setFoods] = useState<Food[] | null>(null);
  const [selected, setSelected] = useState<Food | null>(null);
  const [qty, setQty] = useState(1);
  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCal, setCustomCal] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = async (q: string) => {
    setQuery(q);
    if (!q.trim()) {
      setFoods(null);
      return;
    }
    const { data } = await supabase
      .from('foods')
      .select('*')
      .ilike('name', `%${q}%`)
      .order('name')
      .limit(8);
    setFoods(data ?? []);
  };

  const preview: MacroTotals | null = useMemo(() => {
    if (customMode) {
      return {
        calories: Number(customCal) || 0,
        protein_g: Number(customProtein) || 0,
        carbs_g: Number(customCarbs) || 0,
        fat_g: Number(customFat) || 0,
      };
    }
    if (selected) return scale(selected, qty);
    return null;
  }, [customMode, selected, qty, customCal, customProtein, customCarbs, customFat]);

  const save = async () => {
    setError(null);
    let row: Record<string, unknown> | null = null;

    if (customMode) {
      if (!customName.trim() || !customCal) {
        setError('Give the food a name and its calories.');
        return;
      }
      row = {
        user_id: ownerId,
        meal_type: meal,
        log_date: logDate,
        custom_food_name: customName.trim(),
        quantity: 1,
        calories: Number(customCal) || 0,
        protein_g: Number(customProtein) || 0,
        carbs_g: Number(customCarbs) || 0,
        fat_g: Number(customFat) || 0,
      };
    } else {
      if (!selected) {
        setError('Pick a food from the list first.');
        return;
      }
      const scaled = scale(selected, qty);
      row = {
        user_id: ownerId,
        meal_type: meal,
        log_date: logDate,
        food_id: selected.id,
        custom_food_name: selected.name,
        quantity: qty,
        ...scaled,
      };
    }

    setSaving(true);
    const { error: err } = await supabase.from('diet_logs').insert(row);
    setSaving(false);
    if (err) {
      setError('Could not save. Please try again.');
      return;
    }
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-card bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink">Add to {MEAL_LABELS[meal]}</h3>
          <button onClick={onClose} className="rounded-full p-1 text-muted hover:text-ink" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        {!customMode && !selected && (
          <>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                autoFocus
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Search foods (roti, dal, egg...)"
                className={`${inputClass} pl-10`}
              />
            </div>
            {foods && (
              <div className="mt-3 flex max-h-56 flex-col gap-1 overflow-y-auto">
                {foods.length === 0 && <p className="py-4 text-center text-sm text-muted">No foods found.</p>}
                {foods.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setSelected(f)}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-black/5"
                  >
                    <span className="text-sm text-ink">{f.name}</span>
                    <span className="text-xs text-muted">
                      {f.calories} kcal · {f.serving_unit}
                    </span>
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => setCustomMode(true)}
              className="mt-3 w-full rounded-full border border-black/15 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              Add custom food
            </button>
          </>
        )}

        {!customMode && selected && (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl bg-black/5 p-4">
              <p className="font-medium text-ink">{selected.name}</p>
              <p className="text-xs text-muted">per {selected.serving_unit}</p>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-ink">Quantity ({selected.serving_unit})</label>
              <input
                type="number"
                min={0.25}
                step={0.25}
                value={qty}
                onChange={(e) => setQty(Math.max(0.25, Number(e.target.value) || 0.25))}
                className={inputClass}
              />
            </div>
            {preview && (
              <div className="grid grid-cols-4 gap-2 rounded-2xl bg-brand/10 p-3 text-center">
                <div>
                  <p className="font-display text-sm font-bold text-accent">{preview.calories}</p>
                  <p className="text-[10px] text-muted">kcal</p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-ink">{preview.protein_g}g</p>
                  <p className="text-[10px] text-muted">protein</p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-ink">{preview.carbs_g}g</p>
                  <p className="text-[10px] text-muted">carbs</p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-ink">{preview.fat_g}g</p>
                  <p className="text-[10px] text-muted">fat</p>
                </div>
              </div>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => setSelected(null)}
                className="flex-1 rounded-full border border-black/15 px-4 py-2.5 text-sm font-medium text-ink"
              >
                Back
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="flex-1 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-onbrand disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Add'}
              </button>
            </div>
          </div>
        )}

        {customMode && (
          <div className="flex flex-col gap-3">
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Food name"
              className={inputClass}
            />
            <div className="grid grid-cols-2 gap-3">
              <input type="number" min={0} value={customCal} onChange={(e) => setCustomCal(e.target.value)} placeholder="Calories" className={inputClass} />
              <input type="number" min={0} value={customProtein} onChange={(e) => setCustomProtein(e.target.value)} placeholder="Protein (g)" className={inputClass} />
              <input type="number" min={0} value={customCarbs} onChange={(e) => setCustomCarbs(e.target.value)} placeholder="Carbs (g)" className={inputClass} />
              <input type="number" min={0} value={customFat} onChange={(e) => setCustomFat(e.target.value)} placeholder="Fat (g)" className={inputClass} />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-3">
              <button onClick={() => setCustomMode(false)} className="flex-1 rounded-full border border-black/15 px-4 py-2.5 text-sm font-medium text-ink">
                Back
              </button>
              <button onClick={save} disabled={saving} className="flex-1 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-onbrand disabled:opacity-50">
                {saving ? 'Saving...' : 'Add'}
              </button>
            </div>
          </div>
        )}

        {!customMode && selected && error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}

export interface EditModalProps {
  log: Pick<DietLog, 'id' | 'quantity' | 'calories' | 'protein_g' | 'carbs_g' | 'fat_g' | 'custom_food_name'>;
  ownerId: string;
  onClose: () => void;
  onSaved: () => void;
}

export function EditLogModal({ log, ownerId, onClose, onSaved }: EditModalProps) {
  const [qty, setQty] = useState(log.quantity);
  const [cal, setCal] = useState(Number(log.calories));
  const [saving, setSaving] = useState(false);

  const baseCal = Number(log.calories) / log.quantity;

  const save = async () => {
    setSaving(true);
    const ratio = qty / log.quantity;
    const update: Record<string, unknown> = {
      quantity: qty,
      calories: Number(cal),
      protein_g: Math.round(Number(log.protein_g) * ratio * 10) / 10,
      carbs_g: Math.round(Number(log.carbs_g) * ratio * 10) / 10,
      fat_g: Math.round(Number(log.fat_g) * ratio * 10) / 10,
    };
    if (log.custom_food_name) update.custom_food_name = log.custom_food_name;
    const { error } = await supabase
      .from('diet_logs')
      .update(update)
      .eq('id', log.id)
      .eq('user_id', ownerId);
    setSaving(false);
    if (error) {
      setSaving(false);
      return;
    }
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <div className="w-full max-w-sm rounded-card bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink">Edit Entry</h3>
          <button onClick={onClose} className="rounded-full p-1 text-muted hover:text-ink" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mb-4 text-sm text-muted">
          {log.custom_food_name ?? 'Food'} · {baseCal.toFixed(0)} kcal per serving
        </p>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-ink">Quantity</label>
            <input
              type="number"
              min={0.25}
              step={0.25}
              value={qty}
              onChange={(e) => {
                const q = Math.max(0.25, Number(e.target.value) || 0.25);
                setQty(q);
                setCal(Math.round(baseCal * q));
              }}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-ink">Calories</label>
            <input
              type="number"
              min={0}
              value={cal}
              onChange={(e) => setCal(Number(e.target.value))}
              className={inputClass}
            />
          </div>
          <div className="mt-2 flex gap-3">
            <button onClick={onClose} className="flex-1 rounded-full border border-black/15 px-4 py-2.5 text-sm font-medium text-ink">
              Cancel
            </button>
            <button onClick={save} disabled={saving} className="flex-1 rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-onbrand disabled:opacity-50">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
