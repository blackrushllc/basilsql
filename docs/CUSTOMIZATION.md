# BasilSQL Framework — Customization Guide

The BasilSQL framework is designed to be easily adaptable for different applications and database environments.

## UI Branding

The primary way to customize the dashboard's look and feel is via `web/assets/config.js`.

```javascript
const BASILSQL_FRAMEWORK_CONFIG = {
  appName: 'Your Dashboard Name',
  appLogoMark: 'YDN',
  appLogoTitle: 'Your Dashboard Name',
  defaultTheme: 'dark', // or 'light'
  primaryColor: '#4a90e2',
  
  // Navigation
  returnToAppUrl: 'https://your-main-app.com/home',
};
```

## AI Schema Onboarding

To enable the AI to understand your database, you must provide a "Schema Quickref" file.

1.  **Locate the File**: By default, it's at `web/api/basilsql-dashboard/docs/BASILSQL_SCHEMA_QUICKREF.md`.
2.  **Define Your Tables**: Use standard Markdown to describe your tables, columns, and relationships.
3.  **Use AI Business Rules**: Add extra context to `web/api/basilsql-dashboard/cgi/lib/basilsql_ai_knowledge.txt` to teach the AI specific business logic (e.g., "A 'no-show' is defined as a patient with status = 'NS' and dosa < today").

## Custom Authentication

The `login.basil` script provides a template for authentication.

- **Simple Authentication**: Enabled by default, checks against `BASILSQL_LOGIN_PASSWORD` in `env.txt`.
- **Database Authentication**: The `login.basil` script already includes logic to check against a `users` table. You can extend this logic to include hashed password verification or LDAP integration.
- **External Auth**: Since BasilSQL uses a Bearer token in the `Authorization` header, you can integrate with external identity providers by simply having your authentication service return the `BASILSQL_API_TOKEN` upon successful login.

## Custom KPIs and Reports

The dashboard's sidebar and trend tiles can be customized by editing `web/assets/reports.json`.

```json
{
  "suggested_questions": [
    "How many new signups did we have this week?",
    "Show a chart of sales by region"
  ],
  "kpis": [
    {
      "label": "Weekly Signups",
      "query": "SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)"
    }
  ]
}
```

## Advanced Database Configuration

You can configure database-specific settings in `env.txt`:

- `BASILSQL_DSN`: The full connection string.
- `BASILSQL_RDS_CA_PATH`: If your database requires an SSL root certificate.
- `BASILSQL_MAX_ROWS`: Hard limit on the number of rows returned by any query to prevent performance issues.
