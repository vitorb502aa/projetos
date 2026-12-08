/** CSV com ponto e vírgula e BOM, para abrir certo no Excel em português. */
export function toCSV(rows: Array<Record<string, string | number | null | undefined>>, headers: { key: string; label: string }[]): string {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    // evita fórmulas maliciosas ao abrir em planilhas
    const safe = /^[=+\-@]/.test(s) && !/^-?\d/.test(s) ? `'${s}` : s;
    return /[;"\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const lines = [headers.map((h) => esc(h.label)).join(";"), ...rows.map((r) => headers.map((h) => esc(r[h.key])).join(";"))];
  return "﻿" + lines.join("\r\n");
}

export const centsToCSV = (c: number) => (c / 100).toFixed(2).replace(".", ",");
