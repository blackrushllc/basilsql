# BasilSQL Framework — Architecture

The BasilSQL framework is designed for extensibility and ease of deployment as a natural language exploration tool for any database.

## Technical Architecture

### Frontend (Web)
- **Framework-less UI**: Built with pure JavaScript (no React/Vue/Angular), CSS, and HTML for maximum portability and light weight.
- **Windowed Interface**: Manages multiple queries and visualizations as windows on a virtual desktop.
- **Persistence**: Desktop state, recent prompts, and themes are persisted in `localStorage`.
- **Fetch Wrapper**: `appFetch` handles authentication headers and automatic 401 redirects.
- **Mock Toggle**: `DEBUG_MODE` allow switching between real data and the `mock-api.js` for UI testing.

### Backend (CGI)
- **Basil Language**: High-performance CGI scripts written in the Basil programming language.
- **CGI Interface**: Compatible with standard web servers (Apache, Nginx with FastCGI).
- **Environment Driven**: Configuration is loaded from `env.txt` to avoid hardcoding secrets.
- **Modular APIs**:
    - `query.basil`: Natural Language -> AI -> SQL -> Result Table.
    - `chat.basil`: Multi-turn conversational data exploration.
    - `kpis.basil`: Dynamic KPI aggregation from `reports.json`.
    - `login.basil`: Extensible authentication logic.

### AI Flow (NL to SQL)
1. **User Prompt**: User enters a natural language question.
2. **Schema & Knowledge Injection**: The framework injects the relevant schema reference (`BASILSQL_SCHEMA_QUICKREF.md`) and business rules (`basilsql_ai_knowledge.txt`) into the system prompt.
3. **AI Planning**: An OpenAI/OpenAI-compatible model generates a "SQL Plan" (SQL + parameters + visualization mode).
4. **SQL Guardrails**: The generated SQL is validated for security (preventing DML/DDL) and safety (enforcing soft-deletes and row limits).
5. **Database Execution**: The query is executed against the target database (`BASILSQL_DSN`).
6. **Result Formatting**: Results are returned as JSON and rendered on the frontend as a table, chart, or summary.

## Data Persistence
- **Local Desktop**: Stored in browser `localStorage`.
- **Server Artifacts**: The backend stores generated SQL and raw JSON results in `.basil/basilsql/artifacts/` for later export.
- **Conversations**: Chat history and context versions are tracked in `.basil/basilsql/conversations/`.
