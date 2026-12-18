/**
 * Standalone static SVG generator from workouts.json (v1) for GitHub profile READMEs.
 * Supports local JSON files OR remote HTTPS URLs (e.g., GitHub Gist raw URL).
 *
 * Usage:
 *   node adapters/svg-badge/generate-svg.mjs [input.json|https://...] [output.svg]
 *     [--theme=light|dark] [--palette=teal|green|orange|blue]
 *     [--lang=pt-BR|en] [--totals=true|false] [--year=rolling|2026]
 *     [--metric=minutes|km|count] [--sport=all|run|strength|...] [--title=...]
 *
 * Zero dependencies (Node.js 20+). MIT License.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PALETTES,
  SPORT_META,
  normalizeSportKey,
  normalizeDataset,
  buildCalendarGrid,
  computeStats,
  getAvailableSports
} from '../../workout-heatmap.js';

export function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function loadRawJson(source) {
  if (/^https?:\/\//i.test(source)) {
    const resp = await fetch(source, {
      headers: { Accept: 'application/json', 'User-Agent': 'workout-heatmap-svg-generator/1.0' }
    });
    if (!resp.ok) throw new Error(`Failed to fetch ${source}: HTTP ${resp.status}`);
    return await resp.json();
  }
  return JSON.parse(fs.readFileSync(source, 'utf8'));
}

export function normalizeLang(rawLang) {
  const s = String(rawLang || '').trim().toLowerCase();
  if (s === 'pt' || s === 'pt-br' || s === 'pt_br') return 'pt-BR';
  return 'en';
}

export function renderWorkoutHeatmapSvg(raw, options = {}) {
  const theme = options.theme === 'dark' ? 'dark' : 'light';
  const paletteKey = PALETTES[options.palette] ? options.palette : 'teal';
  const lang = normalizeLang(options.lang || 'pt-BR');
  const showTotals = options.totals !== false && options.totals !== 'false';
  const year = options.year || 'rolling';
  const metric = ['minutes', 'km', 'count'].includes(options.metric) ? options.metric : 'minutes';
  const rawSport = String(options.sport || 'all').trim().toLowerCase();
  const sport = !rawSport || rawSport === 'all' ? 'all' : normalizeSportKey(rawSport);
  const customTitle = options.title || '';
  const referenceDate = options.referenceDate instanceof Date ? options.referenceDate : new Date();

  const dataset = normalizeDataset(raw);
  const grid = buildCalendarGrid(dataset, { year, sport, metric, referenceDate });
  const stats = computeStats(dataset, {
    periodStartIso: grid.periodStartIso,
    periodEndIso: grid.periodEndIso,
    sport
  });
  const topSports = sport === 'all'
    ? getAvailableSports(dataset, grid.periodStartIso, grid.periodEndIso).slice(0, 4)
    : [sport];

  const colors = PALETTES[paletteKey][theme];
  const bg = theme === 'dark' ? '#0d1117' : '#ffffff';
  const cardBg = theme === 'dark' ? '#161b22' : '#f7f9fc';
  const border = theme === 'dark' ? '#30363d' : '#dde6f0';
  const ink = theme === 'dark' ? '#e6edf3' : '#0f2236';
  const muted = theme === 'dark' ? '#8b949e' : '#5b7083';
  const accent = theme === 'dark' ? '#2ac7d8' : '#008796';

  const months = lang === 'en'
    ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    : ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const weekdays = lang === 'en' ? ['', 'Mon', '', 'Wed', '', 'Fri', ''] : ['', 'Seg', '', 'Qua', '', 'Sex', ''];

  const cell = 11;
  const gap = 3;
  const step = cell + gap;
  const padX = 20;
  const leftLabels = 32;
  const gridWidth = leftLabels + grid.weeks.length * step;
  const width = padX * 2 + gridWidth;
  const topHeader = showTotals ? 96 : 46;
  const height = topHeader + 22 + 7 * step + 30;

  const titleText = customTitle || (lang === 'en' ? 'Workout Consistency' : 'Consistência de Treinos');
  const periodLabel = year === 'rolling'
    ? (lang === 'en' ? 'Last 12 months' : 'Últimos 12 meses')
    : String(year);
  const sessionsWord = stats.totalWorkouts === 1
    ? (lang === 'en' ? 'workout' : 'treino')
    : (lang === 'en' ? 'workouts' : 'treinos');
  const subtitleText = `${stats.totalWorkouts} ${sessionsWord} · ${periodLabel}`;

  const fmtNum = (n, d) => lang === 'en' ? n.toFixed(d) : n.toFixed(d).replace('.', ',');
  const statCards = [
    { label: lang === 'en' ? 'ACTIVE DAYS' : 'DIAS ATIVOS', value: String(stats.activeDays) },
    { label: lang === 'en' ? 'HOURS' : 'HORAS', value: `${fmtNum(stats.totalHours, 1)} h` },
    { label: lang === 'en' ? 'DISTANCE' : 'DISTÂNCIA', value: `${fmtNum(stats.totalKm, 1)} km` },
    {
      label: lang === 'en' ? 'LONGEST STREAK' : 'MAIOR SEQUÊNCIA',
      value: `${stats.longestStreak} ${stats.longestStreak === 1 ? (lang === 'en' ? 'day' : 'dia') : (lang === 'en' ? 'days' : 'dias')}`
    }
  ];

  const lines = [];
  lines.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escXml(titleText)}">`);
  lines.push(`  <defs><style>.t{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}</style></defs>`);
  lines.push(`  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="14" fill="${bg}" stroke="${border}"/>`);
  lines.push(`  <circle cx="${padX + 5}" cy="24" r="4" fill="${accent}"/>`);
  lines.push(`  <text class="t" x="${padX + 16}" y="28" font-size="14.5" font-weight="700" fill="${ink}">${escXml(titleText)}</text>`);
  lines.push(`  <text class="t" x="${width - padX}" y="28" text-anchor="end" font-size="11.5" font-weight="600" fill="${muted}">${escXml(subtitleText)}</text>`);

  if (showTotals) {
    const gapCard = 10;
    const cardW = (width - padX * 2 - gapCard * 3) / 4;
    statCards.forEach((st, idx) => {
      const cx = padX + idx * (cardW + gapCard);
      const cy = 42;
      lines.push(`  <rect x="${cx.toFixed(1)}" y="${cy}" width="${cardW.toFixed(1)}" height="42" rx="9" fill="${cardBg}" stroke="${border}"/>`);
      lines.push(`  <text class="t" x="${(cx + 11).toFixed(1)}" y="${cy + 16}" font-size="9.5" font-weight="700" letter-spacing="0.4" fill="${muted}">${escXml(st.label)}</text>`);
      lines.push(`  <text class="t" x="${(cx + 11).toFixed(1)}" y="${cy + 34}" font-size="14.5" font-weight="800" fill="${ink}">${escXml(st.value)}</text>`);
    });
  }

  let prevX = -100;
  for (const { weekIdx, month } of grid.monthLabels) {
    const x = padX + leftLabels + weekIdx * step;
    if (x - prevX < 30) continue;
    prevX = x;
    lines.push(`  <text class="t" x="${x}" y="${topHeader + 13}" font-size="10" fill="${muted}">${months[month]}</text>`);
  }

  weekdays.forEach((lbl, dow) => {
    if (!lbl) return;
    const y = topHeader + 22 + dow * step + 9;
    lines.push(`  <text class="t" x="${padX}" y="${y}" font-size="10" fill="${muted}">${lbl}</text>`);
  });

  grid.weeks.forEach((week, wIdx) => {
    week.forEach((day) => {
      if (!day.inRange) return;
      const x = padX + leftLabels + wIdx * step;
      const y = topHeader + 22 + day.dow * step;
      const fill = colors[Math.max(0, Math.min(4, day.level))];
      const tip = day.metrics
        ? `${day.iso}: ${day.metrics.minutes} min${day.metrics.km > 0 ? `, ${day.metrics.km} km` : ''}`
        : `${day.iso}: 0`;
      lines.push(`  <rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${fill}"><title>${escXml(tip)}</title></rect>`);
    });
  });

  const footerY = height - 12;
  const sportsFooter = topSports
    .map((k) => {
      const m = SPORT_META[k] || SPORT_META.other;
      return `${m.emoji} ${lang === 'en' ? m.en : m.pt}`;
    })
    .join('  ·  ');
  const leftFooter = dataset.updatedAt
    ? `${sportsFooter}${sportsFooter ? '   ·   ' : ''}${lang === 'en' ? 'Updated' : 'Atualizado'} ${dataset.updatedAt}`
    : sportsFooter;
  if (leftFooter) {
    lines.push(`  <text class="t" x="${padX}" y="${footerY}" font-size="10" fill="${muted}">${escXml(leftFooter)}</text>`);
  }

  const legendRight = width - padX;
  const legendBoxY = footerY - 9;
  lines.push(`  <text class="t" x="${legendRight - 108}" y="${footerY}" font-size="10" fill="${muted}">${lang === 'en' ? 'Less' : 'Menos'}</text>`);
  colors.forEach((hex, idx) => {
    lines.push(`  <rect x="${legendRight - 74 + idx * 13}" y="${legendBoxY}" width="10" height="10" rx="2.5" fill="${hex}"/>`);
  });
  lines.push(`  <text class="t" x="${legendRight}" y="${footerY}" text-anchor="end" font-size="10" fill="${muted}">${lang === 'en' ? 'More' : 'Mais'}</text>`);
  lines.push('</svg>');

  return {
    svg: lines.join('\n') + '\n',
    stats,
    grid,
    topSports,
    dataset
  };
}

export async function generateSvgFile({ source, raw, outputPath, ...options }) {
  const data = raw !== undefined ? raw : await loadRawJson(source);
  const result = renderWorkoutHeatmapSvg(data, options);
  const resolvedOut = path.resolve(outputPath);
  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
  fs.writeFileSync(resolvedOut, result.svg, 'utf8');
  return result;
}

async function runCli() {
  const args = process.argv.slice(2);
  const positional = args.filter((a) => !a.startsWith('--'));
  const flags = Object.fromEntries(
    args
      .filter((a) => a.startsWith('--'))
      .map((a) => {
        const [k, ...rest] = a.slice(2).split('=');
        return [k, rest.join('=') || 'true'];
      })
  );

  const inputSource = positional[0] || 'demo-data.json';
  const outputPath = positional[1] || 'heatmap.svg';
  const theme = flags.theme === 'dark' ? 'dark' : 'light';
  const lang = flags.lang ? normalizeLang(flags.lang) : 'pt-BR';

  const { stats } = await generateSvgFile({
    source: inputSource,
    outputPath,
    theme,
    palette: flags.palette || 'teal',
    lang,
    totals: flags.totals !== 'false',
    year: flags.year || 'rolling',
    metric: flags.metric || 'minutes',
    sport: flags.sport || 'all',
    title: flags.title || ''
  });

  console.log(`Generated ${outputPath} (${stats.activeDays} active days, theme=${theme})`);
}

const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectExecution) {
  runCli().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
