/**
 * Curated schema catalog. This is the grounding that makes text-to-SQL
 * reliable: every table the agents may touch is described here with column
 * meanings and example question -> SQL pairs. The Validator also derives its
 * table allowlist from this file, so nothing outside it can ever be queried.
 *
 * Primary city: New York City (rich open data). The India air-quality table is
 * optional and only appears when you have loaded it (ENABLE_INDIA_DATA=true +
 * GCP_PROJECT_ID). See scripts/load-india-data.sh.
 */

export type CatalogColumn = { name: string; type: string; desc: string };

export type CatalogTable = {
  /** Short key the Planner uses to refer to the table. */
  key: string;
  /** Fully-qualified `project.dataset.table` used in SQL and the allowlist. */
  fqName: string;
  title: string;
  desc: string;
  columns: CatalogColumn[];
  notes?: string[];
};

const BASE_TABLES: CatalogTable[] = [
  {
    key: 'nyc_311',
    fqName: 'bigquery-public-data.new_york_311.311_service_requests',
    title: 'NYC 311 Service Requests',
    desc: 'Every non-emergency service request New Yorkers file (noise, heat/hot water, illegal parking, rodents, potholes, blocked driveways, etc.). Data covers 2010 through Nov 2021; use 2020 as the most recent full year.',
    columns: [
      { name: 'unique_key', type: 'INT64', desc: 'Unique service request id.' },
      { name: 'created_date', type: 'TIMESTAMP', desc: 'When the request was filed.' },
      { name: 'closed_date', type: 'TIMESTAMP', desc: 'When it was resolved (NULL if still open).' },
      { name: 'complaint_type', type: 'STRING', desc: 'Complaint category, e.g. "Noise - Residential", "HEAT/HOT WATER", "Illegal Parking", "Rodent", "Street Condition".' },
      { name: 'descriptor', type: 'STRING', desc: 'More specific detail within a complaint_type.' },
      { name: 'agency', type: 'STRING', desc: 'Responding agency code, e.g. "NYPD", "HPD", "DOT".' },
      { name: 'status', type: 'STRING', desc: 'Open / Closed / Pending etc.' },
      { name: 'borough', type: 'STRING', desc: 'MANHATTAN, BROOKLYN, QUEENS, BRONX, STATEN ISLAND, or "Unspecified".' },
      { name: 'community_board', type: 'STRING', desc: 'Community board, e.g. "01 MANHATTAN".' },
      { name: 'incident_zip', type: 'STRING', desc: 'ZIP code of the incident (join to census.geo_id).' },
      { name: 'latitude', type: 'FLOAT64', desc: 'Latitude.' },
      { name: 'longitude', type: 'FLOAT64', desc: 'Longitude.' },
    ],
    notes: [
      'Filter dates with EXTRACT(YEAR FROM created_date) = 2020, or created_date >= TIMESTAMP("2020-01-01").',
      'Use LIKE for fuzzy complaint matches, e.g. complaint_type LIKE "%Noise%".',
      'Exclude borough = "Unspecified" when grouping by borough.',
      'Resolution time = TIMESTAMP_DIFF(closed_date, created_date, HOUR)/24.0 days.',
    ],
  },
  {
    key: 'nyc_collisions',
    fqName: 'bigquery-public-data.new_york_mv_collisions.nypd_mv_collisions',
    title: 'NYC Motor Vehicle Collisions',
    desc: 'Police-reported motor-vehicle crashes in NYC, with injuries/fatalities and contributing factors. Good for street-safety / Vision Zero questions.',
    columns: [
      { name: 'unique_key', type: 'INT64', desc: 'Unique crash id.' },
      { name: 'timestamp', type: 'DATETIME', desc: 'When the crash occurred.' },
      { name: 'borough', type: 'STRING', desc: 'Borough (may be empty/NULL for some rows).' },
      { name: 'zip_code', type: 'INT64', desc: 'ZIP code (INTEGER; CAST to STRING to join census.geo_id).' },
      { name: 'number_of_persons_injured', type: 'INT64', desc: 'Total people injured.' },
      { name: 'number_of_persons_killed', type: 'INT64', desc: 'Total people killed.' },
      { name: 'number_of_pedestrians_injured', type: 'INT64', desc: 'Pedestrians injured.' },
      { name: 'number_of_pedestrians_killed', type: 'INT64', desc: 'Pedestrians killed.' },
      { name: 'number_of_cyclist_injured', type: 'INT64', desc: 'Cyclists injured.' },
      { name: 'contributing_factor_vehicle_1', type: 'STRING', desc: 'Primary contributing factor, e.g. "Driver Inattention/Distraction".' },
      { name: 'on_street_name', type: 'STRING', desc: 'Street where the crash occurred.' },
    ],
    notes: [
      'Filter year with EXTRACT(YEAR FROM timestamp) = 2022.',
      'For "most dangerous" use SUM of injured/killed columns, not COUNT.',
      'Exclude zip_code IS NULL when grouping by zip.',
    ],
  },
  {
    key: 'census_income',
    fqName: 'bigquery-public-data.census_bureau_acs.zip_codes_2018_5yr',
    title: 'US Census ACS by ZIP (2018 5-year)',
    desc: 'Socioeconomic data keyed by ZIP code. Overlay income/population on NYC data via geo_id = incident_zip (311) or CAST(zip_code AS STRING) (collisions).',
    columns: [
      { name: 'geo_id', type: 'STRING', desc: 'ZIP code.' },
      { name: 'median_income', type: 'FLOAT64', desc: 'Median household income for the ZIP.' },
      { name: 'income_per_capita', type: 'FLOAT64', desc: 'Per-capita income.' },
      { name: 'total_pop', type: 'FLOAT64', desc: 'Total population of the ZIP.' },
    ],
    notes: ['Join example: JOIN census AS c ON c.geo_id = t.incident_zip.'],
  },
  {
    key: 'india_air',
    fqName: 'bigquery-public-data.openaq.global_air_quality',
    title: 'India / Global Air Quality (OpenAQ)',
    desc: 'Ground-station air-quality readings worldwide (PM2.5, PM10, NO2, O3, SO2, CO). Filter country = "IN" for India: 770k+ readings across 265+ Indian cities, 2014 to mid-2022.',
    columns: [
      { name: 'country', type: 'STRING', desc: 'ISO country code. Use country = "IN" for India.' },
      { name: 'city', type: 'STRING', desc: 'City or station name, e.g. "Delhi", "Mumbai", "Bengaluru".' },
      { name: 'location', type: 'STRING', desc: 'Monitoring station name.' },
      { name: 'pollutant', type: 'STRING', desc: 'One of "pm25", "pm10", "no2", "o3", "so2", "co", "bc".' },
      { name: 'value', type: 'FLOAT64', desc: 'Measured concentration, in `unit`.' },
      { name: 'unit', type: 'STRING', desc: 'Unit of the value, usually "µg/m³".' },
      { name: 'timestamp', type: 'TIMESTAMP', desc: 'When the reading was taken.' },
      { name: 'latitude', type: 'FLOAT64', desc: 'Latitude.' },
      { name: 'longitude', type: 'FLOAT64', desc: 'Longitude.' },
    ],
    notes: [
      'ALWAYS filter country = "IN" for India questions.',
      'Pick one pollutant, e.g. pollutant = "pm25".',
      'Some station readings are erroneous: filter value BETWEEN 0 AND 1000, and require HAVING COUNT(*) >= 200 for stable city rankings.',
      'city sometimes holds a station name; data covers 2014 to mid-2022.',
    ],
  },
];

export const TABLES: CatalogTable[] = [...BASE_TABLES];

/** Table names that queries are allowed to reference. Enforced by the guard. */
export const ALLOWED_TABLES: ReadonlySet<string> = new Set(TABLES.map((t) => t.fqName));

export type ExamplePair = { q: string; sql: string };

const BASE_EXAMPLES: ExamplePair[] = [
  {
    q: 'What were the 10 most common 311 complaint types in 2020?',
    sql: `SELECT complaint_type, COUNT(*) AS requests
FROM \`bigquery-public-data.new_york_311.311_service_requests\`
WHERE EXTRACT(YEAR FROM created_date) = 2020
GROUP BY complaint_type
ORDER BY requests DESC
LIMIT 10`,
  },
  {
    q: 'Which borough had the most noise complaints in 2020?',
    sql: `SELECT borough, COUNT(*) AS noise_complaints
FROM \`bigquery-public-data.new_york_311.311_service_requests\`
WHERE complaint_type LIKE '%Noise%'
  AND EXTRACT(YEAR FROM created_date) = 2020
  AND borough != 'Unspecified'
GROUP BY borough
ORDER BY noise_complaints DESC`,
  },
  {
    q: 'Average days to close a rodent complaint by borough in 2020?',
    sql: `SELECT borough,
       AVG(TIMESTAMP_DIFF(closed_date, created_date, HOUR) / 24.0) AS avg_days_to_close,
       COUNT(*) AS complaints
FROM \`bigquery-public-data.new_york_311.311_service_requests\`
WHERE complaint_type LIKE '%Rodent%'
  AND closed_date IS NOT NULL
  AND EXTRACT(YEAR FROM created_date) = 2020
  AND borough != 'Unspecified'
GROUP BY borough
ORDER BY avg_days_to_close DESC`,
  },
  {
    q: 'Which ZIP codes had the most pedestrian injuries from crashes, and what is their median income?',
    sql: `SELECT c.zip_code,
       SUM(c.number_of_pedestrians_injured) AS pedestrians_injured,
       AVG(a.median_income) AS median_income
FROM \`bigquery-public-data.new_york_mv_collisions.nypd_mv_collisions\` AS c
JOIN \`bigquery-public-data.census_bureau_acs.zip_codes_2018_5yr\` AS a
  ON a.geo_id = CAST(c.zip_code AS STRING)
WHERE c.zip_code IS NOT NULL
  AND EXTRACT(YEAR FROM c.timestamp) = 2022
GROUP BY c.zip_code
ORDER BY pedestrians_injured DESC
LIMIT 20`,
  },
];

const INDIA_EXAMPLES: ExamplePair[] = [
  {
    q: 'Which Indian cities have the worst PM2.5 air quality?',
    sql: `SELECT city, ROUND(AVG(value), 1) AS avg_pm25, COUNT(*) AS readings
FROM \`bigquery-public-data.openaq.global_air_quality\`
WHERE country = 'IN' AND pollutant = 'pm25' AND value BETWEEN 0 AND 1000
GROUP BY city
HAVING readings >= 200
ORDER BY avg_pm25 DESC
LIMIT 15`,
  },
  {
    q: "How did Delhi's PM2.5 change year over year?",
    sql: `SELECT EXTRACT(YEAR FROM timestamp) AS year, ROUND(AVG(value), 1) AS avg_pm25
FROM \`bigquery-public-data.openaq.global_air_quality\`
WHERE country = 'IN' AND pollutant = 'pm25'
  AND LOWER(city) = 'delhi' AND value BETWEEN 0 AND 1000
GROUP BY year
ORDER BY year`,
  },
];

export const EXAMPLES: ExamplePair[] = [...BASE_EXAMPLES, ...INDIA_EXAMPLES];

function renderTable(t: CatalogTable): string {
  const cols = t.columns
    .map((c) => `    - ${c.name} (${c.type}): ${c.desc}`)
    .join('\n');
  const notes = t.notes?.length
    ? `\n  notes:\n${t.notes.map((n) => `    - ${n}`).join('\n')}`
    : '';
  return `- key: ${t.key}\n  table: \`${t.fqName}\`\n  title: ${t.title}\n  desc: ${t.desc}\n  columns:\n${cols}${notes}`;
}

/** Render the catalog (optionally filtered to a subset of table keys). */
export function catalogPrompt(keys?: string[]): string {
  const chosen =
    keys && keys.length > 0 ? TABLES.filter((t) => keys.includes(t.key)) : TABLES;
  const tables = chosen.length > 0 ? chosen : TABLES;
  return tables.map(renderTable).join('\n\n');
}

export function examplesPrompt(): string {
  return EXAMPLES.map((e) => `Q: ${e.q}\nSQL:\n${e.sql}`).join('\n\n');
}
