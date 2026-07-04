import { generateObject } from 'ai';
import { z } from 'zod';
import { gemini } from '../model';
import type { Analysis, Plan } from '../types';

const chartSchema = z.object({
  type: z.enum(['table', 'bar', 'line', 'map']),
  xKey: z.string().nullable().describe('Field for the x-axis / category (bar, line).'),
  yKeys: z.array(z.string()).describe('Numeric field(s) to plot.'),
  labelKey: z.string().nullable().describe('Region id field for maps (ward/community_area).'),
  valueKey: z.string().nullable().describe('Metric field for maps.'),
});

const analysisSchema = z.object({
  finding: z.string().describe('2-3 sentences answering the question, grounded ONLY in the rows.'),
  recommendation: z.string().describe('The concrete decision/action a user should take from this.'),
  caveats: z.string().nullable().describe('Any data caveat worth flagging, else null.'),
  chart: chartSchema,
});

const SYSTEM = `You are the ANALYST in a civic-data agent. You receive the actual result rows of a
BigQuery query and must:
- write a concise finding grounded ONLY in the data provided (never invent numbers),
- give one concrete, actionable recommendation (the decision the tool enables),
- pick chart keys using the EXACT field names present in the rows.
For a "map" chart, labelKey must be the region column (borough or zip) and valueKey the metric.
For "bar"/"line", set xKey (the category/time field) and yKeys (numeric fields).`;

export async function analyze(
  question: string,
  planned: Plan,
  rows: Record<string, unknown>[],
  fields: string[],
): Promise<Analysis> {
  const sample = rows.slice(0, 50);
  const { object } = await generateObject({
    model: gemini,
    schema: analysisSchema,
    system: SYSTEM,
    prompt: `User question: "${question}"
Suggested viz from planner: ${planned.viz} (geoLevel: ${planned.geoLevel})
Result fields: ${fields.join(', ')}
Row count: ${rows.length}
Rows (JSON sample):
${JSON.stringify(sample)}`,
  });
  return object;
}
