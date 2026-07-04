# AskYourCity — Submission Notes

## Brief description (paste into the form)

AskYourCity turns a city's open data into answers anyone can get. You ask a question in
plain English, and a pipeline of Gemini agents plans the query, writes BigQuery SQL grounded
on a schema catalog, checks it for safety and cost, runs it against live public datasets, and
returns a written answer, a chart, and a recommendation in about eight seconds. It is built on
Google BigQuery and Gemini, with guardrails (read-only access, a table allowlist, SELECT-only
checks, and a 1 GB cost cap) that make it safe to expose publicly. The current build answers
questions across New York City (311 complaints, traffic collisions, census income) and India
(city air quality via OpenAQ), and the same catalog can point at any city's data.

## Submission checklist

- [x] Working prototype (runs locally, verified end to end)
- [ ] Deployment link (deploy to Vercel — see below)
- [x] Final project deck (`AskYourCity_Submission.pptx` + PDF)
- [ ] GitHub repository (public)
- [ ] Demo video (<= 3 minutes)
- [x] Brief description (above)

## Deploy link — how to get it
1. `vercel` then `vercel --prod` from the project root
2. Add these in the Vercel dashboard (Project > Settings > Environment Variables):
   `GEMINI_API_KEY`, `GCP_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS_JSON`, `GEMINI_MODEL`
3. Paste the full service-account JSON as the value (multi-line is fine in the UI)

## Demo video outline (3 minutes)
1. (0:00) The problem: city data is public but locked behind SQL. Show the one-line question box.
2. (0:20) Ask "Top 10 most common 311 complaints in 2020" — narrate the 5 agents on the progress view.
3. (0:50) Read the answer, recommendation, and the "Answered in 9s / 683 MB scanned" strip.
4. (1:20) Open the transparency panel — show the generated BigQuery SQL. Trust + verify.
5. (1:45) Ask the cross-dataset one: pedestrian injuries vs. median income by ZIP. One question, a real join.
6. (2:20) Close on the guardrails (read-only, allowlist, 1 GB cap) and "point it at any city."
