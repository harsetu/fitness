import { supabase } from '@/lib/supabase';
import type { ReportLog } from '@/lib/dietReport';

const PAGE = 1000;

/** All entries between two dates. Reads in pages: Supabase returns at most 1000 rows per request. */
export async function fetchDietLogs(start: string, end: string, userId?: string): Promise<ReportLog[]> {
  const rows: ReportLog[] = [];
  for (;;) {
    let query = supabase
      .from('diet_logs')
      .select('user_id, log_date, calories, protein_g, carbs_g, fat_g')
      .gte('log_date', start)
      .lte('log_date', end)
      .order('log_date')
      .order('id')
      .range(rows.length, rows.length + PAGE - 1);
    if (userId) query = query.eq('user_id', userId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    rows.push(...((data as ReportLog[]) ?? []));
    // A project can be set to return fewer rows than asked, so stop only on an empty page.
    if (!data?.length) return rows;
  }
}
