import { NextResponse } from 'next/server';
import { ask } from '@/lib/pipeline';
import { assertServerEnv } from '@/lib/config';

// BigQuery + the Google SDK need the Node.js runtime (not edge).
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    assertServerEnv();
    const body = (await req.json()) as { question?: unknown };
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    if (!question) {
      return NextResponse.json({ error: 'A question is required.' }, { status: 400 });
    }
    const result = await ask(question.slice(0, 500));
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
