import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderWorkoutHeatmapSvg } from '../adapters/svg-badge/generate-svg.mjs';
import { aggregateStravaActivities } from '../adapters/strava-github-action/fetch-strava.mjs';
import { runAction } from '../action/index.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEMO_RAW = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'demo-data.json'), 'utf8'));

function withTempEnv(envPatch, fn) {
  const previous = {};
  for (const [k, v] of Object.entries(envPatch)) {
    previous[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [k, v] of Object.entries(previous)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    });
}

test('renderWorkoutHeatmapSvg renders valid light/dark SVGs with options and XML escaping', () => {
  const light = renderWorkoutHeatmapSvg(DEMO_RAW, {
    theme: 'light',
    palette: 'teal',
    lang: 'en',
    year: '2026',
    totals: true,
    title: 'Run & Strength <2026>'
  });

  assert.match(light.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(light.svg.trimEnd(), /<\/svg>$/);
  assert.ok(light.svg.includes('Run &amp; Strength &lt;2026&gt;'));
  assert.ok(light.svg.includes('ACTIVE DAYS'));
  assert.ok(light.stats.activeDays > 0);

  const darkPt = renderWorkoutHeatmapSvg(DEMO_RAW, {
    theme: 'dark',
    palette: 'green',
    lang: 'pt-BR',
    year: '2026',
    sport: 'run',
    metric: 'km',
    totals: false
  });

  assert.ok(darkPt.svg.includes('#0d1117'));
  assert.ok(!darkPt.svg.includes('DIAS ATIVOS'));
  assert.ok(darkPt.svg.includes('Corrida'));
  assert.ok(darkPt.stats.totalKm > 0);
});

test('aggregateStravaActivities strips private fields and aggregates by local date and sport', () => {
  const payload = aggregateStravaActivities([
    {
      name: 'Morning Run near Home Street 123',
      start_date_local: '2026-12-10T06:15:00Z',
      sport_type: 'Run',
      moving_time: 2700,
      distance: 8400,
      average_heartrate: 152,
      map: { summary_polyline: 'secret_gps_polyline' }
    },
    {
      name: 'Gym Session',
      start_date_local: '2026-12-10T18:30:00Z',
      sport_type: 'WeightTraining',
      moving_time: 3000,
      distance: 0
    }
  ], '2026-12-18');

  const serialized = JSON.stringify(payload);
  assert.ok(!serialized.includes('Home Street'));
  assert.ok(!serialized.includes('secret_gps_polyline'));
  assert.ok(!serialized.includes('152'));
  assert.equal(payload.version, 1);
  assert.equal(payload.days['2026-12-10'].count, 2);
  assert.equal(payload.days['2026-12-10'].minutes, 95);
  assert.equal(payload.days['2026-12-10'].km, 8.4);
  assert.deepEqual(payload.days['2026-12-10'].types, ['run', 'strength']);
});

test('runAction generates light/dark SVGs, GITHUB_OUTPUT, and GITHUB_STEP_SUMMARY from demo source', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wh-action-'));
  const outLight = path.join(tmpDir, 'assets', 'light.svg');
  const outDark = path.join(tmpDir, 'assets', 'dark.svg');
  const ghOutput = path.join(tmpDir, 'github_output.txt');
  const ghSummary = path.join(tmpDir, 'github_summary.md');

  try {
    await withTempEnv({
      INPUT_SOURCE: 'demo',
      'INPUT_OUTPUT-LIGHT': outLight,
      'INPUT_OUTPUT-DARK': outDark,
      'INPUT_OUTPUT-JSON': '',
      INPUT_PALETTE: 'teal',
      INPUT_LANG: 'en',
      INPUT_YEAR: '2026',
      INPUT_TOTALS: 'true',
      INPUT_SUMMARY: 'true',
      GITHUB_OUTPUT: ghOutput,
      GITHUB_STEP_SUMMARY: ghSummary
    }, async () => {
      const res = await runAction();
      assert.equal(res.generatedLight, outLight);
      assert.equal(res.generatedDark, outDark);
      assert.ok(res.stats.activeDays > 0);
    });

    assert.ok(fs.existsSync(outLight));
    assert.ok(fs.existsSync(outDark));
    assert.match(fs.readFileSync(outLight, 'utf8'), /^<svg /);
    assert.match(fs.readFileSync(outDark, 'utf8'), /#0d1117/);

    const outputText = fs.readFileSync(ghOutput, 'utf8');
    assert.match(outputText, /light-svg=.*light\.svg/);
    assert.match(outputText, /dark-svg=.*dark\.svg/);
    assert.match(outputText, /active-days=[1-9]\d*/);

    const summaryText = fs.readFileSync(ghSummary, 'utf8');
    assert.ok(summaryText.includes('Workout Heatmap'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('runAction supports JSON-only mode with SVGs disabled and still computes stats outputs', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wh-json-only-'));
  const outJson = path.join(tmpDir, 'data', 'workouts.json');
  const ghOutput = path.join(tmpDir, 'github_output.txt');

  try {
    await withTempEnv({
      INPUT_SOURCE: 'demo',
      'INPUT_OUTPUT-LIGHT': 'none',
      'INPUT_OUTPUT-DARK': 'none',
      'INPUT_OUTPUT-JSON': outJson,
      INPUT_YEAR: '2026',
      INPUT_SUMMARY: 'false',
      GITHUB_OUTPUT: ghOutput,
      GITHUB_STEP_SUMMARY: undefined
    }, async () => {
      const res = await runAction();
      assert.equal(res.generatedLight, '');
      assert.equal(res.generatedDark, '');
      assert.equal(res.writtenJsonPath, outJson);
      assert.ok(res.stats.activeDays > 0);
    });

    const parsed = JSON.parse(fs.readFileSync(outJson, 'utf8'));
    assert.equal(parsed.version, 1);
    const outputText = fs.readFileSync(ghOutput, 'utf8');
    assert.match(outputText, /active-days=[1-9]\d*/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('runAction rejects missing source and invalid options clearly', async () => {
  await withTempEnv({
    INPUT_SOURCE: '',
    'INPUT_STRAVA-CLIENT-ID': '',
    'INPUT_STRAVA-CLIENT-SECRET': '',
    'INPUT_STRAVA-REFRESH-TOKEN': ''
  }, async () => {
    await assert.rejects(() => runAction(), /Missing data source/);
  });

  await withTempEnv({
    INPUT_SOURCE: 'demo',
    INPUT_PALETTE: 'neon'
  }, async () => {
    await assert.rejects(() => runAction(), /Unsupported palette/);
  });

  await withTempEnv({
    INPUT_SOURCE: 'demo',
    INPUT_YEAR: '202'
  }, async () => {
    await assert.rejects(() => runAction(), /Unsupported year/);
  });
});

test('action.yml meets GitHub Marketplace metadata requirements', () => {
  const yml = fs.readFileSync(path.join(ROOT_DIR, 'action.yml'), 'utf8');
  const nameMatch = yml.match(/^name:\s*['"]?(.+?)['"]?$/m);
  const descMatch = yml.match(/^description:\s*['"]?(.+?)['"]?$/m);
  const usingMatch = yml.match(/^\s+using:\s*['"]?(.+?)['"]?$/m);
  const mainMatch = yml.match(/^\s+main:\s*['"]?(.+?)['"]?$/m);
  const iconMatch = yml.match(/^\s+icon:\s*['"]?(.+?)['"]?$/m);
  const colorMatch = yml.match(/^\s+color:\s*['"]?(.+?)['"]?$/m);

  assert.equal(nameMatch?.[1], 'Workout Heatmap', 'name must match Workout Heatmap');
  assert.ok(descMatch && descMatch[1].length <= 125, 'description must be <= 125 chars');
  assert.equal(usingMatch?.[1], 'node24');
  assert.ok(mainMatch && fs.existsSync(path.join(ROOT_DIR, mainMatch[1])), 'runs.main entrypoint must exist');
  assert.ok(iconMatch && iconMatch[1].length > 0, 'branding.icon is required');
  assert.ok(
    ['white', 'black', 'yellow', 'blue', 'green', 'orange', 'red', 'purple', 'gray-dark'].includes(colorMatch?.[1]),
    'branding.color must be a valid Marketplace color'
  );
});
