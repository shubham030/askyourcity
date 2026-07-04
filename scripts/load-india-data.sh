#!/usr/bin/env bash
#
# Loads an India city air-quality CSV into your BigQuery project so AskYourCity
# can answer questions about Indian cities (the APAC angle).
#
# Usage:
#   GCP_PROJECT_ID=my-proj ./scripts/load-india-data.sh [CSV_URL_OR_PATH]
#
# Requires: gcloud + bq CLI, authenticated (`gcloud auth login`) with your
# project selected (`gcloud config set project <id>`).
#
set -euo pipefail

PROJECT="${GCP_PROJECT_ID:-$(gcloud config get-value project 2>/dev/null || true)}"
DATASET="${INDIA_BQ_DATASET:-askyourcity}"
LOCATION="${BQ_LOCATION:-US}"   # keep US so it lives alongside the public datasets
TABLE="city_air_quality"
SRC="${1:-}"

if [[ -z "$PROJECT" ]]; then
  echo "ERROR: set GCP_PROJECT_ID or run 'gcloud config set project <id>'." >&2
  exit 1
fi

if [[ -z "$SRC" ]]; then
  cat >&2 <<'EOF'
No CSV provided. Pass a URL or local path to an India city air-quality CSV.

Recommended free dataset (historical, city-level AQI 2015-2020):
  "Air Quality Data in India" -> city_day.csv
  Columns: City, Date, PM2.5, PM10, NO, NO2, NOx, NH3, CO, SO2, O3,
           Benzene, Toluene, Xylene, AQI, AQI_Bucket
  (headers with dots like PM2.5 are auto-sanitized to PM2_5 by BigQuery)

Then run:
  ./scripts/load-india-data.sh ./city_day.csv
or point at a public CSV URL:
  ./scripts/load-india-data.sh https://.../city_day.csv
EOF
  exit 1
fi

echo "Project:  $PROJECT"
echo "Dataset:  $DATASET ($LOCATION)"
echo "Table:    $TABLE"
echo "Source:   $SRC"
echo ""

# 1. Create the dataset (idempotent).
bq --location="$LOCATION" mk --dataset --force "$PROJECT:$DATASET" >/dev/null 2>&1 || true

# 2. If a URL, download to a temp file first.
LOCAL="$SRC"
CLEANUP=""
if [[ "$SRC" =~ ^https?:// ]]; then
  LOCAL="$(mktemp -t city_air_quality.XXXXXX.csv)"
  CLEANUP="$LOCAL"
  echo "Downloading CSV..."
  curl -fsSL "$SRC" -o "$LOCAL"
fi

# 3. Load with schema autodetect and replace any prior copy.
echo "Loading into BigQuery..."
bq --location="$LOCATION" load \
  --source_format=CSV \
  --autodetect \
  --skip_leading_rows=1 \
  --replace \
  "$PROJECT:$DATASET.$TABLE" \
  "$LOCAL"

[[ -n "$CLEANUP" ]] && rm -f "$CLEANUP"

echo ""
echo "Loaded. Top-10 most polluted cities by average AQI:"
bq --location="$LOCATION" query --use_legacy_sql=false \
  "SELECT City, COUNT(*) AS rows, ROUND(AVG(AQI),1) AS avg_aqi
   FROM \`$PROJECT.$DATASET.$TABLE\`
   WHERE AQI IS NOT NULL
   GROUP BY City ORDER BY avg_aqi DESC LIMIT 10"

echo ""
echo "Next: set ENABLE_INDIA_DATA=true (and GCP_PROJECT_ID) in .env.local, then restart the app."
