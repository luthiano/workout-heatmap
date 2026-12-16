/**
 * workout-heatmap — Zero-dependency GitHub-style workout consistency heatmap Web Component.
 * License: MIT | https://github.com/luthiano/workout-heatmap
 *
 * Privacy by design: expects only daily anonymized aggregates (YYYY-MM-DD, minutes, km, modalities).
 * Zero GPS coordinates, zero heart-rate biometrics, zero exact timestamps, zero backend.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

export const SPORT_META = {
  run: { emoji: '🏃‍♂️', pt: 'Corrida', en: 'Run' },
  strength: { emoji: '🏋️', pt: 'Musculação', en: 'Strength' },
  ride: { emoji: '🚴', pt: 'Ciclismo', en: 'Cycling' },
  swim: { emoji: '🏊', pt: 'Natação', en: 'Swimming' },
  walk: { emoji: '🚶', pt: 'Caminhada', en: 'Walk' },
  hike: { emoji: '🥾', pt: 'Trilha', en: 'Hiking' },
  yoga: { emoji: '🧘', pt: 'Ioga / Pilates', en: 'Yoga / Pilates' },
  hiit: { emoji: '🔥', pt: 'Funcional / HIIT', en: 'Functional / HIIT' },
  row: { emoji: '🚣', pt: 'Remo', en: 'Rowing' },
  other: { emoji: '🏅', pt: 'Outros', en: 'Other' }
};

export const PALETTES = {
  teal: {
    light: ['#e8eff5', '#bcecf0', '#63d2dc', '#18aebc', '#007582'],
    dark: ['#1b2838', '#0d444d', '#0c6b77', '#0e95a5', '#34d2e2']
  },
  green: {
    light: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
    dark: ['#1b232e', '#0e4429', '#006d32', '#26a641', '#39d353']
  },
  orange: {
    light: ['#eef1f4', '#ffd8b5', '#ffa963', '#f27427', '#c2490d'],
    dark: ['#1e2530', '#4f2710', '#874016', '#c95c1c', '#ff8b42']
  },
  blue: {
    light: ['#ebeff5', '#b9d8fc', '#69aff8', '#257de3', '#124e9c'],
    dark: ['#1b2533', '#133159', '#1b4f91', '#2c78d4', '#5aa4ff']
  }
};

const I18N = {
  'pt-BR': {
    defaultTitle: 'Consistência de Treinos',
    rolling: 'Últimos 12 meses',
    allSports: 'Todas',
    totalsToggle: 'Totais',
    activeDays: 'Dias ativos',
    totalHours: 'Horas',
    totalKm: 'Distância',
    workouts: 'Treinos',
    longestStreak: 'Maior sequência',
    daysUnit: 'dias',
    dayUnit: 'dia',
    less: 'Menos',
    more: 'Mais',
    noWorkout: 'Sem treino registrado',
    sessionSingular: 'treino',
    sessionPlural: 'treinos',
    updatedLabel: 'Atualizado em',
    loading: 'Carregando histórico de treinos...',
    loadError: 'Não foi possível carregar os dados de treino.',
    emptyData: 'Nenhum treino encontrado para este período.',
    months: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    weekdaysShort: ['', 'Seg', '', 'Qua', '', 'Sex', ''],
    gridLabel: 'Grade de consistência de treinos'
  },
  en: {
    defaultTitle: 'Workout Consistency',
    rolling: 'Last 12 months',
    allSports: 'All',
    totalsToggle: 'Totals',
    activeDays: 'Active days',
    totalHours: 'Hours',
    totalKm: 'Distance',
    workouts: 'Workouts',
    longestStreak: 'Longest streak',
    daysUnit: 'days',
    dayUnit: 'day',
    less: 'Less',
    more: 'More',
    noWorkout: 'No workout recorded',
    sessionSingular: 'workout',
    sessionPlural: 'workouts',
    updatedLabel: 'Updated',
    loading: 'Loading workout history...',
    loadError: 'Could not load workout data.',
    emptyData: 'No workouts found for this period.',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    weekdaysShort: ['', 'Mon', '', 'Wed', '', 'Fri', ''],
    gridLabel: 'Workout consistency grid'
  }
};

export function normalizeSportKey(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return 'other';
  if (SPORT_META[s]) return s;
  if (/run|corrid|treadmill|esteira|trail/.test(s)) return 'run';
  if (/strength|weight|muscula|forca|força|fitness|academia|gym|calisten/.test(s)) return 'strength';
  if (/ride|cycl|bike|ciclismo|mtb|gravel|spin/.test(s)) return 'ride';
  if (/swim|nata/.test(s)) return 'swim';
  if (/hike|trilha|mount/.test(s)) return 'hike';
  if (/walk|caminh/.test(s)) return 'walk';
  if (/yoga|ioga|pilates|mobil|stretch|along/.test(s)) return 'yoga';
  if (/hiit|funcional|functional|crossfit|cardio|box|luta|corda|rope|ellipt|elipt|stair|escada/.test(s)) return 'hiit';
  if (/row|remo|kayak|caiaque/.test(s)) return 'row';
  return 'other';
}

export function formatIsoDateUTC(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateUTC(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt;
}

export function normalizeDataset(raw) {
  const days = {};
  const rawDays = raw && typeof raw === 'object' && raw.days && typeof raw.days === 'object'
    ? raw.days
    : {};

  for (const [dateKey, entry] of Object.entries(rawDays)) {
    if (!parseIsoDateUTC(dateKey) || !entry || typeof entry !== 'object') continue;
    const count = Math.max(0, Math.round(Number(entry.count) || 0));
    const minutes = Math.max(0, Math.round(Number(entry.minutes) || 0));
    const km = Math.max(0, Math.round((Number(entry.km) || 0) * 100) / 100);
    if (count === 0 && minutes === 0 && km === 0) continue;

    const types = Array.isArray(entry.types)
      ? Array.from(new Set(entry.types.map(normalizeSportKey)))
      : ['other'];

    let byType = null;
    if (entry.byType && typeof entry.byType === 'object') {
      byType = {};
      for (const [tk, tv] of Object.entries(entry.byType)) {
        if (!tv || typeof tv !== 'object') continue;
        const normKey = normalizeSportKey(tk);
        if (!byType[normKey]) byType[normKey] = { count: 0, minutes: 0, km: 0 };
        byType[normKey].count += Math.max(0, Math.round(Number(tv.count) || 0));
        byType[normKey].minutes += Math.max(0, Math.round(Number(tv.minutes) || 0));
        byType[normKey].km = Math.round((byType[normKey].km + Math.max(0, Number(tv.km) || 0)) * 100) / 100;
      }
    }

    days[dateKey] = {
      count: count || 1,
      minutes,
      km,
      types: types.length ? types : ['other'],
      byType
    };
  }

  return {
    version: Number(raw?.version) || 1,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt.slice(0, 10) : '',
    timezone: typeof raw?.timezone === 'string' ? raw.timezone : '',
    days
  };
}

export function getDayMetricsForSport(dayEntry, sportFilter) {
  if (!dayEntry) return null;
  if (!sportFilter || sportFilter === 'all') {
    return {
      count: dayEntry.count,
      minutes: dayEntry.minutes,
      km: dayEntry.km,
      types: dayEntry.types
    };
  }
  if (!dayEntry.types.includes(sportFilter)) return null;
  if (dayEntry.byType && dayEntry.byType[sportFilter]) {
    const sub = dayEntry.byType[sportFilter];
    return {
      count: sub.count || 1,
      minutes: sub.minutes || 0,
      km: sub.km || 0,
      types: [sportFilter]
    };
  }
  return {
    count: dayEntry.count,
    minutes: dayEntry.minutes,
    km: dayEntry.km,
    types: [sportFilter]
  };
}

export function computeIntensityLevel(metrics, metricMode = 'minutes') {
  if (!metrics) return 0;
  if (metricMode === 'km') {
    const km = metrics.km || 0;
    if (km <= 0) return metrics.count > 0 ? 1 : 0;
    if (km < 4) return 1;
    if (km < 8) return 2;
    if (km < 15) return 3;
    return 4;
  }
  if (metricMode === 'count') {
    const c = metrics.count || 0;
    if (c <= 0) return 0;
    if (c === 1) return 2;
    if (c === 2) return 3;
    return 4;
  }
  const mins = metrics.minutes || 0;
  if (mins <= 0) return metrics.count > 0 ? 1 : 0;
  if (mins < 30) return 1;
  if (mins < 50) return 2;
  if (mins < 80) return 3;
  return 4;
}

export function getAvailableYears(dataset) {
  const years = new Set();
  for (const key of Object.keys(dataset.days || {})) {
    years.add(key.slice(0, 4));
  }
  return Array.from(years).sort((a, b) => Number(b) - Number(a));
}

export function getAvailableSports(dataset, periodStartIso, periodEndIso) {
  const counts = {};
  for (const [dateKey, entry] of Object.entries(dataset.days || {})) {
    if (periodStartIso && dateKey < periodStartIso) continue;
    if (periodEndIso && dateKey > periodEndIso) continue;
    for (const sp of entry.types) {
      counts[sp] = (counts[sp] || 0) + (entry.byType?.[sp]?.count || 1);
    }
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key);
}

export function buildCalendarGrid(dataset, options = {}) {
  const {
    year = 'rolling',
    sport = 'all',
    metric = 'minutes',
    referenceDate = new Date()
  } = options;

  let startDate;
  let endDate;
  let periodStartIso;
  let periodEndIso;

  if (year && /^\d{4}$/.test(String(year))) {
    const y = Number(year);
    const jan1 = new Date(Date.UTC(y, 0, 1));
    const dec31 = new Date(Date.UTC(y, 11, 31));
    periodStartIso = formatIsoDateUTC(jan1);
    periodEndIso = formatIsoDateUTC(dec31);
    startDate = new Date(jan1);
    startDate.setUTCDate(startDate.getUTCDate() - startDate.getUTCDay());
    endDate = new Date(dec31);
    endDate.setUTCDate(endDate.getUTCDate() + (6 - endDate.getUTCDay()));
  } else {
    const todayUtc = new Date(Date.UTC(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    ));
    periodEndIso = formatIsoDateUTC(todayUtc);
    const oneYearAgo = new Date(todayUtc);
    oneYearAgo.setUTCDate(oneYearAgo.getUTCDate() - 364);
    periodStartIso = formatIsoDateUTC(oneYearAgo);

    startDate = new Date(oneYearAgo);
    startDate.setUTCDate(startDate.getUTCDate() - startDate.getUTCDay());
    endDate = new Date(todayUtc);
    endDate.setUTCDate(endDate.getUTCDate() + (6 - endDate.getUTCDay()));
  }

  const weeks = [];
  const monthLabels = [];
  let cursor = new Date(startDate);
  let weekIdx = 0;
  let lastMonthLabeled = -1;

  while (cursor <= endDate) {
    const weekDays = [];
    for (let dow = 0; dow < 7; dow++) {
      const iso = formatIsoDateUTC(cursor);
      const inRange = iso >= periodStartIso && iso <= periodEndIso;
      const metrics = inRange ? getDayMetricsForSport(dataset.days[iso], sport) : null;
      const level = inRange ? computeIntensityLevel(metrics, metric) : -1;

      if (inRange && cursor.getUTCDate() <= 7 && dow === 0) {
        const m = cursor.getUTCMonth();
        if (m !== lastMonthLabeled) {
          monthLabels.push({ weekIdx, month: m });
          lastMonthLabeled = m;
        }
      } else if (weekIdx === 0 && inRange && lastMonthLabeled === -1) {
        const m = cursor.getUTCMonth();
        monthLabels.push({ weekIdx: 0, month: m });
        lastMonthLabeled = m;
      }

      weekDays.push({
        iso,
        dow,
        inRange,
        metrics,
        level
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(weekDays);
    weekIdx++;
  }

  return {
    weeks,
    monthLabels,
    periodStartIso,
    periodEndIso
  };
}

export function computeStats(dataset, options = {}) {
  const { periodStartIso, periodEndIso, sport = 'all' } = options;
  let activeDays = 0;
  let totalMinutes = 0;
  let totalKm = 0;
  let totalWorkouts = 0;
  let longestStreak = 0;
  let currentStreak = 0;

  const start = parseIsoDateUTC(periodStartIso);
  const end = parseIsoDateUTC(periodEndIso);
  if (!start || !end) {
    return { activeDays: 0, totalMinutes: 0, totalHours: 0, totalKm: 0, totalWorkouts: 0, longestStreak: 0 };
  }

  const cursor = new Date(start);
  while (cursor <= end) {
    const iso = formatIsoDateUTC(cursor);
    const metrics = getDayMetricsForSport(dataset.days[iso], sport);
    if (metrics && (metrics.count > 0 || metrics.minutes > 0 || metrics.km > 0)) {
      activeDays++;
      totalMinutes += metrics.minutes || 0;
      totalKm += metrics.km || 0;
      totalWorkouts += metrics.count || 1;
      currentStreak++;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
    } else {
      currentStreak = 0;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return {
    activeDays,
    totalMinutes,
    totalHours: Math.round((totalMinutes / 60) * 10) / 10,
    totalKm: Math.round(totalKm * 10) / 10,
    totalWorkouts,
    longestStreak
  };
}

/**
 * Lightweight client-side CSV parser for Strava export ("activities.csv") -> workouts.json v1.
 * Runs 100% locally in the browser; never uploads files.
 */
export function parseStravaCsvToHeatmapJson(csvText) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const text = String(csvText || '').replace(/^\uFEFF/, '');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  }

  if (rows.length < 2) {
    return { version: 1, source: 'strava-csv', updatedAt: formatIsoDateUTC(new Date()), days: {} };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const findCol = (patterns) => headers.findIndex((h) => patterns.some((p) => p.test(h)));

  const colDate = findCol([/^activity date$/, /^data da atividade$/, /date|data/]);
  const colType = findCol([/^activity type$/, /^tipo de atividade$/, /type|tipo|sport|esporte/]);
  const colMoving = findCol([/^moving time$/, /^tempo de movimentação$/, /moving.*time/]);
  const colElapsed = findCol([/^elapsed time$/, /^tempo decorrido$/, /elapsed.*time|duration|duração/]);
  const colDist = findCol([/^distance$/, /^distância$/, /distance|distância/]);

  const PT_MONTHS = {
    jan: 0, fev: 1, feb: 1, mar: 2, abr: 3, apr: 3, mai: 4, may: 4, jun: 5,
    jul: 6, ago: 7, aug: 7, set: 8, sep: 8, out: 9, oct: 9, nov: 10, dez: 11, dec: 11
  };

  const parseDateKey = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return null;
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    const ptMatch = s.match(/(\d{1,2})\s+de\s+([a-zç]+)\.?\s+de\s+(\d{4})/i);
    if (ptMatch) {
      const mKey = ptMatch[2].slice(0, 3).toLowerCase();
      if (PT_MONTHS[mKey] !== undefined) {
        const dt = new Date(Date.UTC(Number(ptMatch[3]), PT_MONTHS[mKey], Number(ptMatch[1])));
        return formatIsoDateUTC(dt);
      }
    }
    const parsed = new Date(s);
    if (!Number.isNaN(parsed.getTime())) {
      return formatIsoDateUTC(parsed);
    }
    return null;
  };

  const parseNum = (raw) => {
    const s = String(raw || '').trim().replace(/\s+/g, '');
    if (!s) return 0;
    const normalized = s.includes(',') && !s.includes('.')
      ? s.replace(',', '.')
      : s.replace(/,/g, '');
    const n = Number(normalized);
    return Number.isFinite(n) ? n : 0;
  };

  const days = {};
  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    const dateKey = parseDateKey(colDate >= 0 ? cols[colDate] : '');
    if (!dateKey) continue;

    const sportKey = normalizeSportKey(colType >= 0 ? cols[colType] : '');
    const rawSec = parseNum(colMoving >= 0 ? cols[colMoving] : '') || parseNum(colElapsed >= 0 ? cols[colElapsed] : '');
    const minutes = rawSec > 0 ? Math.max(1, Math.round(rawSec / 60)) : 0;

    let dist = parseNum(colDist >= 0 ? cols[colDist] : '');
    if (dist > 300 && sportKey !== 'ride') dist = dist / 1000;
    const km = Math.round(Math.max(0, dist) * 100) / 100;

    if (!days[dateKey]) {
      days[dateKey] = { count: 0, minutes: 0, km: 0, types: [], byType: {} };
    }
    const bucket = days[dateKey];
    bucket.count += 1;
    bucket.minutes += minutes;
    bucket.km = Math.round((bucket.km + km) * 100) / 100;
    if (!bucket.types.includes(sportKey)) bucket.types.push(sportKey);
    if (!bucket.byType[sportKey]) bucket.byType[sportKey] = { count: 0, minutes: 0, km: 0 };
    bucket.byType[sportKey].count += 1;
    bucket.byType[sportKey].minutes += minutes;
    bucket.byType[sportKey].km = Math.round((bucket.byType[sportKey].km + km) * 100) / 100;
  }

  return {
    version: 1,
    source: 'strava-csv',
    updatedAt: formatIsoDateUTC(new Date()),
    days
  };
}

function formatNumber(val, decimals, lang) {
  const num = Number(val) || 0;
  try {
    return num.toLocaleString(lang === 'en' ? 'en-US' : 'pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  } catch {
    return num.toFixed(decimals);
  }
}

function formatMinutesReadable(mins, lang) {
  const m = Math.max(0, Math.round(mins || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0
    ? `${h}h ${String(rem).padStart(2, '0')}min`
    : (lang === 'en' ? `${h}h` : `${h}h`);
}

function formatHumanDate(iso, lang) {
  const dt = parseIsoDateUTC(iso);
  if (!dt) return iso;
  try {
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'pt-BR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC'
    }).format(dt);
  } catch {
    return iso;
  }
}

function resolveLang(attrLang) {
  if (attrLang === 'pt-BR' || attrLang === 'pt') return 'pt-BR';
  if (attrLang === 'en') return 'en';
  const docLang = (typeof document !== 'undefined' ? document.documentElement.lang : '') || '';
  if (docLang.toLowerCase().startsWith('pt')) return 'pt-BR';
  if (docLang.toLowerCase().startsWith('en')) return 'en';
  const navLang = (typeof navigator !== 'undefined' ? navigator.language : '') || 'pt-BR';
  return navLang.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en';
}

function resolveTheme(attrTheme) {
  if (attrTheme === 'dark' || attrTheme === 'light') return attrTheme;
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (root.classList.contains('theme-dark') || root.dataset.theme === 'dark') return 'dark';
    if (root.classList.contains('theme-light') || root.dataset.theme === 'light') return 'light';
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

const STYLES = `
:host {
  display: block;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Helvetica Neue", Arial, sans-serif;
  color-scheme: light dark;
}

.wh-card {
  --wh-bg: #ffffff;
  --wh-surface: #f7f9fc;
  --wh-ink: #0f2236;
  --wh-ink-soft: #43586e;
  --wh-ink-muted: #62778c;
  --wh-border: #dde6f0;
  --wh-border-strong: #c7d6e6;
  --wh-accent: #009aab;
  --wh-accent-soft: #e3f6f8;
  --wh-tooltip-bg: #0f2236;
  --wh-tooltip-ink: #f7f9fc;
  --wh-shadow: 0 4px 16px rgba(15, 34, 54, 0.05);

  position: relative;
  background: var(--wh-bg);
  color: var(--wh-ink);
  border: 1px solid var(--wh-border);
  border-radius: 16px;
  padding: 18px 20px 16px;
  box-shadow: var(--wh-shadow);
  box-sizing: border-box;
}

.wh-card[data-theme="dark"] {
  --wh-bg: #101b27;
  --wh-surface: #152333;
  --wh-ink: #e8f0f7;
  --wh-ink-soft: #b2c3d4;
  --wh-ink-muted: #7f95ab;
  --wh-border: #223449;
  --wh-border-strong: #2f4661;
  --wh-accent: #2ac7d8;
  --wh-accent-soft: rgba(42, 199, 216, 0.14);
  --wh-tooltip-bg: #071019;
  --wh-tooltip-ink: #f2f7fb;
  --wh-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
}

.wh-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  margin-bottom: 14px;
}

.wh-title-wrap {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.wh-title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.015em;
  color: var(--wh-ink);
}

.wh-subtitle {
  font-size: 12.5px;
  color: var(--wh-ink-muted);
}

.wh-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.wh-select,
.wh-btn {
  appearance: none;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  color: var(--wh-ink-soft);
  background: var(--wh-surface);
  border: 1px solid var(--wh-border);
  border-radius: 999px;
  padding: 5px 11px;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
}

.wh-select:hover,
.wh-btn:hover {
  border-color: var(--wh-border-strong);
  color: var(--wh-ink);
}

.wh-btn[aria-pressed="true"] {
  background: var(--wh-accent-soft);
  border-color: var(--wh-accent);
  color: var(--wh-ink);
}

.wh-select:focus-visible,
.wh-btn:focus-visible,
.wh-cell:focus-visible {
  outline: 2px solid var(--wh-accent);
  outline-offset: 2px;
}

.wh-sports {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.wh-totals {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}

.wh-stat {
  background: var(--wh-surface);
  border: 1px solid var(--wh-border);
  border-radius: 11px;
  padding: 10px 12px;
  min-width: 0;
}

.wh-stat-label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  color: var(--wh-ink-muted);
  text-transform: uppercase;
  letter-spacing: 0.03em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wh-stat-value {
  display: block;
  margin-top: 2px;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--wh-ink);
  white-space: nowrap;
}

.wh-grid-scroll {
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 4px;
  -webkit-overflow-scrolling: touch;
}

.wh-svg {
  display: block;
  min-width: 680px;
  width: 100%;
  height: auto;
  user-select: none;
}

.wh-month-label,
.wh-day-label {
  font-size: 10px;
  fill: var(--wh-ink-muted);
  font-weight: 500;
}

.wh-cell {
  cursor: pointer;
  transition: opacity 0.12s ease, stroke 0.12s ease;
  stroke: rgba(15, 34, 54, 0.05);
  stroke-width: 1;
}

.wh-card[data-theme="dark"] .wh-cell {
  stroke: rgba(255, 255, 255, 0.04);
}

.wh-cell:hover,
.wh-cell:focus-visible {
  stroke: var(--wh-ink);
  stroke-width: 1.4;
}

.wh-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  margin-top: 10px;
  font-size: 11.5px;
  color: var(--wh-ink-muted);
}

.wh-legend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.wh-legend-swatch {
  width: 11px;
  height: 11px;
  border-radius: 2.5px;
  display: inline-block;
}

.wh-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.wh-link {
  color: var(--wh-ink-muted);
  text-decoration: none;
  font-weight: 600;
}

.wh-link:hover {
  color: var(--wh-accent);
  text-decoration: underline;
}

.wh-tooltip {
  position: absolute;
  z-index: 20;
  pointer-events: none;
  background: var(--wh-tooltip-bg);
  color: var(--wh-tooltip-ink);
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 12px;
  line-height: 1.4;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.24);
  max-width: 240px;
  opacity: 0;
  transform: translate(-50%, -100%);
  transition: opacity 0.12s ease;
}

.wh-tooltip.visible {
  opacity: 1;
}

.wh-tt-date {
  font-weight: 700;
  margin-bottom: 2px;
}

.wh-tt-line {
  opacity: 0.92;
}

.wh-state {
  padding: 28px 14px;
  text-align: center;
  font-size: 13.5px;
  color: var(--wh-ink-muted);
  background: var(--wh-surface);
  border-radius: 12px;
  border: 1px dashed var(--wh-border-strong);
}

@media (max-width: 640px) {
  .wh-card {
    padding: 14px 14px 12px;
  }
  .wh-totals {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .wh-stat-value {
    font-size: 16px;
  }
}
`;

export class WorkoutHeatmapElement extends (typeof HTMLElement !== 'undefined' ? HTMLElement : class {}) {
  static get observedAttributes() {
    return ['src', 'lang', 'theme', 'palette', 'year', 'sport', 'metric', 'show-totals', 'show-controls', 'title'];
  }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: 'open' });
    this._dataset = null;
    this._loading = false;
    this._error = '';
    this._selectedYear = null;
    this._selectedSport = null;
    this._showTotalsOverride = null;
    this._abortController = null;
    this._themeObserver = null;
    this._mediaQuery = null;
    this._onMediaChange = () => this.render();
  }

  set data(raw) {
    this._dataset = normalizeDataset(raw);
    this._loading = false;
    this._error = '';
    this.render();
  }

  get data() {
    return this._dataset;
  }

  connectedCallback() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      this._mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      this._mediaQuery.addEventListener?.('change', this._onMediaChange);
    }
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      this._themeObserver = new MutationObserver(() => {
        if (!this.getAttribute('theme') || this.getAttribute('theme') === 'auto') {
          this.render();
        }
      });
      this._themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'lang']
      });
    }

    const src = this.getAttribute('src');
    if (src) {
      this._fetchSource(src);
    } else {
      this.render();
    }
  }

  disconnectedCallback() {
    this._abortController?.abort();
    this._themeObserver?.disconnect();
    this._mediaQuery?.removeEventListener?.('change', this._onMediaChange);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === 'src') {
      if (newValue) this._fetchSource(newValue);
      return;
    }
    if (name === 'year') this._selectedYear = null;
    if (name === 'sport') this._selectedSport = null;
    if (name === 'show-totals') this._showTotalsOverride = null;
    this.render();
  }

  async _fetchSource(url) {
    this._abortController?.abort();
    this._abortController = new AbortController();
    this._loading = true;
    this._error = '';
    this.render();

    try {
      const resp = await fetch(url, {
        signal: this._abortController.signal,
        headers: { Accept: 'application/json' }
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = await resp.json();
      this._dataset = normalizeDataset(json);
      this._loading = false;
      this._error = '';
      this.render();
    } catch (err) {
      if (err?.name === 'AbortError') return;
      this._loading = false;
      this._error = err?.message || 'Error';
      this.render();
    }
  }

  _getShowTotals() {
    if (this._showTotalsOverride !== null) return this._showTotalsOverride;
    const attr = this.getAttribute('show-totals');
    if (attr === null || attr === '') return true;
    return attr !== 'false' && attr !== '0';
  }

  _getShowControls() {
    const attr = this.getAttribute('show-controls');
    if (attr === null || attr === '') return true;
    return attr !== 'false' && attr !== '0';
  }

  render() {
    const lang = resolveLang(this.getAttribute('lang'));
    const t = I18N[lang] || I18N['pt-BR'];
    const theme = resolveTheme(this.getAttribute('theme'));
    const paletteKey = PALETTES[this.getAttribute('palette')] ? this.getAttribute('palette') : 'teal';
    const colors = PALETTES[paletteKey][theme];
    const metric = ['minutes', 'km', 'count'].includes(this.getAttribute('metric'))
      ? this.getAttribute('metric')
      : 'minutes';
    const showTotals = this._getShowTotals();
    const showControls = this._getShowControls();
    const activeYear = this._selectedYear || this.getAttribute('year') || 'rolling';
    const activeSport = this._selectedSport || this.getAttribute('sport') || 'all';
    const customTitle = this.getAttribute('title');

    this._root.textContent = '';

    const styleEl = document.createElement('style');
    styleEl.textContent = STYLES;
    this._root.appendChild(styleEl);

    const card = document.createElement('section');
    card.className = 'wh-card';
    card.dataset.theme = theme;
    card.setAttribute('aria-label', customTitle || t.defaultTitle);

    const header = document.createElement('div');
    header.className = 'wh-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'wh-title-wrap';
    const h2 = document.createElement('h2');
    h2.className = 'wh-title';
    h2.textContent = customTitle || t.defaultTitle;
    titleWrap.appendChild(h2);
    header.appendChild(titleWrap);

    if (this._loading) {
      card.appendChild(header);
      const stateEl = document.createElement('div');
      stateEl.className = 'wh-state';
      stateEl.textContent = t.loading;
      card.appendChild(stateEl);
      this._root.appendChild(card);
      return;
    }

    if (this._error) {
      card.appendChild(header);
      const stateEl = document.createElement('div');
      stateEl.className = 'wh-state';
      stateEl.textContent = `${t.loadError} (${this._error})`;
      card.appendChild(stateEl);
      this._root.appendChild(card);
      return;
    }

    const dataset = this._dataset || { version: 1, updatedAt: '', days: {} };
    const years = getAvailableYears(dataset);
    const grid = buildCalendarGrid(dataset, {
      year: activeYear,
      sport: activeSport,
      metric
    });
    const stats = computeStats(dataset, {
      periodStartIso: grid.periodStartIso,
      periodEndIso: grid.periodEndIso,
      sport: activeSport
    });
    const availableSports = getAvailableSports(dataset, grid.periodStartIso, grid.periodEndIso);

    const sub = document.createElement('span');
    sub.className = 'wh-subtitle';
    const sessionWord = stats.totalWorkouts === 1 ? t.sessionSingular : t.sessionPlural;
    sub.textContent = `${formatNumber(stats.totalWorkouts, 0, lang)} ${sessionWord} · ${activeYear === 'rolling' ? t.rolling : activeYear}`;
    titleWrap.appendChild(sub);

    if (showControls) {
      const controls = document.createElement('div');
      controls.className = 'wh-controls';

      if (years.length > 0) {
        const yearSel = document.createElement('select');
        yearSel.className = 'wh-select';
        yearSel.setAttribute('aria-label', lang === 'en' ? 'Select period' : 'Selecionar período');

        const rollingOpt = document.createElement('option');
        rollingOpt.value = 'rolling';
        rollingOpt.textContent = t.rolling;
        yearSel.appendChild(rollingOpt);

        years.forEach((y) => {
          const opt = document.createElement('option');
          opt.value = y;
          opt.textContent = y;
          yearSel.appendChild(opt);
        });

        yearSel.value = (activeYear === 'rolling' || years.includes(String(activeYear))) ? String(activeYear) : 'rolling';
        yearSel.addEventListener('change', () => {
          this._selectedYear = yearSel.value;
          this.render();
        });
        controls.appendChild(yearSel);
      }

      const totalsBtn = document.createElement('button');
      totalsBtn.type = 'button';
      totalsBtn.className = 'wh-btn';
      totalsBtn.setAttribute('aria-pressed', String(showTotals));
      totalsBtn.textContent = t.totalsToggle;
      totalsBtn.addEventListener('click', () => {
        this._showTotalsOverride = !showTotals;
        this.render();
      });
      controls.appendChild(totalsBtn);

      header.appendChild(controls);
    }

    card.appendChild(header);

    if (showControls && availableSports.length > 1) {
      const sportsBar = document.createElement('div');
      sportsBar.className = 'wh-sports';
      sportsBar.setAttribute('role', 'group');
      sportsBar.setAttribute('aria-label', lang === 'en' ? 'Filter by sport' : 'Filtrar por modalidade');

      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'wh-btn';
      allBtn.setAttribute('aria-pressed', String(activeSport === 'all'));
      allBtn.textContent = t.allSports;
      allBtn.addEventListener('click', () => {
        this._selectedSport = 'all';
        this.render();
      });
      sportsBar.appendChild(allBtn);

      availableSports.forEach((spKey) => {
        const meta = SPORT_META[spKey] || SPORT_META.other;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wh-btn';
        btn.setAttribute('aria-pressed', String(activeSport === spKey));
        btn.textContent = `${meta.emoji} ${lang === 'en' ? meta.en : meta.pt}`;
        btn.addEventListener('click', () => {
          this._selectedSport = spKey;
          this.render();
        });
        sportsBar.appendChild(btn);
      });

      card.appendChild(sportsBar);
    }

    if (showTotals) {
      const totalsGrid = document.createElement('div');
      totalsGrid.className = 'wh-totals';

      const items = [
        { label: t.activeDays, value: formatNumber(stats.activeDays, 0, lang) },
        { label: t.totalHours, value: `${formatNumber(stats.totalHours, 1, lang)} h` },
        { label: t.totalKm, value: `${formatNumber(stats.totalKm, 1, lang)} km` },
        {
          label: t.longestStreak,
          value: `${formatNumber(stats.longestStreak, 0, lang)} ${stats.longestStreak === 1 ? t.dayUnit : t.daysUnit}`
        }
      ];

      items.forEach((item) => {
        const box = document.createElement('div');
        box.className = 'wh-stat';
        const lbl = document.createElement('span');
        lbl.className = 'wh-stat-label';
        lbl.textContent = item.label;
        const val = document.createElement('span');
        val.className = 'wh-stat-value';
        val.textContent = item.value;
        box.appendChild(lbl);
        box.appendChild(val);
        totalsGrid.appendChild(box);
      });

      card.appendChild(totalsGrid);
    }

    const cellSize = 11;
    const cellGap = 3;
    const step = cellSize + cellGap;
    const leftPad = 30;
    const topPad = 20;
    const svgWidth = leftPad + grid.weeks.length * step + 4;
    const svgHeight = topPad + 7 * step + 4;

    const scrollWrap = document.createElement('div');
    scrollWrap.className = 'wh-grid-scroll';

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'wh-svg');
    svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', t.gridLabel);

    let prevLabelX = -100;
    grid.monthLabels.forEach(({ weekIdx, month }) => {
      const x = leftPad + weekIdx * step;
      if (x - prevLabelX < 28) return;
      prevLabelX = x;
      const text = document.createElementNS(SVG_NS, 'text');
      text.setAttribute('class', 'wh-month-label');
      text.setAttribute('x', String(x));
      text.setAttribute('y', '12');
      text.textContent = t.months[month] || '';
      svg.appendChild(text);
    });

    t.weekdaysShort.forEach((lbl, dow) => {
      if (!lbl) return;
      const text = document.createElementNS(SVG_NS, 'text');
      text.setAttribute('class', 'wh-day-label');
      text.setAttribute('x', '0');
      text.setAttribute('y', String(topPad + dow * step + 9));
      text.textContent = lbl;
      svg.appendChild(text);
    });

    const tooltip = document.createElement('div');
    tooltip.className = 'wh-tooltip';
    tooltip.setAttribute('role', 'tooltip');

    const showTooltip = (cellEl, dayObj) => {
      tooltip.textContent = '';

      const dateEl = document.createElement('div');
      dateEl.className = 'wh-tt-date';
      dateEl.textContent = formatHumanDate(dayObj.iso, lang);
      tooltip.appendChild(dateEl);

      if (!dayObj.metrics) {
        const emptyLine = document.createElement('div');
        emptyLine.className = 'wh-tt-line';
        emptyLine.textContent = t.noWorkout;
        tooltip.appendChild(emptyLine);
      } else {
        const sportLine = document.createElement('div');
        sportLine.className = 'wh-tt-line';
        sportLine.textContent = dayObj.metrics.types
          .map((sp) => {
            const meta = SPORT_META[sp] || SPORT_META.other;
            return `${meta.emoji} ${lang === 'en' ? meta.en : meta.pt}`;
          })
          .join(' · ');
        tooltip.appendChild(sportLine);

        const parts = [];
        if (dayObj.metrics.minutes > 0) parts.push(formatMinutesReadable(dayObj.metrics.minutes, lang));
        if (dayObj.metrics.km > 0) parts.push(`${formatNumber(dayObj.metrics.km, 1, lang)} km`);
        if (dayObj.metrics.count > 1) {
          parts.push(`${dayObj.metrics.count} ${t.sessionPlural}`);
        }
        if (parts.length) {
          const metricsLine = document.createElement('div');
          metricsLine.className = 'wh-tt-line';
          metricsLine.textContent = parts.join(' · ');
          tooltip.appendChild(metricsLine);
        }
      }

      const cardRect = card.getBoundingClientRect();
      const cellRect = cellEl.getBoundingClientRect();
      const rawLeft = cellRect.left - cardRect.left + cellRect.width / 2;
      const clampedLeft = Math.max(96, Math.min(cardRect.width - 96, rawLeft));
      const top = cellRect.top - cardRect.top - 8;

      tooltip.style.left = `${clampedLeft}px`;
      tooltip.style.top = `${top}px`;
      tooltip.classList.add('visible');
    };

    const hideTooltip = () => {
      tooltip.classList.remove('visible');
    };

    grid.weeks.forEach((week, wIdx) => {
      week.forEach((day) => {
        if (!day.inRange) return;
        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('class', 'wh-cell');
        rect.setAttribute('x', String(leftPad + wIdx * step));
        rect.setAttribute('y', String(topPad + day.dow * step));
        rect.setAttribute('width', String(cellSize));
        rect.setAttribute('height', String(cellSize));
        rect.setAttribute('rx', '2.5');
        rect.setAttribute('ry', '2.5');
        rect.setAttribute('fill', colors[Math.max(0, Math.min(4, day.level))]);
        rect.setAttribute('tabindex', '0');

        const ariaSummary = day.metrics
          ? `${formatHumanDate(day.iso, lang)}: ${formatMinutesReadable(day.metrics.minutes, lang)}${day.metrics.km > 0 ? `, ${formatNumber(day.metrics.km, 1, lang)} km` : ''}`
          : `${formatHumanDate(day.iso, lang)}: ${t.noWorkout}`;
        rect.setAttribute('aria-label', ariaSummary);

        rect.addEventListener('mouseenter', () => showTooltip(rect, day));
        rect.addEventListener('focus', () => showTooltip(rect, day));
        rect.addEventListener('mouseleave', hideTooltip);
        rect.addEventListener('blur', hideTooltip);
        rect.addEventListener('click', () => showTooltip(rect, day));

        svg.appendChild(rect);
      });
    });

    scrollWrap.appendChild(svg);
    card.appendChild(scrollWrap);

    const footer = document.createElement('div');
    footer.className = 'wh-footer';

    const metaWrap = document.createElement('div');
    metaWrap.className = 'wh-meta';
    if (dataset.updatedAt) {
      const upd = document.createElement('span');
      upd.textContent = `${t.updatedLabel} ${formatHumanDate(dataset.updatedAt, lang)}`;
      metaWrap.appendChild(upd);
    }
    const credit = document.createElement('a');
    credit.className = 'wh-link';
    credit.href = 'https://github.com/luthiano/workout-heatmap';
    credit.target = '_blank';
    credit.rel = 'noopener';
    credit.textContent = 'workout-heatmap';
    metaWrap.appendChild(credit);
    footer.appendChild(metaWrap);

    const legend = document.createElement('div');
    legend.className = 'wh-legend';
    const lessSpan = document.createElement('span');
    lessSpan.textContent = t.less;
    legend.appendChild(lessSpan);

    colors.forEach((hex) => {
      const sw = document.createElement('span');
      sw.className = 'wh-legend-swatch';
      sw.style.background = hex;
      legend.appendChild(sw);
    });

    const moreSpan = document.createElement('span');
    moreSpan.textContent = t.more;
    legend.appendChild(moreSpan);

    footer.appendChild(legend);
    card.appendChild(footer);
    card.appendChild(tooltip);
    this._root.appendChild(card);
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('workout-heatmap')) {
  customElements.define('workout-heatmap', WorkoutHeatmapElement);
}
