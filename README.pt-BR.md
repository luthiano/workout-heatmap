<p align="right">
  <sub><a href="./README.md">English</a> · <b>Português (Brasil)</b></sub>
</p>

<div align="center">

# Workout Heatmap

**Exiba sua consistência de treinos ao lado dos seus commits.**  
GitHub Action, Web Component (`<workout-heatmap>`), incorporação via `iframe` e gerador de SVG estático — 100% open-source (MIT), sem dependências e com privacidade por arquitetura.

<p>
  <a href="https://github.com/marketplace/actions/workout-heatmap"><img src="https://img.shields.io/github/v/release/luthiano/workout-heatmap?label=GitHub%20Marketplace&logo=githubactions&logoColor=white&color=2088FF" alt="GitHub Marketplace" /></a>
  <a href="https://github.com/luthiano/workout-heatmap/actions/workflows/ci.yml"><img src="https://github.com/luthiano/workout-heatmap/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://luthiano.com/workout-heatmap/"><img src="https://img.shields.io/badge/Demo_ao_Vivo-009aab?style=flat&logo=googlechrome&logoColor=white" alt="Demo ao Vivo" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/Licen%C3%A7a-MIT-blue.svg" alt="Licença MIT" /></a>
  <img src="https://img.shields.io/badge/Depend%C3%AAncias-0-brightgreen" alt="Zero Dependências" />
  <img src="https://img.shields.io/badge/Runtime-Node_24-339933?logo=node.js&logoColor=white" alt="Node 24" />
</p>

<a href="https://luthiano.com/workout-heatmap/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/preview-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/preview-light.svg" />
    <img alt="Prévia do Workout Heatmap (Claro e Escuro)" src="./assets/preview-light.svg" width="100%" />
  </picture>
</a>

<sub>Configurador interativo: <a href="https://luthiano.com/workout-heatmap/"><b>luthiano.com/workout-heatmap</b></a> · Exemplo real em produção: <a href="https://github.com/luthiano"><b>@luthiano</b></a></sub>

</div>

---

## Principais diferenciais

- **Privacidade por arquitetura:** publica **apenas agregados diários anonimizados** (`YYYY-MM-DD`, minutos ativos, distância em km e modalidade). Nunca expõe rotas GPS, endereço/bairro, frequência cardíaca ou horários exatos da sua rotina.
- **Zero backend e zero dependências:** roda diretamente no GitHub Actions (`node24`) ou no navegador em HTML/JS puro, sem servidor de terceiros e sem pacotes `npm`.
- **Justo para qualquer modalidade:** intensidade por **minutos ativos** (equilibrado entre corrida, ciclismo, musculação, ioga, natação e funcional), **distância (`km`)** ou **quantidade de treinos**.
- **Modo Claro e Escuro automático:** gera SVGs pareados (claro/escuro) para o `README.md` do perfil no GitHub, além de Web Component (`<workout-heatmap>`) e `embed.html` para sites pessoais e Notion.
- **4 paletas e bilíngue:** `teal`, `green`, `orange` e `blue`, em Português (`pt-BR`) ou Inglês (`en`).

---

## Início rápido: GitHub Action (Perfil do GitHub)

### Opção A — A partir de uma URL JSON / GitHub Gist pública

Ideal para quem exporta totais anonimizados via [`fit2cal`](https://github.com/luthiano/fit2cal) (arquivos `.fit` do Google Drive/Calendar), script próprio ou `workouts.json` hospedado.

Crie `.github/workflows/update-workout-heatmap.yml` no repositório do seu perfil (`<usuario>/<usuario>`):

```yaml
name: Atualizar Workout Heatmap

on:
  schedule:
    - cron: '30 7 * * *' # Diário
  workflow_dispatch:

permissions:
  contents: write

jobs:
  update-heatmap:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - name: Gerar SVGs Claro e Escuro do Workout Heatmap
        uses: luthiano/workout-heatmap@v1
        with:
          source: ${{ vars.WORKOUT_JSON_URL }} # Ou use "demo" para testar na hora
          output-light: assets/workout-heatmap-light.svg
          output-dark: assets/workout-heatmap-dark.svg
          palette: teal
          lang: pt-BR
          totals: 'true'

      - name: Commitar SVGs atualizados se houver mudança
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add assets/workout-heatmap-light.svg assets/workout-heatmap-dark.svg
          git diff --cached --quiet || git commit -m "chore: update workout heatmap"
          git push
```

### Opção B — Strava API auto-hospedado (sem servidor de terceiros)

Roda integralmente no seu próprio repositório com as credenciais do seu app pessoal do Strava (`Settings > Secrets and variables > Actions`):

```yaml
      - name: Buscar treinos anonimizados do Strava e gerar SVGs
        uses: luthiano/workout-heatmap@v1
        with:
          strava-client-id: ${{ secrets.STRAVA_CLIENT_ID }}
          strava-client-secret: ${{ secrets.STRAVA_CLIENT_SECRET }}
          strava-refresh-token: ${{ secrets.STRAVA_REFRESH_TOKEN }}
          output-json: data/workouts.json
          output-light: assets/workout-heatmap-light.svg
          output-dark: assets/workout-heatmap-dark.svg
          palette: teal
          lang: pt-BR
```

Veja o passo a passo completo em [`adapters/strava-github-action/README.md`](./adapters/strava-github-action/README.md).

### Exibir no `README.md` do seu perfil do GitHub

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/workout-heatmap-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/workout-heatmap-light.svg" />
  <img alt="Mapa de Consistência de Treinos" src="./assets/workout-heatmap-light.svg" width="100%" />
</picture>
```

---

## Referência da GitHub Action

### Inputs

| Input | Padrão | Descrição |
| :--- | :--- | :--- |
| `source` | `""` | Caminho local ou URL HTTPS do `workouts.json` (ex.: GitHub Gist raw). Passe `demo` para usar os dados sintéticos de exemplo. Opcional ao informar credenciais do Strava. |
| `strava-client-id` | `""` | Client ID opcional do seu app pessoal na API do Strava. |
| `strava-client-secret` | `""` | Client Secret opcional do Strava (use sempre `secrets.*`). |
| `strava-refresh-token` | `""` | Refresh Token OAuth do Strava com escopo `activity:read` ou `activity:read_all`. |
| `strava-lookback-days` | `730` | Quantidade de dias retroativos a buscar no Strava (mínimo `30`). |
| `output-json` | `""` | Caminho opcional para salvar o `workouts.json` anonimizado (ex.: `data/workouts.json`). |
| `output-light` | `assets/workout-heatmap-light.svg` | Caminho de saída do SVG claro. Passe `none` para não gerar. |
| `output-dark` | `assets/workout-heatmap-dark.svg` | Caminho de saída do SVG escuro. Passe `none` para não gerar. |
| `palette` | `teal` | Paleta de cores: `teal`, `green`, `orange` ou `blue`. |
| `lang` | `en` | Idioma do card: `en` ou `pt-BR`. |
| `metric` | `minutes` | Critério da intensidade: `minutes`, `km` ou `count`. |
| `sport` | `all` | Filtro de modalidade: `all`, `run`, `strength`, `ride`, `swim`, `walk`, `hike`, `yoga`, `hiit`, `row`, `other`. |
| `year` | `rolling` | Período: `rolling` (últimos 12 meses) ou ano fechado com 4 dígitos (ex.: `2026`). |
| `totals` | `true` | Exibir cards de resumo anual (`Dias ativos`, `Horas`, `Distância`, `Maior sequência`): `true` ou `false`. |
| `title` | `""` | Título customizado opcional para o card SVG. |
| `summary` | `true` | Gravar tabela de resumo no Job Summary do GitHub Actions: `true` ou `false`. |

### Outputs

| Output | Descrição |
| :--- | :--- |
| `light-svg` | Caminho do SVG claro gerado (vazio se ignorado). |
| `dark-svg` | Caminho do SVG escuro gerado (vazio se ignorado). |
| `json-path` | Caminho do `workouts.json` salvo (vazio se não gravado). |
| `active-days` | Total de dias ativos no período. |
| `total-workouts` | Total de sessões de treino no período. |
| `total-hours` | Total de horas ativas no período. |
| `total-km` | Distância acumulada em quilômetros no período. |
| `longest-streak` | Maior sequência de dias consecutivos ativos. |

---

## Como incorporar no seu site, blog ou Notion

### 1. Web Component nativo (`<workout-heatmap>`)

```html
<script type="module" src="https://luthiano.com/workout-heatmap/workout-heatmap.js"></script>

<workout-heatmap
  src="https://gist.githubusercontent.com/SEU_USUARIO/SEU_GIST_ID/raw/workouts.json"
  palette="teal"
  metric="minutes"
  theme="auto"
  lang="pt-BR"
  show-totals="true"
  show-controls="true"
></workout-heatmap>
```

### 2. `iframe` (Notion, WordPress restrito, Substack)

```html
<iframe
  src="https://luthiano.com/workout-heatmap/embed.html?src=URL_DO_JSON&palette=teal&lang=pt-BR&totals=true"
  title="Workout Heatmap"
  style="width:100%;max-width:860px;height:340px;border:0;"
  loading="lazy"
></iframe>
```

### 3. Conversor CSV local (sem conta)

Abra a [página demonstrativa](https://luthiano.com/workout-heatmap/) e carregue seu `activities.csv` do Strava para gerar e baixar o `workouts.json` **100% localmente no navegador**.

---

## Contrato de dados (`workouts.json` v1)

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

---

## Adaptadores e desenvolvimento local

- **Google Drive / Calendar via `fit2cal`:** veja [`adapters/fit2cal-gist/README.md`](./adapters/fit2cal-gist/README.md).
- **Strava via GitHub Actions:** veja [`adapters/strava-github-action/README.md`](./adapters/strava-github-action/README.md).
- **Testes automatizados (Node 24):** `npm test`
- **Execução local da demo:** `python3 -m http.server 8766`

---

## Licença e aviso de independência

Distribuído sob a licença [MIT](./LICENSE).

> **Aviso de independência:** projeto pessoal independente de [Luthiano Vasconcelos](https://luthiano.com/), sem afiliação ou endosso de GitHub, Google LLC ou Strava, Inc.
