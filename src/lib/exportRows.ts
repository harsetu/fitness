export type ExportRow = Record<string, string | number | null>;

/** Downloads rows as an Excel or CSV file. */
export async function exportRows(rows: ExportRow[], fileName: string, type: 'xlsx' | 'csv') {
  // Loaded on demand: the library is large and only admins need it.
  const XLSX = await import('xlsx');
  // A CSV cell starting with = + - @ runs as a formula in spreadsheet apps.
  const safe =
    type === 'csv'
      ? rows.map((r) =>
          Object.fromEntries(
            Object.entries(r).map(([k, v]) => [k, typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v])
          )
        )
      : rows;
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(safe), 'Data');
  XLSX.writeFile(book, `${fileName}.${type}`, { bookType: type });
}
