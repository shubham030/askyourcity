import { generateObject } from 'ai';
import { z } from 'zod';
import { gemini } from '../model';
import { catalogPrompt } from '../catalog';
import type { Plan } from '../types';

const planSchema = z.object({
  interpretation: z.string().describe('One-sentence restatement of what the user is really asking.'),
  tables: z.array(z.string()).describe('Catalog table KEYS needed to answer (e.g. "chicago_311").'),
  subQuestions: z.array(z.string()).describe('The analytical steps to answer the question.'),
  viz: z.enum(['table', 'bar', 'line', 'map']).describe('Best way to show the answer.'),
  geoLevel: z.enum(['borough', 'zip', 'community_board', 'city', 'none']),
  needsClarification: z.boolean(),
  clarification: z.string().nullable().describe('If ambiguous, the question to ask the user.'),
});

const SYSTEM = `You are the PLANNER in a civic-data analytics agent for city officials and citizens.
Given a natural-language question and a catalog of available BigQuery tables, decide:
- which catalog table KEYS are needed,
- the analytical sub-steps,
- the best visualization: "bar" for rankings/categories, "line" for time trends, "map" for anything broken down by borough or ZIP, "table" otherwise,
- geoLevel: "borough", "zip", "community_board" or "city" if the answer is geographic, else "none".
The catalog covers New York City civic data (311 complaints, traffic collisions, census income) and
India / global air quality (OpenAQ). Air-quality questions about Indian cities map to the india_air table.
Only set needsClarification=true if the question truly cannot be mapped to the catalog.
Never invent tables or columns that are not in the catalog.`;

export async function plan(question: string): Promise<Plan> {
  const { object } = await generateObject({
    model: gemini,
    schema: planSchema,
    system: SYSTEM,
    prompt: `Available tables:\n${catalogPrompt()}\n\nUser question: "${question}"`,
  });
  return object;
}
