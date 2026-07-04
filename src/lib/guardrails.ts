import { ALLOWED_TABLES } from './catalog';
import { CONFIG } from './config';

/**
 * Defense-in-depth SQL validation. This runs BEFORE any query touches
 * BigQuery. Combined with (a) a read-only service account, (b) a dry-run byte
 * estimate, and (c) maximumBytesBilled, it makes the text-to-SQL layer safe to
 * expose publicly.
 */
export type GuardResult =
  | { ok: true; sql: string }
  | { ok: false; reason: string };

const FORBIDDEN =
  /\b(insert|update|delete|drop|alter|truncate|merge|grant|revoke|call)\b/i;
const CREATE_STMT =
  /\bcreate\s+(or\s+replace\s+)?(table|view|external|function|schema|procedure|materialized)\b/i;
const EXPORT_STMT = /\bexport\s+data\b/i;
const TABLE_REF = /`([a-z0-9_-]+\.[a-z0-9_]+\.[a-z0-9_]+)`/gi;

export function guardSql(raw: string): GuardResult {
  let sql = raw.trim();

  // Strip any stray markdown fences the model may emit.
  sql = sql
    .replace(/^```sql\s*/i, '')
    .replace(/^```\s*/, '')
    .replace(/```$/, '')
    .trim();

  // Strip trailing semicolons.
  sql = sql.replace(/;+\s*$/, '').trim();

  if (!sql) return { ok: false, reason: 'The generated query was empty.' };

  // Reject multiple statements outright.
  if (sql.includes(';')) {
    return { ok: false, reason: 'Only a single statement is allowed.' };
  }

  // Must be a read.
  if (!/^(with|select)\b/i.test(sql)) {
    return { ok: false, reason: 'Only SELECT / WITH queries are allowed.' };
  }

  if (FORBIDDEN.test(sql) || CREATE_STMT.test(sql) || EXPORT_STMT.test(sql)) {
    return { ok: false, reason: 'The query contained a non-read operation.' };
  }

  // Every fully-qualified table reference must be in the allowlist, and there
  // must be at least one (forces backticked, catalog-approved tables).
  const refs = [...sql.matchAll(TABLE_REF)].map((m) => m[1]);
  if (refs.length === 0) {
    return {
      ok: false,
      reason: 'No approved fully-qualified table reference was found.',
    };
  }
  for (const ref of refs) {
    if (!ALLOWED_TABLES.has(ref)) {
      return { ok: false, reason: `Table not in the allowlist: ${ref}` };
    }
  }

  // Enforce a row LIMIT if the model did not add one.
  if (!/\blimit\s+\d+/i.test(sql)) {
    sql = `${sql}\nLIMIT ${CONFIG.rowLimit}`;
  }

  return { ok: true, sql };
}
