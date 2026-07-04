'use client';

import { useState } from 'react';
import { AlertTriangle, ChevronDown, Database, Lightbulb, Timer, Zap } from 'lucide-react';
import type { AskResponse } from '@/lib/types';
import ChartView from './ChartView';
import DataTable from './DataTable';

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value < 10 ? 2 : 1)} ${units[unit]}`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-mono text-sm text-foreground">{value}</span>
      <span className="text-[11px] uppercase tracking-wide text-muted">{label}</span>
    </div>
  );
}

export default function ResultView({ data }: { data: AskResponse }) {
  const [showDetails, setShowDetails] = useState(false);

  if (data.needsClarification) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-200">
        <p className="font-medium">I need a bit more detail</p>
        <p className="mt-1 text-amber-100/80">{data.clarification}</p>
      </div>
    );
  }

  if (data.error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4">
        <div className="flex items-center gap-2 text-red-300">
          <AlertTriangle size={16} />
          <p className="text-sm font-medium">Could not answer that</p>
        </div>
        <p className="mt-1 text-sm text-red-200/80">{data.error}</p>
        {data.sql && (
          <pre className="mt-3 overflow-auto rounded-lg bg-black/30 p-3 font-mono text-xs text-muted">
            {data.sql}
          </pre>
        )}
      </div>
    );
  }

  const { analysis, exec, timings, sql, plan } = data;
  const totalSec = timings ? (timings.totalMs / 1000).toFixed(1) : '—';

  return (
    <div className="space-y-4">
      {/* Finding + recommendation */}
      {analysis && (
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-[15px] leading-relaxed text-foreground">{analysis.finding}</p>
          <div className="mt-4 flex gap-3 rounded-lg border border-accent-2/25 bg-accent-2/5 p-3">
            <Lightbulb size={18} className="mt-0.5 shrink-0 text-accent-2" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-accent-2">Recommendation</p>
              <p className="mt-0.5 text-sm text-foreground">{analysis.recommendation}</p>
            </div>
          </div>
          {analysis.caveats && (
            <p className="mt-3 text-xs text-muted">
              <span className="font-medium">Caveat:</span> {analysis.caveats}
            </p>
          )}
        </div>
      )}

      {/* Acceleration / timings strip */}
      {timings && exec && (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center gap-2 text-accent">
            <Zap size={16} />
            <span className="text-sm font-semibold">Answered in {totalSec}s</span>
          </div>
          <Stat label="rows" value={exec.rowCount.toLocaleString()} />
          <Stat label="data scanned" value={formatBytes(exec.bytesProcessed)} />
          <Stat label="SQL gen" value={`${(timings.sqlMs / 1000).toFixed(1)}s`} />
          <Stat label="query" value={`${(timings.execMs / 1000).toFixed(1)}s`} />
          {exec.cacheHit && <span className="text-[11px] text-accent-2">cache hit</span>}
        </div>
      )}

      {/* Chart */}
      {analysis && exec && exec.rows.length > 0 && (
        <div className="rounded-xl border border-border bg-surface p-5">
          <ChartView chart={analysis.chart} rows={exec.rows} fields={exec.fields} />
        </div>
      )}

      {/* Data table */}
      {exec && (
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center gap-2 text-muted">
            <Database size={15} />
            <span className="text-xs font-semibold uppercase tracking-wide">Data</span>
          </div>
          <DataTable rows={exec.rows} fields={exec.fields} />
        </div>
      )}

      {/* Transparency panel */}
      <div className="rounded-xl border border-border bg-surface">
        <button
          onClick={() => setShowDetails((s) => !s)}
          className="flex w-full items-center justify-between px-5 py-3 text-left"
        >
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
            <Timer size={14} /> How this answer was produced
          </span>
          <ChevronDown size={16} className={`text-muted transition-transform ${showDetails ? 'rotate-180' : ''}`} />
        </button>
        {showDetails && (
          <div className="space-y-4 border-t border-border px-5 py-4">
            {plan && (
              <div>
                <p className="text-xs font-semibold text-muted">Planner read this as</p>
                <p className="mt-1 text-sm text-foreground">{plan.interpretation}</p>
                <p className="mt-1 text-xs text-muted">
                  tables: {plan.tables.join(', ') || '—'} · viz: {plan.viz}
                </p>
              </div>
            )}
            {sql && (
              <div>
                <p className="text-xs font-semibold text-muted">Generated BigQuery SQL</p>
                <pre className="mt-1 overflow-auto rounded-lg bg-black/30 p-3 font-mono text-xs leading-relaxed text-[#c7d2fe]">
                  {sql}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
