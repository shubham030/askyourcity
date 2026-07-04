export type VizType = 'table' | 'bar' | 'line' | 'map';

/** Output of the Planner agent. */
export type Plan = {
  interpretation: string;
  tables: string[];
  subQuestions: string[];
  viz: VizType;
  geoLevel: 'borough' | 'zip' | 'community_board' | 'city' | 'none';
  needsClarification: boolean;
  clarification: string | null;
};

/** Chart rendering instructions chosen by the Analyst agent. */
export type ChartSpec = {
  type: VizType;
  xKey: string | null;
  yKeys: string[];
  labelKey: string | null;
  valueKey: string | null;
};

/** Output of the Analyst agent. */
export type Analysis = {
  finding: string;
  recommendation: string;
  caveats: string | null;
  chart: ChartSpec;
};

export type ExecResult = {
  rows: Record<string, unknown>[];
  fields: string[];
  bytesProcessed: number;
  rowCount: number;
  cacheHit: boolean;
  ms: number;
};

export type Timings = {
  planMs: number;
  sqlMs: number;
  execMs: number;
  analysisMs: number;
  totalMs: number;
};

/** The full response returned to the UI for one question. */
export type AskResponse = {
  question: string;
  plan?: Plan;
  sql?: string;
  sqlExplanation?: string;
  exec?: ExecResult;
  analysis?: Analysis;
  timings?: Timings;
  dryRunBytes?: number;
  needsClarification?: boolean;
  clarification?: string;
  error?: string;
};
