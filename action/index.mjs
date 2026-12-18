/**
 * GitHub Action entrypoint for luthiano/workout-heatmap (Node.js 24, zero dependencies).
 * Generates privacy-first light/dark workout consistency heatmap SVGs from:
 *   - a remote HTTPS URL or local workouts.json file (input: source)
 *   - the bundled synthetic dataset (source: "demo")
 *   - a self-hosted personal Strava API app (strava-client-id / secret / refresh-token)
 *
 * License: MIT
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  PALETTES,
  SPORT_META,
  normalizeSportKey,
  normalizeDataset,
  buildCalendarGrid,
  computeStats
} from '../workout-heatmap.js';
import { loadRawJson, normalizeLang, generateSvgFile } from '../adapters/svg-badge/generate-svg.mjs';
import { fetchStravaDataset } from '../adapters/strava-github-action/fetch-strava.mjs';

const ACTION_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEMO_DATA_PATH = path.resolve(ACTION_DIR, '..', 'demo-data.json');
const VALID_METRICS = ['minutes', 'km', 'count'];

function getInput(name, fallback = '') {
  const envKey = `INPUT_${name.replace(/ /g, '_').toUpperCase()}`;
  const raw = process.env[envKey];
  if (raw === undefined || raw === null) return fallback;
  const trimmed = String(raw).trim();
  return trimmed === '' ? fallback : trimmed;
}

function parseBool(value, defaultValue = true) {
  const s = String(value ?? '').trim().toLowerCase();
  if (!s) return defaultValue;
  if (['false', '0', 'no', 'off'].includes(s)) return false;
  if (['true', '1', 'yes', 'on'].includes(s)) return true;
  throw new Error(`Invalid boolean value "${value}". Expected "true" or "false".`);
}

function isDisabledOutput(value) {
  const s = String(value || '').trim().toLowerCase();
  return !s || s === 'none' || s === 'false';
}

function maskSecret(value) {
  if (value) {
    console.log(`::add-mask::${value}`);
  }
}

function setOutput(name, value) {
  const outputFile = process.env.GITHUB_OUTPUT;
  if (!outputFile) return;
  const str = String(value ?? '');
  if (!str.includes('\n') && !str.includes('\r')) {
    fs.appendFileSync(outputFile, `${name}=${str}\n`, 'utf8');
    return;
  }
  const delimiter = `ghadelimiter_${crypto.randomUUID()}`;
  fs.appendFileSync(outputFile, `${name}<<${delimiter}\n${str}\n${delimiter}\n`, 'utf8');
}

function writeStepSummary(lines) {
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryFile) return;
  fs.appendFileSync(summaryFile, lines.join('\n') + '\n', 'utf8');
}

export async function runAction() {
  const source = getInput('source', '');
  const stravaClientId = getInput('strava-client-id', '');
  const stravaClientSecret = getInput('strava-client-secret', '');
  const stravaRefreshToken = getInput('strava-refresh-token', '');
  const stravaLookbackDays = getInput('strava-lookback-days', '730');

  maskSecret(stravaClientSecret);
  maskSecret(stravaRefreshToken);

  const outputJson = getInput('output-json', '');
  const outputLight = getInput('output-light', 'assets/workout-heatmap-light.svg');
  const outputDark = getInput('output-dark', 'assets/workout-heatmap-dark.svg');
  const palette = getInput('palette', 'teal').toLowerCase();
  const rawLang = getInput('lang', 'en');
  const metric = getInput('metric', 'minutes').toLowerCase();
  const rawSport = getInput('sport', 'all').toLowerCase();
  const year = getInput('year', 'rolling');
  const totals = parseBool(getInput('totals', 'true'), true);
  const title = getInput('title', '');
  const writeSummary = parseBool(getInput('summary', 'true'), true);

  if (!PALETTES[palette]) {
    throw new Error(`Unsupported palette "${palette}". Allowed values: ${Object.keys(PALETTES).join(', ')}.`);
  }
  if (!VALID_METRICS.includes(metric)) {
    throw new Error(`Unsupported metric "${metric}". Allowed values: ${VALID_METRICS.join(', ')}.`);
  }
  const lang = normalizeLang(rawLang);
  if (year !== 'rolling' && !/^\d{4}$/.test(year)) {
    throw new Error(`Unsupported year "${year}". Expected "rolling" or a 4-digit year (e.g., 2026).`);
  }

  let sport = 'all';
  if (rawSport && rawSport !== 'all') {
    if (!SPORT_META[rawSport]) {
      const normalized = normalizeSportKey(rawSport);
      if (normalized === 'other' && rawSport !== 'other') {
        throw new Error(`Unsupported sport "${rawSport}". Allowed values: all, ${Object.keys(SPORT_META).join(', ')}.`);
      }
      sport = normalized;
    } else {
      sport = rawSport;
    }
  }

  const hasStravaCreds = Boolean(stravaClientId || stravaClientSecret || stravaRefreshToken);
  if (hasStravaCreds && !(stravaClientId && stravaClientSecret && stravaRefreshToken)) {
    throw new Error('Incomplete Strava configuration. Provide all three: strava-client-id, strava-client-secret, and strava-refresh-token.');
  }

  if (!source && !hasStravaCreds) {
    throw new Error('Missing data source. Provide either "source" (URL/path to workouts.json or "demo") or Strava credentials.');
  }

  const skipLight = isDisabledOutput(outputLight);
  const skipDark = isDisabledOutput(outputDark);
  if (skipLight && skipDark && !outputJson) {
    throw new Error('Nothing to generate. Set at least one of "output-light", "output-dark", or "output-json".');
  }

  let rawData;
  let dataOriginLabel;
  if (hasStravaCreds) {
    console.log(`Fetching anonymized daily workout totals from Strava (lookback=${stravaLookbackDays} days)...`);
    rawData = await fetchStravaDataset({
      clientId: stravaClientId,
      clientSecret: stravaClientSecret,
      refreshToken: stravaRefreshToken,
      lookbackDays: stravaLookbackDays
    });
    dataOriginLabel = 'Strava API (self-hosted)';
  } else if (source.toLowerCase() === 'demo') {
    console.log('Loading bundled synthetic demo dataset...');
    rawData = await loadRawJson(DEMO_DATA_PATH);
    dataOriginLabel = 'demo-data.json';
  } else {
    console.log(`Loading workout dataset from ${/^https?:\/\//i.test(source) ? 'remote URL' : source}...`);
    rawData = await loadRawJson(source);
    dataOriginLabel = /^https?:\/\//i.test(source) ? 'Remote JSON URL' : source;
  }

  let writtenJsonPath = '';
  if (outputJson) {
    const resolvedJson = path.resolve(outputJson);
    fs.mkdirSync(path.dirname(resolvedJson), { recursive: true });
    fs.writeFileSync(resolvedJson, JSON.stringify(rawData, null, 2) + '\n', 'utf8');
    writtenJsonPath = outputJson;
    console.log(`Saved anonymized workouts JSON to ${outputJson}`);
  }

  const renderBase = { raw: rawData, palette, lang, totals, year, metric, sport, title };
  let stats = null;
  let generatedLight = '';
  let generatedDark = '';

  if (!skipLight) {
    const res = await generateSvgFile({ ...renderBase, outputPath: outputLight, theme: 'light' });
    stats = res.stats;
    generatedLight = outputLight;
    console.log(`Generated light SVG: ${outputLight} (${res.stats.activeDays} active days)`);
  }

  if (!skipDark) {
    const res = await generateSvgFile({ ...renderBase, outputPath: outputDark, theme: 'dark' });
    stats = stats || res.stats;
    generatedDark = outputDark;
    console.log(`Generated dark SVG: ${outputDark} (${res.stats.activeDays} active days)`);
  }

  if (!stats) {
    const dataset = normalizeDataset(rawData);
    const grid = buildCalendarGrid(dataset, { year, sport, metric });
    stats = computeStats(dataset, {
      periodStartIso: grid.periodStartIso,
      periodEndIso: grid.periodEndIso,
      sport
    });
  }

  setOutput('light-svg', generatedLight);
  setOutput('dark-svg', generatedDark);
  setOutput('json-path', writtenJsonPath);
  setOutput('active-days', stats ? stats.activeDays : 0);
  setOutput('total-workouts', stats ? stats.totalWorkouts : 0);
  setOutput('total-hours', stats ? stats.totalHours : 0);
  setOutput('total-km', stats ? stats.totalKm : 0);
  setOutput('longest-streak', stats ? stats.longestStreak : 0);

  if (writeSummary) {
    const summaryLines = [
      '### Workout Consistency Heatmap',
      '',
      `- **Source:** ${dataOriginLabel}`,
      `- **Options:** palette=\`${palette}\`, lang=\`${lang}\`, metric=\`${metric}\`, sport=\`${sport}\`, year=\`${year}\``,
      ''
    ];
    if (stats) {
      summaryLines.push(
        '| Active Days | Workouts | Hours | Distance | Longest Streak |',
        '| :---: | :---: | :---: | :---: | :---: |',
        `| ${stats.activeDays} | ${stats.totalWorkouts} | ${stats.totalHours} h | ${stats.totalKm} km | ${stats.longestStreak} d |`,
        ''
      );
    }
    const files = [generatedLight, generatedDark, writtenJsonPath].filter(Boolean);
    if (files.length) {
      summaryLines.push('**Generated files:** ' + files.map((f) => `\`${f}\``).join(', '));
    }
    writeStepSummary(summaryLines);
  }

  return { generatedLight, generatedDark, writtenJsonPath, stats };
}

const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectExecution) {
  runAction().catch((err) => {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`::error::${message}`);
    process.exitCode = 1;
  });
}
