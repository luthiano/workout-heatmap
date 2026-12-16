# workout-heatmap

Widget open-source (MIT), 100% estático e sem dependências inspirado no calendário de contribuições do GitHub para exibir sua **consistência anual de treinos** em sites pessoais (como `luthiano.com`), blogs, Notion ou README do GitHub.

> **English summary:** Zero-dependency, privacy-first GitHub-style workout consistency heatmap Web Component (`<workout-heatmap>`), iframe wrapper (`embed.html`), and static SVG generator. Powered by a minimal anonymized `workouts.json` file (via **fit2cal** + GitHub Gist, self-hosted **Strava GitHub Action**, or local CSV). Zero backend, MIT licensed.

URL de demonstração (GitHub Pages): `https://luthiano.com/workout-heatmap/`

> **Aviso de independência:** projeto pessoal independente de Luthiano Vasconcelos, sem vínculo institucional com o TRE-CE e sem afiliação ou endosso de GitHub, Google LLC ou Strava, Inc.

---

## Principais recursos

- **Web Component nativo (`<workout-heatmap>`):** Shadow DOM isolado, responsivo, tema claro/escuro automático, bilíngue (`PT-BR` / `EN`) e 4 paletas (`teal`, `green`, `orange`, `blue`).
- **Grade de consistência por minutos e modalidade:** intensidade por minutos ativos (justo tanto para corrida/ciclismo quanto para musculação/ioga), distância (`km`) ou quantidade de treinos, com **filtros clicáveis por modalidade** e seletor de período (`Últimos 12 meses` ou ano específico).
- **Totais anuais opcionais (`show-totals`):** exibe **dias ativos**, **horas totais**, **distância (km)** e **maior sequência (dias)**, configurável por atributo HTML e alternável no cabeçalho do widget.
- **3 formatos de entrega no mesmo repositório:** Web Component (`workout-heatmap.js`), `iframe` (`embed.html`) e gerador de `heatmap.svg` estático (com suporte a tema claro/escuro e URL remota) para `README.md` do GitHub.
- **Privacidade por arquitetura:** publica apenas agregados diários (`YYYY-MM-DD`, minutos, km, modalidade). Nunca expõe coordenadas GPS, bairro/endereço, frequência cardíaca ou horários exatos da rotina.

---

## Como incorporar no seu site

### 1. Web Component (recomendado para sites estáticos)

```html
<script type="module" src="https://luthiano.com/workout-heatmap/workout-heatmap.js"></script>

<workout-heatmap
  src="https://gist.githubusercontent.com/SEU_USUARIO/SEU_GIST_ID/raw/workouts.json"
  palette="teal"
  metric="minutes"
  theme="auto"
  show-totals="true"
  show-controls="true"
></workout-heatmap>
```

### 2. `iframe` (Notion, WordPress restrito, Substack)

```html
<iframe
  src="https://luthiano.com/workout-heatmap/embed.html?src=URL_DO_JSON&palette=teal&totals=true"
  title="Workout Heatmap"
  style="width:100%;max-width:860px;height:340px;border:0;"
  loading="lazy"
></iframe>
```

### 3. GitHub Profile README (SVG estático auto-atualizado com suporte Dark/Light)

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/workout-heatmap-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/workout-heatmap-light.svg" />
  <img alt="Workout Consistency Heatmap" src="./assets/workout-heatmap-light.svg" />
</picture>
```

Veja um exemplo real em produção em [`luthiano/luthiano`](https://github.com/luthiano/luthiano).

### Atributos suportados

| Atributo | Valores | Padrão | Descrição |
| :--- | :--- | :--- | :--- |
| `src` | URL HTTPS | — | Endereço público do `workouts.json` (ex.: GitHub Gist raw) |
| `palette` | `teal`, `green`, `orange`, `blue` | `teal` | Paleta da grade de intensidade |
| `metric` | `minutes`, `km`, `count` | `minutes` | Critério da escala de cores |
| `theme` | `auto`, `light`, `dark` | `auto` | Tema visual do card |
| `lang` | `auto`, `pt-BR`, `en` | `auto` | Idioma dos rótulos e tooltips |
| `year` | `rolling`, `2026`, `2025`, ... | `rolling` | Período inicial (últimos 12 meses ou ano fechado) |
| `sport` | `all`, `run`, `strength`, `ride`, `swim`, `walk`, `hike`, `yoga`, `hiit`, `row`, `other` | `all` | Filtro inicial de modalidade |
| `show-totals` | `true`, `false` | `true` | Exibe ou oculta o resumo anual (dias ativos, horas, km, sequência) |
| `show-controls` | `true`, `false` | `true` | Exibe ou oculta seletores de período, modalidades e botão de totais |
| `title` | Texto livre | Localizado | Título customizado do card |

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

- O campo `byType` é opcional; quando presente, os filtros por modalidade recalculam com exatidão os minutos e km daquela modalidade em dias com mais de um treino.

---

## Adaptadores de atualização automática

- **Google Drive / Calendar via `fit2cal` (recomendado):** veja [`adapters/fit2cal-gist/README.md`](adapters/fit2cal-gist/README.md) e o módulo `extras/ExportHeatmapGist.gs` no repositório [`luthiano/fit2cal`](https://github.com/luthiano/fit2cal).
- **Strava via GitHub Actions (*self-hosted*):** veja [`adapters/strava-github-action/README.md`](adapters/strava-github-action/README.md).
- **SVG estático para README do GitHub:** `node adapters/svg-badge/generate-svg.mjs https://.../workouts.json heatmap.svg --theme=dark --palette=teal --lang=en`.
- **CSV local (zero conta):** abra a página demonstrativa (`index.html`) e carregue seu `activities.csv` do Strava para gerar e baixar o `workouts.json` 100% localmente.

## Execução local

```bash
python3 -m http.server 8766
```

Abra `http://localhost:8766/`.

## Licença

[MIT](LICENSE)
