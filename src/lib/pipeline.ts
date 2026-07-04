import { CONFIG } from './config';
import { plan } from './agents/planner';
import { writeSql } from './agents/sql-writer';
import { analyze } from './agents/analyst';
import { guardSql } from './guardrails';
import { dryRun, runQuery, formatBytes } from './bigquery';
import type { AskResponse, Timings } from './types';

async function timed<T>(fn: () => Promise<T>): Promise<{ value: T; ms: number }> {
  const s = Date.now();
  const value = await fn();
  return { value, ms: Date.now() - s };
}

/**
 * The full 5-stage agent pipeline for one question:
 * plan -> write SQL -> guard -> dry-run -> execute -> analyze.
 * Returns a structured response with the SQL, data, analysis and timings so
 * the UI can show the whole chain transparently.
 */
export async function ask(question: string): Promise<AskResponse> {
  const t0 = Date.now();
  const timings: Timings = { planMs: 0, sqlMs: 0, execMs: 0, analysisMs: 0, totalMs: 0 };

  // 1. Plan
  const planned = await timed(() => plan(question));
  timings.planMs = planned.ms;
  if (planned.value.needsClarification && planned.value.clarification) {
    return {
      question,
      plan: planned.value,
      needsClarification: true,
      clarification: planned.value.clarification,
      timings: { ...timings, totalMs: Date.now() - t0 },
    };
  }

  // 2. Write SQL
  const written = await timed(() => writeSql(question, planned.value));
  timings.sqlMs = written.ms;

  // 3. Guard
  const guard = guardSql(written.value.sql);
  if (!guard.ok) {
    return {
      question,
      plan: planned.value,
      sql: written.value.sql,
      sqlExplanation: written.value.explanation,
      error: `Query blocked by safety guard: ${guard.reason}`,
      timings: { ...timings, totalMs: Date.now() - t0 },
    };
  }

  // 4. Dry-run cost check
  const estimate = await dryRun(guard.sql);
  if (estimate.bytesProcessed > CONFIG.maxBytesBilled) {
    return {
      question,
      plan: planned.value,
      sql: guard.sql,
      sqlExplanation: written.value.explanation,
      dryRunBytes: estimate.bytesProcessed,
      error: `This query would scan ${formatBytes(estimate.bytesProcessed)}, above the ${formatBytes(
        CONFIG.maxBytesBilled,
      )} safety limit. Try narrowing the time range or filters.`,
      timings: { ...timings, totalMs: Date.now() - t0 },
    };
  }

  // 5. Execute
  const exec = await timed(() => runQuery(guard.sql));
  timings.execMs = exec.ms;

  // 6. Analyze
  const analysis = await timed(() =>
    analyze(question, planned.value, exec.value.rows, exec.value.fields),
  );
  timings.analysisMs = analysis.ms;

  timings.totalMs = Date.now() - t0;
  return {
    question,
    plan: planned.value,
    sql: guard.sql,
    sqlExplanation: written.value.explanation,
    dryRunBytes: estimate.bytesProcessed,
    exec: exec.value,
    analysis: analysis.value,
    timings,
  };
}
