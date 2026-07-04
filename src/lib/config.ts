/**
 * Central server-side configuration. All secrets come from env vars so the
 * app can be deployed to Vercel (or Cloud Run) without any secrets in source.
 *
 * Gemini runs on Google AI Studio's free tier (GEMINI_API_KEY). BigQuery uses a
 * read-only service account (GOOGLE_APPLICATION_CREDENTIALS_JSON).
 */
export const CONFIG = {
  geminiApiKey:
    process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
  gcpProjectId: process.env.GCP_PROJECT_ID ?? '',
  gcpCredentialsJson: process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON ?? '',
  /** Hard cap on bytes a single query may scan/bill. Default 1 GB. */
  maxBytesBilled: Number(process.env.MAX_BYTES_BILLED ?? 1_000_000_000),
  queryTimeoutMs: Number(process.env.QUERY_TIMEOUT_MS ?? 30_000),
  /** Row cap injected into any query that lacks its own LIMIT. */
  rowLimit: Number(process.env.ROW_LIMIT ?? 1000),
} as const;

/**
 * Parse the service-account JSON once. Returns undefined when not set, in which
 * case the BigQuery client falls back to Application Default Credentials.
 */
export function getCredentials(): Record<string, unknown> | undefined {
  if (!CONFIG.gcpCredentialsJson) return undefined;
  return JSON.parse(CONFIG.gcpCredentialsJson) as Record<string, unknown>;
}

export type EnvStatus = {
  gemini: boolean;
  gcpProject: boolean;
  credentials: boolean;
  model: string;
};

export function envStatus(): EnvStatus {
  return {
    gemini: Boolean(CONFIG.geminiApiKey),
    gcpProject: Boolean(CONFIG.gcpProjectId),
    credentials: Boolean(CONFIG.gcpCredentialsJson),
    model: CONFIG.geminiModel,
  };
}

/** Throws a clear error listing any missing required server env vars. */
export function assertServerEnv(): void {
  const missing: string[] = [];
  if (!CONFIG.geminiApiKey) missing.push('GEMINI_API_KEY');
  if (!CONFIG.gcpProjectId) missing.push('GCP_PROJECT_ID');
  if (!CONFIG.gcpCredentialsJson) missing.push('GOOGLE_APPLICATION_CREDENTIALS_JSON');
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. ` +
        `Copy .env.local.example to .env.local and fill them in.`,
    );
  }
}
