'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartSpec } from '@/lib/types';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#a855f7'];

type Props = {
  chart: ChartSpec;
  rows: Record<string, unknown>[];
  fields: string[];
};

function isNumeric(v: unknown): boolean {
  if (typeof v === 'number') return true;
  if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))) return true;
  return false;
}

/** Fall back to inferring category + value columns if the model omitted them. */
function resolveKeys(chart: ChartSpec, rows: Record<string, unknown>[], fields: string[]) {
  const first = rows[0] ?? {};
  let categoryKey =
    chart.type === 'map' ? chart.labelKey ?? chart.xKey : chart.xKey ?? chart.labelKey;
  let valueKeys =
    chart.type === 'map'
      ? chart.valueKey
        ? [chart.valueKey]
        : chart.yKeys
      : chart.yKeys.length
        ? chart.yKeys
        : chart.valueKey
          ? [chart.valueKey]
          : [];

  if (!categoryKey) categoryKey = fields.find((f) => !isNumeric(first[f])) ?? fields[0] ?? null;
  valueKeys = valueKeys.filter((k) => fields.includes(k));
  if (valueKeys.length === 0) {
    valueKeys = fields.filter((f) => f !== categoryKey && isNumeric(first[f])).slice(0, 2);
  }
  return { categoryKey, valueKeys };
}

export default function ChartView({ chart, rows, fields }: Props) {
  if (chart.type === 'table' || rows.length === 0) return null;

  const { categoryKey, valueKeys } = resolveKeys(chart, rows, fields);
  if (!categoryKey || valueKeys.length === 0) return null;

  const data = rows.slice(0, 20).map((r) => {
    const point: Record<string, unknown> = { [categoryKey]: String(r[categoryKey]) };
    for (const k of valueKeys) point[k] = Number(r[k]);
    return point;
  });

  const axisStyle = { fill: '#93a0bd', fontSize: 12 };
  const isMap = chart.type === 'map';

  return (
    <div className="mt-4">
      {isMap && (
        <p className="mb-2 text-xs text-muted">
          Ranked view by {categoryKey}. (Choropleth map is on the roadmap.)
        </p>
      )}
      <ResponsiveContainer width="100%" height={Math.max(260, Math.min(data.length * 34, 520))}>
        {chart.type === 'line' ? (
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#232c44" />
            <XAxis dataKey={categoryKey} tick={axisStyle} stroke="#232c44" />
            <YAxis tick={axisStyle} stroke="#232c44" />
            <Tooltip
              contentStyle={{ background: '#161d30', border: '1px solid #232c44', borderRadius: 8, color: '#e6ebf5' }}
            />
            {valueKeys.map((k, i) => (
              <Line key={k} type="monotone" dataKey={k} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
            ))}
          </LineChart>
        ) : (
          <BarChart data={data} layout="vertical" margin={{ top: 8, right: 24, bottom: 8, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#232c44" horizontal={false} />
            <XAxis type="number" tick={axisStyle} stroke="#232c44" />
            <YAxis type="category" dataKey={categoryKey} tick={axisStyle} stroke="#232c44" width={110} />
            <Tooltip
              cursor={{ fill: '#ffffff08' }}
              contentStyle={{ background: '#161d30', border: '1px solid #232c44', borderRadius: 8, color: '#e6ebf5' }}
            />
            {valueKeys.map((k, ki) => (
              <Bar key={k} dataKey={k} radius={[0, 4, 4, 0]}>
                {data.map((_, i) => (
                  <Cell key={i} fill={COLORS[ki % COLORS.length]} />
                ))}
              </Bar>
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
