# Self-hosted Strava Adapter (GitHub Actions)

Runs inside **your own GitHub repository** (1 athlete per personal Strava API app) to generate an anonymized `workouts.json` and Light/Dark `heatmap.svg` cards daily, with zero third-party backend.

## Setup (3 minutes)

1. Create a personal Strava API application at `strava.com/settings/api` and obtain a `refresh_token` with `activity:read_all` (or `activity:read`) scope.
2. Add three Repository Secrets in your GitHub repo (`Settings > Secrets and variables > Actions`):
   - `STRAVA_CLIENT_ID`
   - `STRAVA_CLIENT_SECRET`
   - `STRAVA_REFRESH_TOKEN`
3. Copy [`workflow-example.yml`](./workflow-example.yml) to `.github/workflows/update-heatmap.yml` and trigger it via **Actions > Run workflow**.
4. Embed the generated Light/Dark SVGs in your GitHub Profile `README.md`, or point `<workout-heatmap src="https://raw.githubusercontent.com/<user>/<repo>/main/data/workouts.json">` to your generated file.

> Strava® is a registered trademark of Strava, Inc. Independent community integration; review Strava's API Agreement before publishing public widgets.
