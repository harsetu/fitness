import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { DailyTargets } from '@/lib/dietTypes';

export const DEFAULT_TARGETS: DailyTargets = {
  daily_calorie_target: 2000,
  protein_target_g: 120,
  carbs_target_g: 220,
  fat_target_g: 65,
};

export function useTargets(userId: string | undefined) {
  const [targets, setTargets] = useState<DailyTargets>(DEFAULT_TARGETS);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from('profiles')
      .select('daily_calorie_target, protein_target_g, carbs_target_g, fat_target_g')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setTargets(data as DailyTargets);
      });
  }, [userId]);

  return targets;
}
