'use client';

type Props = {
  rows: Record<string, unknown>[];
  fields: string[];
};

function formatCell(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') {
    return Number.isInteger(v) ? v.toLocaleString() : v.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  if (typeof v === 'string') {
    // Trim ISO timestamps to a readable date.
    const m = /^(\d{4}-\d{2}-\d{2})T/.exec(v);
    if (m) return m[1];
    const n = Number(v);
    if (v.trim() !== '' && !Number.isNaN(n)) {
      return Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
    }
    return v;
  }
  return String(v);
}

export default function DataTable({ rows, fields }: Props) {
  if (rows.length === 0) return <p className="text-sm text-muted">No rows returned.</p>;

  return (
    <div className="max-h-80 overflow-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="sticky top-0 bg-surface-2 text-xs uppercase tracking-wide text-muted">
          <tr>
            {fields.map((f) => (
              <th key={f} className="whitespace-nowrap px-3 py-2 font-medium">
                {f}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 100).map((r, i) => (
            <tr key={i} className="border-t border-border/60 hover:bg-surface-2/50">
              {fields.map((f) => (
                <td key={f} className="whitespace-nowrap px-3 py-1.5 font-mono text-[13px]">
                  {formatCell(r[f])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
