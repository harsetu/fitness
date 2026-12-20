import { Download } from 'lucide-react';
import { exportRows, type ExportRow } from '@/lib/exportRows';

export default function ExportButtons({ rows, fileName }: { rows: ExportRow[]; fileName: string }) {
  return (
    <div className="flex gap-2">
      {(['xlsx', 'csv'] as const).map((type) => (
        <button
          key={type}
          type="button"
          disabled={rows.length === 0}
          onClick={() => exportRows(rows, fileName, type)}
          className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" /> {type === 'xlsx' ? 'Excel' : 'CSV'}
        </button>
      ))}
    </div>
  );
}
