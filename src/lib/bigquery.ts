import { BigQuery } from '@google-cloud/bigquery';
import { CONFIG, getCredentials } from './config';
import type { ExecResult } from './types';

let client: BigQuery | null = null;

function getClient(): BigQuery {
  if (client) return client;
  const credentials = getCredentials();
  client = new BigQuery({
    projectId: CONFIG.gcpProjectId,
    ...(credentials ? { credentials } : {}),
  });
  return client;
}

/** Estimate how many bytes a query will scan without running it. */
export async function dryRun(sql: string): Promise<{ bytesProcessed: number }> {
  const [job] = await getClient().createQueryJob({
    query: sql,
    dryRun: true,
    useLegacySql: false,
  });
  const bytes = Number(job.metadata?.statistics?.totalBytesProcessed ?? 0);
  return { bytesProcessed: bytes };
}

/**
 * BigQuery returns some cells as wrapper objects (BigQueryTimestamp,
 * BigQueryDate, BigQueryInt/Numeric) that carry a `.value`. Flatten them to
 * plain primitives so they serialize cleanly to the client.
 */
function normalizeRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (v !== null && typeof v === 'object' && 'value' in (v as Record<string, unknown>)) {
      out[k] = (v as { value: unknown }).value;
    } else {
      out[k] = v;
    }
  }
  return out;
}

export async function runQuery(sql: string): Promise<ExecResult> {
  const start = Date.now();
  const [job] = await getClient().createQueryJob({
    query: sql,
    useLegacySql: false,
    maximumBytesBilled: String(CONFIG.maxBytesBilled),
    jobTimeoutMs: CONFIG.queryTimeoutMs,
  });
  const [rows] = await job.getQueryResults();

  const [meta] = await job.getMetadata();
  const stats = meta?.statistics?.query;

  const cleaned = (rows as Record<string, unknown>[]).map(normalizeRow);
  const fields = cleaned.length > 0 ? Object.keys(cleaned[0]) : [];

  return {
    rows: cleaned,
    fields,
    bytesProcessed: Number(stats?.totalBytesProcessed ?? 0),
    rowCount: cleaned.length,
    cacheHit: Boolean(stats?.cacheHit),
    ms: Date.now() - start,
  };
}

export function formatBytes(bytes: number): string {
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
