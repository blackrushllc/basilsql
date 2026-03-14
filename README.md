# BasilSQL Framework

BasilSQL is a flexible, AI-powered data exploration dashboard. It allows you to ask questions about your database in natural language and receive instant visualizations, tables, or summary reports.

## Features

- **Natural Language to SQL**: Powered by OpenAI/OpenAI-compatible models.
- **Dynamic Dashboards**: Configurable KPIs and trend tiles.
- **Windowed Workspace**: Multitasking interface for data exploration.
- **Pluggable Architecture**: Easily swap databases, auth methods, and AI models.

## Screenshots
![Dashboard](screenshot.jpg)

## Installation

1. **Prerequisites**:
   - Basil CGI Environment.
   - MySQL (or Postgres) database.

2. **Setup Configuration**:
   - Copy `env.example` to `env.txt`.
   - Fill in your `OPENAI_API_KEY`, `BASILSQL_DSN`, and `BASILSQL_API_TOKEN`.

3. **Deploy to Web Server**:
   - Ensure the `.basil` and `web` directories are accessible by your web server.
   - Configure your server to handle `.basil` files via the Basil CGI interpreter.

4. **Initialize Database**:
   - Ensure your database has the necessary tables (see `docs/BASILSQL_SCHEMA_QUICKREF.md` for the expected schema).

## Customization

### Branding
Edit `web/assets/config.js` to change the application name, logo, and theme.

### KPIs and Suggested Questions
Edit `web/assets/reports.json` to define your own KPIs and common questions for your users.

### AI Knowledge
- **Schema Reference**: Update `web/api/basilsql-dashboard/docs/BASILSQL_SCHEMA_QUICKREF.md` with your database schema.
- **Business Logic**: Update `web/api/basilsql-dashboard/cgi/lib/basilsql_ai_knowledge.txt` to teach the AI about your specific terminology and business rules.

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Customization Guide](docs/CUSTOMIZATION.md)
- [Schema Guide](web/api/basilsql-dashboard/docs/BASILSQL_SCHEMA_QUICKREF.md)
