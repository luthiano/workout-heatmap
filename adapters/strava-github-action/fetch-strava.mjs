/**
 * Self-hosted Strava API -> workouts.json (v1) generator for GitHub Actions.
 * Zero dependencies (Node.js 20+ native fetch). MIT License.
 *
 * Publishes ONLY anonymized daily aggregates (YYYY-MM-DD, minutes, km, modality).
 * Never stores GPS polylines, locations, exact clock times, titles, or heart rate.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function mapStravaSport(type) {
  const s = String(type || '').toLowerCase();
  if (/run|trail/.test(s)) return 'run';
  if (/weight|strength|workout|crossfit/.test(s)) return 'strength';
  if (/ride|bike|cycl|gravel|ebike/.test(s)) return 'ride';
  if (/swim/.test(s)) return 'swim';
  if (/hike/.test(s)) return 'hike';
  if (/walk/.test(s)) return 'walk';
  if (/yoga|pilates/.test(s)) return 'yoga';
  if (/hiit|elliptical|stair/.test(s)) return 'hiit';
  if (/row|kayak|canoe/.test(s)) return 'row';
  return 'other';
}

async function getAccessToken({ clientId, clientSecret, refreshToken }) {
  const resp = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });
  if (!resp.ok) throw new Error(`Strava OAuth error: HTTP ${resp.status}`);
  const data = await resp.json();
  if (!data?.access_token) throw new Error('Strava OAuth response missing access_token');
  return data.access_token;
}

async function fetchActivities(accessToken, afterEpoch) {
  const all = [];
  for (let page = 1; page <= 20; page++) {
    const url = `https://www.strava.com/api/v3/athlete/activities?after=${afterEpoch}&per_page=200&page=${page}`;
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!resp.ok) throw new Error(`Strava activities error: HTTP ${resp.status}`);
    const batch = await resp.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    all.push(...batch);
    if (batch.length < 200) break;
  }
  return all;
}

export function aggregateStravaActivities(activities, updatedAt = new Date().toISOString().slice(0, 10)) {
  const days = {};
  for (const act of activities) {
    const localDate = String(act.start_date_local || act.start_date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(localDate)) continue;

    const sport = mapStravaSport(act.sport_type || act.type);
    const sec = Number(act.moving_time) || Number(act.elapsed_time) || 0;
    const minutes = sec > 0 ? Math.max(1, Math.round(sec / 60)) : 0;
    const km = Math.round(((Number(act.distance) || 0) / 1000) * 100) / 100;

    if (!days[localDate]) {
      days[localDate] = { count: 0, minutes: 0, km: 0, types: [], byType: {} };
    }
    const b = days[localDate];
    b.count += 1;
    b.minutes += minutes;
    b.km = Math.round((b.km + km) * 100) / 100;
    if (!b.types.includes(sport)) b.types.push(sport);
    if (!b.byType[sport]) b.byType[sport] = { count: 0, minutes: 0, km: 0 };
    b.byType[sport].count += 1;
    b.byType[sport].minutes += minutes;
    b.byType[sport].km = Math.round((b.byType[sport].km + km) * 100) / 100;
  }

  const sortedDays = Object.fromEntries(
    Object.entries(days).sort(([a], [b]) => a.localeCompare(b))
  );

  return {
    version: 1,
    source: 'strava-action',
    updatedAt,
    days: sortedDays
  };
}

export async function fetchStravaDataset({ clientId, clientSecret, refreshToken, lookbackDays = 730 }) {
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Missing required Strava credentials: clientId, clientSecret, refreshToken');
  }
  const lookback = Math.max(30, Number(lookbackDays) || 730);
  const afterEpoch = Math.floor((Date.now() - lookback * 86400 * 1000) / 1000);
  const token = await getAccessToken({ clientId, clientSecret, refreshToken });
  const activities = await fetchActivities(token, afterEpoch);
  return aggregateStravaActivities(activities);
}

export async function writeStravaDataset(options) {
  const payload = await fetchStravaDataset(options);
  const outputPath = options.outputPath || 'workouts.json';
  const resolvedOut = path.resolve(outputPath);
  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
  fs.writeFileSync(resolvedOut, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return { payload, outputPath: resolvedOut };
}

async function runCli() {
  const {
    STRAVA_CLIENT_ID,
    STRAVA_CLIENT_SECRET,
    STRAVA_REFRESH_TOKEN,
    OUTPUT_PATH = 'workouts.json',
    LOOKBACK_DAYS = '730'
  } = process.env;

  if (!STRAVA_CLIENT_ID || !STRAVA_CLIENT_SECRET || !STRAVA_REFRESH_TOKEN) {
    console.error('Missing required env vars: STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_REFRESH_TOKEN');
    process.exit(1);
  }

  const { payload } = await writeStravaDataset({
    clientId: STRAVA_CLIENT_ID,
    clientSecret: STRAVA_CLIENT_SECRET,
    refreshToken: STRAVA_REFRESH_TOKEN,
    lookbackDays: LOOKBACK_DAYS,
    outputPath: OUTPUT_PATH
  });

  console.log(`Wrote ${Object.keys(payload.days).length} active days to ${OUTPUT_PATH}`);
}

const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectExecution) {
  runCli().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
