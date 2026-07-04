import { generateObject } from 'ai';
import { z } from 'zod';
import { gemini } from '../model';
import { catalogPrompt, examplesPrompt } from '../catalog';
import type { Plan } from '../types';

const sqlSchema = z.object({
  sql: z.string().describe('A single BigQuery Standard SQL SELECT statement.'),
  explanation: z.string().describe('One plain-English sentence describing what the query does.'),
});

const SYSTEM = `You write BigQuery Standard SQL for a civic-data analytics agent.
STRICT RULES:
- Output exactly ONE read-only SELECT (or WITH ... SELECT) statement. No DDL/DML.
- Reference tables ONLY by their exact fully-qualified backticked name from the catalog.
- Never use a column that is not listed in the catalog.
- Always include an ORDER BY for ranked results and a LIMIT (<= 1000).
- Filter dates on TIMESTAMP columns using TIMESTAMP('YYYY-MM-DD') or EXTRACT(YEAR FROM col).
- Prefer aggregations; alias every computed column with a clear snake_case name.
- Exclude NULL grouping keys (e.g. AND ward IS NOT NULL) when grouping by ward/community_area.`;

export async function writeSql(
  question: string,
  planned: Plan,
): Promise<{ sql: string; explanation: string }> {
  const { object } = await generateObject({
    model: gemini,
    schema: sqlSchema,
    system: SYSTEM,
    prompt: `Relevant tables:\n${catalogPrompt(planned.tables)}

Worked examples:
${examplesPrompt()}

Planner interpretation: ${planned.interpretation}
Sub-steps: ${planned.subQuestions.join('; ')}
User question: "${question}"

Write the SQL.`,
  });
  return object;
}
