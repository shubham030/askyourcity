'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Building2, Sparkles } from 'lucide-react';
import type { AskResponse } from '@/lib/types';
import ResultView from '@/components/ResultView';

const EXAMPLES = [
  'Top 10 most common 311 complaints in 2020',
  'Which borough had the most noise complaints in 2020?',
  'Which Indian cities have the worst PM2.5 air quality?',
  'Which ZIP codes had the most pedestrian injuries from crashes?',
  'Do boroughs with more complaints have lower median income?',
];

const STEPS = ['Planning', 'Writing SQL', 'Safety check', 'Querying BigQuery', 'Analyzing'];

export default function Home() {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<AskResponse | null>(null);
  const [asked, setAsked] = useState('');
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (loading) {
      setStep(0);
      timer.current = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 1400);
    } else if (timer.current) {
      clearInterval(timer.current);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [loading]);

  async function run(q: string) {
    const query = q.trim();
    if (!query || loading) return;
    setLoading(true);
    setResult(null);
    setAsked(query);
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: query }),
      });
      const data = (await res.json()) as AskResponse;
      setResult(data);
    } catch {
      setResult({ question: query, error: 'Network error — could not reach the server.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-10 sm:py-16">
      {/* Header */}
      <header className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
          <Building2 size={13} className="text-accent" />
          New York City + India open data · live via BigQuery
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Ask<span className="text-accent">Your</span>City
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
          Ask about your city in plain English. A multi-agent pipeline writes governed SQL,
          queries live open data, and hands back an answer, chart and recommendation — in seconds.
        </p>
      </header>

      {/* Input */}
      <div className="rounded-2xl border border-border bg-surface p-2 shadow-lg shadow-black/20">
        <div className="flex items-end gap-2">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                run(question);
              }
            }}
            rows={1}
            placeholder="e.g. Which borough had the most noise complaints in 2020?"
            className="max-h-32 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-muted/70"
          />
          <button
            onClick={() => run(question)}
            disabled={loading || !question.trim()}
            className="mb-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent text-white transition hover:opacity-90 disabled:opacity-40"
            aria-label="Ask"
          >
            <ArrowUp size={18} />
          </button>
        </div>
      </div>

      {/* Example chips */}
      {!result && !loading && (
        <div className="mt-5">
          <div className="mb-2 flex items-center gap-1.5 text-xs text-muted">
            <Sparkles size={13} /> Try one
          </div>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => {
                  setQuestion(ex);
                  run(ex);
                }}
                className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-muted transition hover:border-accent/50 hover:text-foreground"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="mt-6 rounded-xl border border-border bg-surface p-5">
          <p className="mb-3 text-sm text-muted">
            Working on: <span className="text-foreground">{asked}</span>
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-2 text-sm">
                <span
                  className={`h-2 w-2 rounded-full ${
                    i < step ? 'bg-accent-2' : i === step ? 'bg-accent pulse-dot' : 'bg-border'
                  }`}
                />
                <span className={i <= step ? 'text-foreground' : 'text-muted'}>{s}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Result */}
      {result && !loading && (
        <div className="mt-6">
          <p className="mb-3 text-sm text-muted">
            You asked: <span className="text-foreground">{asked}</span>
          </p>
          <ResultView data={result} />
        </div>
      )}

      <footer className="mt-auto pt-10 text-center text-xs text-muted/70">
        Data: NYC 311 · NYC Collisions · US Census ACS · OpenAQ India air quality, via Google BigQuery public datasets.
        Answers are AI-generated — verify the SQL before acting.
      </footer>
    </main>
  );
}
