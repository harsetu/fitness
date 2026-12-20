import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface CategoryRow {
  id: number;
  name: string;
  description: string | null;
}

export default function AdminVideosTab({ customerId }: { customerId: string }) {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [assigned, setAssigned] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      supabase.from('video_categories').select('*').order('sort_order'),
      supabase.from('customer_categories').select('category_id').eq('user_id', customerId),
    ]).then(([cats, cc]) => {
      setCategories((cats.data as CategoryRow[]) ?? []);
      setAssigned(new Set((cc.data as { category_id: number }[]).map((r) => r.category_id)));
      setLoading(false);
    });
  }, [customerId]);

  const toggle = async (categoryId: number) => {
    const nowAssigned = assigned.has(categoryId);
    setAssigned((prev) => {
      const next = new Set(prev);
      if (nowAssigned) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
    if (nowAssigned) {
      await supabase
        .from('customer_categories')
        .delete()
        .eq('user_id', customerId)
        .eq('category_id', categoryId);
    } else {
      await supabase
        .from('customer_categories')
        .insert({ user_id: customerId, category_id: categoryId });
    }
  };

  if (loading) return <p className="mt-8 text-center text-muted">Loading...</p>;

  return (
    <div className="rounded-card bg-card p-5 sm:p-7">
      <h2 className="font-display text-lg font-bold text-ink">Assigned Video Categories</h2>
      <p className="mt-1 text-sm text-muted">
        This customer sees only the categories checked here in their Videos tab.
      </p>
      <div className="mt-5 flex flex-col gap-2">
        {categories.map((c) => (
          <label
            key={c.id}
            className="flex cursor-pointer items-center gap-3 rounded-2xl bg-black/5 px-4 py-3 transition-colors hover:bg-black/10"
          >
            <input
              type="checkbox"
              checked={assigned.has(c.id)}
              onChange={() => toggle(c.id)}
              className="h-4 w-4 accent-accent"
            />
            <span className="flex-1">
              <span className="block text-sm font-medium text-ink">{c.name}</span>
              {c.description && <span className="block text-xs text-muted">{c.description}</span>}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
