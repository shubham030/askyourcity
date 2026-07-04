# AskYourCity 🏙️

**Talk to your city's open data in plain English — and get a governed answer, chart, and recommendation in seconds.**

Built for the *AI for Better Living and Smarter Communities* challenge: a data-intelligence tool people would actually use, where AI acceleration turns hours of analyst work into a decision in seconds.

> "Which ZIP codes had the most pedestrian injuries from crashes, and do they overlap with low-income areas?" → AskYourCity writes the SQL, runs it on BigQuery, plots it, and tells you *which areas to prioritize and why.*

---

## What it does

Anyone — a city official, a councillor, a journalist, an engaged citizen — asks a question in natural language. A **multi-agent pipeline** turns it into a safe, governed BigQuery query over live civic open data and returns a plain-language finding, a chart, and a concrete recommendation. No SQL, no dashboards, no analyst required.

## Why it matters (the acceleration story)

| | Before | With AskYourCity |
|---|---|---|
| Who can answer | A data analyst | Anyone |
| Time to answer | 1–3 hours (find table, write SQL, join, plot, interpret) | **~8 seconds** |
| Output | A chart | A chart **+ the decision to make** |

Every answer shows the exact latency and data scanned, so the acceleration is visible, not claimed.

## Architecture

A five-stage agent pipeline — each step is inspectable and independently guarded:

```
  Natural-language question
            │
   1. PLANNER (Gemini)      decompose → pick tables from the schema catalog → choose a chart
            │
   2. SQL WRITER (Gemini)   schema-grounded text → BigQuery Standard SQL (allowlisted tables only)
            │
   3. VALIDATOR (code)      SELECT-only · single statement · table allowlist · forced LIMIT
            │
   4. DRY-RUN + EXECUTOR    estimate bytes → block if > cap → run with maximumBytesBilled
            │
   5. ANALYST (Gemini)      rows → finding + recommendation + chart spec (grounded in real data)
            │
     Answer · chart · data table · "show me the SQL" transparency panel
```

The **schema catalog** (`src/lib/catalog.ts`) is the grounding that makes text-to-SQL reliable: every allowed table is described with column meanings and worked `question → SQL` examples. The validator derives its allowlist from the same file, so the model can never touch a table you didn't approve.

## Safety / "would an org deploy this?"

Text-to-SQL is exposed to the public, so it is guarded in depth:

- **Read-only service account** (BigQuery Data Viewer + Job User) — cannot mutate or export.
- **SQL guard** — SELECT/WITH only, single statement, fully-qualified table allowlist, forced row `LIMIT`.
- **Dry-run cost check** — estimates bytes scanned and blocks anything above the cap before it runs.
- **`maximumBytesBilled` (1 GB default)** — BigQuery physically refuses to bill more; no runaway cost.
- **Transparency panel** — the generated SQL and the plan are shown to the user for every answer.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| LLM | Google **Gemini** via the Vercel **AI SDK** (`@ai-sdk/google`) |
| Data | Google **BigQuery** public datasets (NYC 311, NYC Collisions, US Census ACS) |
| APAC add-on | India city air-quality loaded into your own BigQuery dataset |
| Charts | Recharts · Styling: Tailwind CSS v4 |
| Deploy | Vercel (or Cloud Run) |

## Datasets

- `bigquery-public-data.new_york_311.311_service_requests`
- `bigquery-public-data.new_york_mv_collisions.nypd_mv_collisions`
- `bigquery-public-data.census_bureau_acs.zip_codes_2018_5yr`
- `bigquery-public-data.openaq.global_air_quality` — India / global air quality (filtered to `country = "IN"`)

## Local setup

```bash
pnpm install
cp .env.local.example .env.local   # then fill in the two credentials
pnpm dev                           # http://localhost:3000
```

Required env vars (see `.env.local.example`):

| Var | What | Where |
|---|---|---|
| `GEMINI_API_KEY` | Gemini API key | https://aistudio.google.com/apikey (free, no billing) |
| `GCP_PROJECT_ID` | Your Google Cloud project id | Cloud Console |
| `GOOGLE_APPLICATION_CREDENTIALS_JSON` | Service-account JSON (one line) | IAM → Service Accounts → Keys |

Check your credentials are wired up: open `/api/health` → `{ "ready": true }`.

> **No billing account?** BigQuery has a **sandbox** mode (no credit card) that gives 1 TB of free queries/month — plenty for this app, which only runs read-only SELECTs. Gemini's AI Studio key is also free. See the cost notes below.

## Deploy to Vercel

```bash
vercel            # link + deploy a preview
vercel --prod     # production URL for submission
```

Add the same three env vars in the Vercel dashboard (Project → Settings → Environment Variables). Paste the service-account JSON as-is (multi-line is fine in the dashboard).

## India / APAC data

India air quality is built in via the public `bigquery-public-data.openaq.global_air_quality`
dataset (no loading needed). Ask things like *"Which Indian cities have the worst PM2.5 air quality?"*
or *"How did Delhi's PM2.5 change year over year?"*.

To add your own custom India city data instead, `scripts/load-india-data.sh` loads a CSV into your
own BigQuery dataset; register the table in `src/lib/catalog.ts`.

## Cost

Effectively **$0** for BigQuery, and a few dollars at most for Gemini:

- **BigQuery** — first 1 TB scanned/month is free; every query here is capped at 1 GB. Public datasets cost nothing to store.
- **Gemini** — ~3 calls per question (~half a cent on `gemini-2.5-flash`). A key from a project *without* billing uses the free tier ($0, rate-limited); a key from a billing-enabled project uses the paid tier (no rate limits, ~$0.005/question).
- **Vercel Hobby** — free.

The 1 GB `maximumBytesBilled` cap means a query cannot cost more than a fraction of a cent even if it tried.

## Roadmap

- Real choropleth maps (Leaflet + ward GeoJSON) for `map`-type answers
- Follow-up / conversational refinement of a question
- More cities and datasets via the catalog (transit, budgets, permits)
- Proactive alerts ("notify me when complaints in ward X spike")

---

*Answers are AI-generated. The generated SQL is always shown — verify before acting on any result.*
