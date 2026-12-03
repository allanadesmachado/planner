# Planner

Um planner pessoal completo, com a interface toda em português: calendário, tarefas, projetos, áreas da vida, metas e notas, tudo conectado. Inspirado no Apple Calendar, Things 3 e Notion, com estética minimalista e editorial.

## Usar online

O app está publicado no GitHub Pages: **https://allanadesmachado.github.io/planner/**. Nessa versão os dados ficam salvos no navegador (localStorage). Use **Configurações › Copiar backup** para levar seus dados para outro lugar.

## Como rodar

Requer **Node.js 22.5 ou mais recente** (o banco usa o SQLite embutido no Node, sem dependências nativas).

```bash
npm install
npm run dev        # front-end em http://localhost:5173 + API em http://localhost:3001
```

Para produção (um único servidor serve a API e o app compilado):

```bash
npm start          # compila e abre em http://localhost:3001
```

`npm run build` grava a versão compilada na raiz do repositório (`index.html` + `assets/` + `planos/`; os arquivos antigos de `assets/` ficam para quem ainda tem a página anterior em cache), que é o que o GitHub Pages publica a partir de **main / root**. Depois de mudar o código, rode o build e faça commit desses arquivos.

Testes do banco de dados:

```bash
npm test
```

### Variáveis de ambiente

| Variável     | Padrão               | Uso                                  |
|--------------|----------------------|--------------------------------------|
| `PORT`       | `3001`               | Porta do servidor                    |
| `PLANNER_DB` | `data/planner.db`    | Caminho do arquivo SQLite            |
| `VITE_API_URL` | `/api`             | URL da API, se ela estiver em outro domínio |

## Persistência

- Cada alteração é salva na hora no navegador (localStorage), então o app abre instantaneamente e funciona offline.
- Quando o servidor está rodando, as alterações também vão para o banco **SQLite** (`data/planner.db`). Ao abrir o app, a cópia mais recente vence, então os dados acompanham você entre dispositivos.
- Se o app for hospedado como site estático (sem servidor), ele continua funcionando só com o armazenamento do navegador.
- Em **Configurações** dá para copiar um backup em JSON, importar um arquivo (somando ao que já existe ou substituindo tudo), apagar tudo ou recomeçar só com as áreas padrão.

### Banco de dados

Cada entidade tem sua tabela (`areas`, `projects`, `tasks`, `events`, `goals`, `notes`, `inbox`, `task_goals`, `planning`). As colunas de relacionamento (`area_id`, `project_id`, `event_id`…) são chaves estrangeiras reais; links quebrados são limpos antes de gravar, então o banco nunca fica inconsistente. O objeto completo fica na coluna `data` (JSON), o que permite novos campos sem migração.

### API

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/health` | Status |
| `GET` | `/api/state` | Planner completo `{ rev, state }` |
| `PUT` | `/api/state` | Salva `{ rev, state }` (responde `409` com a cópia atual se a do servidor for mais nova) |
| `GET` | `/api/:coleção` | Lista com filtros: `areaId`, `projectId`, `goalId`, `status`, `date`, `from`, `to`, `scope`, `period` |
| `GET` | `/api/:coleção/:id` | Um item |

Coleções: `areas`, `projects`, `tasks`, `events`, `goals`, `notes`, `inbox`.

## Funcionalidades

- **Barra lateral** fixa e recolhível: Geral (Hoje, Entrada, Calendário, Tarefas, Notas), Planejamento (Diário, Semanal, Mensal, Anual, Revisão semanal), Metas (Visão geral, Semanais, Mensais, Anuais, Vida em resumo), Minha Vida (áreas personalizáveis), Projetos (Todos, Ativos, Concluídos), Configurações, Aparência e Perfil.
- **Calendário** com visões diária, semanal, mensal e anual; indicador da hora atual; criar evento clicando num horário vazio; arrastar, mover entre dias e redimensionar eventos; feriados do Brasil.
- **Eventos** com título, descrição, data, horário, cor, área, projeto, local, prioridade, recorrência e lembretes, num modal no estilo iOS com animação spring.
- **Tarefas** com status, prioridade, vencimento, data e horário programados, duração, projeto, área, metas, tags, subtarefas, notas e recorrência. Visões Entrada, Hoje, Próximas, Atrasadas, Concluídas, por projeto e por área. Arraste uma tarefa sem data para o calendário e ela vira um bloco de horário ligado à tarefa original.
- **Projetos** com página própria (Overview, Tasks, Calendar, Notes), progresso automático, marcos, checklist e links.
- **Áreas** com overview de projetos, tarefas, eventos e metas.
- **Metas** por porcentagem, número, checklist ou concluído/não concluído, com progresso automático pelas tarefas vinculadas.
- **Planejamento**: Hoje (saudação, timeline, três prioridades, progresso do dia), Semanal (foco, prioridades, reflexão), Mensal e Anual (12 meses, planejamento trimestral).
- **Revisão semanal** guiada: limpar atrasadas, revisar a semana, esvaziar a inbox, checar metas, refletir e planejar a próxima semana.
- **Vida em resumo**: progresso de cada área da vida num só lugar.
- **Adicionar** global (tecla `N`), **busca** global com filtros (`/` ou `K`), **Modo Foco** com timer (`F`), menus de contexto, toasts com desfazer e estados vazios.

## Estrutura

```
server/            API HTTP + SQLite (sem frameworks)
src/
  index.html       página de entrada do Vite (desenvolvimento)
  core/            utilidades, ícones, constantes (paleta)
  data/            estado, sincronização, API, recorrência, relacionamentos, progresso
  ui/              overlays (modais, menus, toasts), motor de formulários, busca
  views/           cada página (today, calendar, tasks, projects, goals, reset, glance…)
  app/             shell e roteador, ações, eventos globais, notificações
  styles/app.css   tema (paleta e tipografia)
tests/             testes do banco
index.html, assets/  versão compilada servida pelo GitHub Pages
```

## Identidade visual

Branco `#FFFFFF`, fundo `#F8F8F7`, cinza `#F1F2F1`, texto `#242424`, bordas `#EAEAEA`. Cores dos eventos: rosa `#FEA8BF`, pink `#F15780`, azul `#80D2F9`, verde `#90E696`, laranja `#FD8206`, amarelo `#FEC30B`, turquesa `#7DE5E6` e lavanda `#C7B5F4` (ou qualquer cor personalizada). Helvetica na interface e Instrument Serif nos títulos principais.
