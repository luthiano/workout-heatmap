<p align="right">
  <sub><b>English</b> · <a href="./README.pt-BR.md">Português (Brasil)</a></sub>
</p>

<div align="center">

# Workout Heatmap

**Show your training consistency alongside your code.**  
A zero-dependency, privacy-first GitHub Action, Web Component (`<workout-heatmap>`), iframe embed, and static SVG generator that turns anonymized daily workouts into a GitHub-style contribution graph.

<p>
  <a href="https://github.com/marketplace/actions/workout-heatmap"><img src="https://img.shields.io/github/v/release/luthiano/workout-heatmap?label=GitHub%20Marketplace&logo=githubactions&logoColor=white&color=2088FF" alt="GitHub Marketplace" /></a>
  <a href="https://github.com/luthiano/workout-heatmap/actions/workflows/ci.yml"><img src="https://github.com/luthiano/workout-heatmap/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://luthiano.com/workout-heatmap/"><img src="https://img.shields.io/badge/Live_Demo-009aab?style=flat&logo=googlechrome&logoColor=white" alt="Live Demo" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/Dependencies-0-brightgreen" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Runtime-Node_24-339933?logo=node.js&logoColor=white" alt="Node 24" />
</p>

<a href="https://luthiano.com/workout-heatmap/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/preview-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/preview-light.svg" />
    <img alt="Workout Heatmap Preview (Light & Dark)" src="./assets/preview-light.svg" width="100%" />
  </picture>
</a>

<sub>Live interactive configurator: <a href="https://luthiano.com/workout-heatmap/"><b>luthiano.com/workout-heatmap</b></a> · Live GitHub Profile example: <a href="https://github.com/luthiano"><b>@luthiano</b></a></sub>

</div>

---

## Why Workout Heatmap?

- **Privacy by architecture:** Publishes **only anonymized daily totals** (`YYYY-MM-DD`, active minutes, distance, and sport type). Never exposes GPS routes, home neighborhoods, heart-rate biometrics, or exact daily schedules.
- **Zero backend, zero dependencies:** Runs directly on GitHub Actions (`node24`) or in the browser with vanilla HTML/JS. No external SaaS server, no API key shared with third parties, and zero `npm` packages.
- **Built for every sport:** Color intensity works by **active minutes** (fair across running, cycling, strength training, yoga, swimming, and HIIT), **distance (`km`)**, or **session count**.
- **Automatic Light & Dark mode:** Generates paired Light/Dark SVGs for GitHub Profile READMEs, plus an interactive `<workout-heatmap>` Web Component and `embed.html` iframe for websites and Notion.
- **4 color palettes & bilingual UI:** Choose between `teal`, `green`, `orange`, and `blue`, in English (`en`) or Portuguese (`pt-BR`).

---

## Quick Start: GitHub Action (GitHub Profile README)

### Option A — From a public JSON / GitHub Gist URL

Ideal if you export anonymized totals from [`fit2cal`](https://github.com/luthiano/fit2cal) (Garmin, Polar, Coros, Wahoo `.fit` files via Google Drive/Calendar), a custom script, or a hosted `workouts.json`.

Create `.github/workflows/update-workout-heatmap.yml` in your `<username>/<username>` profile repository:

```yaml
name: Update Workout Heatmap

on:
  schedule:
    - cron: '30 7 * * *' # Daily
  workflow_dispatch:

permissions:
  contents: write

jobs:
  update-heatmap:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - name: Generate Light & Dark Workout Heatmap SVGs
        uses: luthiano/workout-heatmap@v1
        with:
          source: ${{ vars.WORKOUT_JSON_URL }} # Or pass "demo" to try instantly
          output-light: assets/workout-heatmap-light.svg
          output-dark: assets/workout-heatmap-dark.svg
          palette: teal
          lang: en
          totals: 'true'

      - name: Commit updated SVGs if changed
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add assets/workout-heatmap-light.svg assets/workout-heatmap-dark.svg
          git diff --cached --quiet || git commit -m "chore: update workout heatmap"
          git push
```

### Option B — Self-Hosted Strava API (Zero Third-Party Server)

Runs entirely inside your own repository with your personal Strava API credentials (`Settings > Secrets and variables > Actions`):

```yaml
      - name: Fetch anonymized Strava workouts & generate SVGs
        uses: luthiano/workout-heatmap@v1
        with:
          strava-client-id: ${{ secrets.STRAVA_CLIENT_ID }}
          strava-client-secret: ${{ secrets.STRAVA_CLIENT_SECRET }}
          strava-refresh-token: ${{ secrets.STRAVA_REFRESH_TOKEN }}
          output-json: data/workouts.json
          output-light: assets/workout-heatmap-light.svg
          output-dark: assets/workout-heatmap-dark.svg
          palette: green
          lang: en
```

See [`adapters/strava-github-action/README.md`](./adapters/strava-github-action/README.md) for the 3-minute Strava setup guide.

### Embed in your GitHub Profile `README.md`

GitHub automatically switches between Light and Dark SVGs using the standard `<picture>` tag:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/workout-heatmap-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/workout-heatmap-light.svg" />
  <img alt="Workout Heatmap" src="./assets/workout-heatmap-light.svg" width="100%" />
</picture>
```

> **Want to test in 30 seconds?** Set `source: demo` in the workflow above to render the built-in synthetic dataset before connecting your own data.

---

## GitHub Action Reference

### Inputs

| Input | Default | Description |
| :--- | :--- | :--- |
| `source` | `""` | Local file path or HTTPS URL to `workouts.json` (e.g., GitHub Gist raw URL). Pass `demo` to use the bundled synthetic dataset. Optional when Strava credentials are provided. |
| `strava-client-id` | `""` | Optional personal Strava API Client ID. |
| `strava-client-secret` | `""` | Optional personal Strava API Client Secret (always pass via `secrets.*`). |
| `strava-refresh-token` | `""` | Optional Strava OAuth Refresh Token with `activity:read` or `activity:read_all` scope. |
| `strava-lookback-days` | `730` | Number of past days to fetch from Strava (minimum `30`). |
| `output-json` | `""` | Optional path to write the anonymized `workouts.json` file (e.g., `data/workouts.json`). |
| `output-light` | `assets/workout-heatmap-light.svg` | Output path for the light-theme SVG. Pass `none` to skip. |
| `output-dark` | `assets/workout-heatmap-dark.svg` | Output path for the dark-theme SVG. Pass `none` to skip. |
| `palette` | `teal` | Grid color palette: `teal`, `green`, `orange`, or `blue`. |
| `lang` | `en` | Card language: `en` or `pt-BR`. |
| `metric` | `minutes` | Intensity scale metric: `minutes`, `km`, or `count`. |
| `sport` | `all` | Filter by sport: `all`, `run`, `strength`, `ride`, `swim`, `walk`, `hike`, `yoga`, `hiit`, `row`, `other`. |
| `year` | `rolling` | Period: `rolling` (last 12 months) or a 4-digit year (e.g., `2026`). |
| `totals` | `true` | Show annual summary cards (`Active Days`, `Hours`, `Distance`, `Longest Streak`): `true` or `false`. |
| `title` | `""` | Optional custom card title (defaults to a localized title). |
| `summary` | `true` | Append a compact Markdown summary table to the GitHub Actions job summary: `true` or `false`. |

### Outputs

| Output | Description |
| :--- | :--- |
| `light-svg` | Path to the generated light-theme SVG (empty if skipped). |
| `dark-svg` | Path to the generated dark-theme SVG (empty if skipped). |
| `json-path` | Path to the saved `workouts.json` file (empty if not written). |
| `active-days` | Active workout days in the selected period. |
| `total-workouts` | Total workout sessions in the selected period. |
| `total-hours` | Total active hours in the selected period. |
| `total-km` | Total distance in kilometers in the selected period. |
| `longest-streak` | Longest consecutive active-day streak in the selected period. |

---

## Use on Your Website, Blog, or Notion

### 1. Native Web Component (`<workout-heatmap>`)

Drop two tags into any static site, portfolio, or blog — isolated Shadow DOM, interactive tooltips, clickable sport filters, and year selector:

```html
<script type="module" src="https://luthiano.com/workout-heatmap/workout-heatmap.js"></script>

<workout-heatmap
  src="https://gist.githubusercontent.com/YOUR_USER/YOUR_GIST_ID/raw/workouts.json"
  palette="teal"
  metric="minutes"
  theme="auto"
  lang="en"
  show-totals="true"
  show-controls="true"
></workout-heatmap>
```

### 2. Iframe Embed (Notion, Substack, WordPress)

```html
<iframe
  src="https://luthiano.com/workout-heatmap/embed.html?src=YOUR_JSON_URL&palette=teal&lang=en&totals=true"
  title="Workout Heatmap"
  style="width:100%;max-width:860px;height:340px;border:0;"
  loading="lazy"
></iframe>
```

### 3. Zero-Account Local CSV Converter

Open the [interactive demo](https://luthiano.com/workout-heatmap/) and drag your Strava `activities.csv` export into the page. It converts and anonymizes your workouts **100% locally in your browser** (zero uploads) and downloads a ready-to-host `workouts.json`.

### Web Component Attributes

| Attribute | Values | Default | Description |
| :--- | :--- | :--- | :--- |
| `src` | HTTPS URL | — | Public URL of your `workouts.json` (e.g., GitHub Gist raw URL) |
| `palette` | `teal`, `green`, `orange`, `blue` | `teal` | Heatmap color palette |
| `metric` | `minutes`, `km`, `count` | `minutes` | Color intensity metric |
| `theme` | `auto`, `light`, `dark` | `auto` | Card visual theme |
| `lang` | `auto`, `en`, `pt-BR` | `auto` | Labels and tooltips language |
| `year` | `rolling`, `2026`, `2025`, ... | `rolling` | Initial period (`rolling` = last 12 months) |
| `sport` | `all`, `run`, `strength`, `ride`, `swim`, `walk`, `hike`, `yoga`, `hiit`, `row`, `other` | `all` | Initial sport filter |
| `show-totals` | `true`, `false` | `true` | Toggle summary cards (active days, hours, km, streak) |
| `show-controls` | `true`, `false` | `true` | Toggle period selector, sport pills, and totals button |
| `title` | Free text | Localized | Custom card heading |

---

## Supported Data Sources

| Data Source | Automation | Best For | Guide |
| :--- | :--- | :--- | :--- |
| **`fit2cal` + GitHub Gist** | Daily (Apps Script) | Garmin, Polar, Coros, Wahoo `.fit` files in Google Drive | [`adapters/fit2cal-gist/README.md`](./adapters/fit2cal-gist/README.md) |
| **Strava API (GitHub Action)** | Daily (GitHub Actions) | Strava athletes wanting a self-hosted zero-backend workflow | [`adapters/strava-github-action/README.md`](./adapters/strava-github-action/README.md) |
| **Strava CSV (`activities.csv`)** | Manual (in browser) | Instant local conversion with zero accounts or tokens | [Live Demo](https://luthiano.com/workout-heatmap/) |
| **Custom `workouts.json` v1** | Any script or CI | Apple Health, Garmin Connect, Intervals.icu, or custom pipelines | Schema below |

---

## Data Contract (`workouts.json` v1)

```json
{
  "version": 1,
  "source": "fit2cal",
  "timezone": "America/Fortaleza",
  "updatedAt": "2026-12-16",
  "days": {
    "2026-12-15": {
      "count": 2,
      "minutes": 97,
      "km": 8.2,
      "types": ["run", "strength"],
      "byType": {
        "run": { "count": 1, "minutes": 47, "km": 8.2 },
        "strength": { "count": 1, "minutes": 50, "km": 0 }
      }
    }
  }
}
```

- `byType` is optional; when present, sport filters accurately recalculate per-sport minutes and distance on multi-workout days.

---

## Local Development & CLI Usage

```bash
# Run the built-in Node 24 test suite (zero dependencies)
npm test

# Generate a static SVG directly via CLI
node adapters/svg-badge/generate-svg.mjs demo-data.json heatmap.svg --theme=dark --palette=teal --lang=en

# Preview the interactive demo locally
python3 -m http.server 8766
```

---

## License & Notice

Licensed under the [MIT License](./LICENSE).

> **Independence notice:** Independent personal open-source project by [Luthiano Vasconcelos](https://luthiano.com/), not affiliated with or endorsed by GitHub, Google LLC, or Strava, Inc.
