# Adaptador `fit2cal` -> GitHub Gist (`workouts.json`)

Este adaptador alimenta um **GitHub Gist público** com o seu `workouts.json` anônimo diretamente a partir dos treinos já sincronizados na sua conta Google pelo **[fit2cal](https://github.com/luthiano/fit2cal)** (arquivos `.fit` do Google Drive + histórico opcional importado do Strava CSV).

## Segurança e privacidade por arquitetura

- **Filtro estrito por metadado:** o script lê apenas eventos do Google Calendar que possuem `extendedProperties.private` gravados pelo `fit2cal` (`fit2calVersion`, `fitFileId` ou `fit2calSource`). Nenhum compromisso pessoal da sua agenda é lido ou exportado.
- **Zero dados sensíveis publicados:** apenas data (`YYYY-MM-DD`), modalidade, minutos ativos e distância em km. Sem horários exatos, sem coordenadas GPS, sem endereço/bairro e sem frequência cardíaca.
- **Token com privilégio mínimo:** use um **GitHub Personal Access Token** com permissão restrita exclusivamente a `Gists` (salvo via `PropertiesService`, nunca hardcoded).

## Passo a passo (3 minutos)

1. No seu projeto `fit2cal` no [Google Apps Script](https://script.google.com), crie um arquivo `ExportHeatmapGist.gs` com o conteúdo de [`extras/ExportHeatmapGist.gs`](https://github.com/luthiano/fit2cal/blob/main/extras/ExportHeatmapGist.gs).
2. Crie um **Personal Access Token** no GitHub com permissão apenas para **Gists (Read and write)**.
3. Em *Configurações do projeto > Propriedades do script*, adicione `HEATMAP_GITHUB_TOKEN`.
4. Execute **`previewHeatmapExport()`** para conferir no Log a contagem de treinos vs. eventos pessoais ignorados.
5. Execute **`exportHeatmapToGist()`**: na 1ª execução (com `GIST_ID: ''`), ele cria o Gist público `workouts.json` e imprime o `GIST_ID` e a **URL raw estável**.
6. Cole o `GIST_ID` em `HEATMAP_EXPORT_CONFIG.GIST_ID` e execute **`setupHeatmapDailyTrigger()`** uma vez para atualização diária automática.
