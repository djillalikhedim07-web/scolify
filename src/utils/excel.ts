import * as XLSX from 'xlsx';

export interface ParsedSpreadsheet {
  headers: string[];
  rows: Record<string, string>[];
}

export function exportRowsToExcel(
  filename: string,
  sheetName: string,
  rows: Record<string, string | number | null | undefined>[],
  headers?: string[],
  rtl = true
): void {
  const safeSheet = sheetName.slice(0, 31) || 'Scolify';
  const ws =
    rows.length > 0
      ? XLSX.utils.json_to_sheet(rows, headers ? { header: headers } : undefined)
      : XLSX.utils.aoa_to_sheet(headers ? [headers] : [['']]);

  // Compute readable column widths
  const keys = headers ?? (rows[0] ? Object.keys(rows[0]) : []);
  ws['!cols'] = keys.map((k) => {
    let maxLen = k.length;
    for (const r of rows.slice(0, 100)) {
      const v = String(r[k] ?? '');
      if (v.length > maxLen) maxLen = v.length;
    }
    return { wch: Math.min(42, Math.max(14, maxLen + 4)) };
  });

  const wb = XLSX.utils.book_new();
  wb.Workbook = {
    Views: [{ RTL: rtl }],
  };
  XLSX.utils.book_append_sheet(wb, ws, safeSheet);

  const normalized = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(wb, normalized);
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSpreadsheet> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', codepage: 65001 });
  const firstSheetName = wb.SheetNames[0];
  if (!firstSheetName) {
    return { headers: [], rows: [] };
  }
  const ws = wb.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
    defval: '',
    raw: false,
  });

  const headers =
    rawRows.length > 0
      ? Object.keys(rawRows[0]).map((h) => h.trim()).filter(Boolean)
      : (XLSX.utils.sheet_to_json<string[]>(ws, { header: 1 })[0] ?? [])
          .map((h) => String(h ?? '').trim())
          .filter(Boolean);

  const rows = rawRows
    .map((r) => {
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(r)) {
        clean[k.trim()] = String(v ?? '').trim();
      }
      return clean;
    })
    .filter((r) => Object.values(r).some((v) => v.length > 0));

  return { headers, rows };
}

export function pickField(
  row: Record<string, string>,
  candidates: string[]
): string {
  const normalizedEntries = Object.entries(row).map(([k, v]) => [
    k.toLowerCase().trim(),
    v.trim(),
  ]);
  for (const cand of candidates) {
    const target = cand.toLowerCase().trim();
    const exact = normalizedEntries.find(([k]) => k === target);
    if (exact && exact[1]) return exact[1];
  }
  for (const cand of candidates) {
    const target = cand.toLowerCase().trim();
    const partial = normalizedEntries.find(([k]) => k.includes(target));
    if (partial && partial[1]) return partial[1];
  }
  return '';
}
