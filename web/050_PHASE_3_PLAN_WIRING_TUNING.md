### Comprehensive Plan: Wiring and Tuning the BasilSQL Dashboard

This plan outlines the steps to wire the frontend to live data, enhance window-specific data presentation (Table, Summary, Chart), and implement a user-configurable "AI Onboarding" knowledge sheet for tuning results.

#### 1. Wiring Dashboard & KPI Cards to Live API

*   **KPI Live Data**:
    *   **New Endpoint**: Create `/api/dashboard/kpis` (implemented in Basil) that executes a predefined set of aggregation queries (e.g., total customers, active appointments, no-show rate).
    *   **Frontend Integration**: Modify `web/assets/dashboard.js` to fetch from this endpoint on page load.
    *   **Caching & Persistence**: 
        *   Store the JSON result of the KPI fetch in `localStorage`. 
        *   On page load, immediately render the cached data while showing a "Last Updated" timestamp.
    *   **Recalculate Button**: Add a "🔄 Recalculate" button to the top navigation bar. Clicking this will trigger a fresh fetch, update the UI, and refresh the cache.

*   **Desktop Queries**:
    *   **Live Run**: Update `appFetch` in `web/assets/app.js` to remove mock interception for `/api/query`.
    *   **Response Handling**: Modify `query.basil` to return the `rows` directly in the response (currently it only returns an `artifact_id`), reducing latency for the user.
    *   **UI Updates**: Update `runQuery` in `dashboard.js` to handle the real JSON rows and display them using the appropriate window type.

#### 2. Query Window Specialization (Table, Summary, Chart)

To handle these distinct view types, we will use a **Two-Pass AI Strategy** on the server side:

*   **Table View (The Default)**:
    *   **Behavior**: Renders a proper HTML table with sortable headers.
    *   **Export**: The "Export" button in the window header will call `/api/export`, passing the `artifact_id`. The server then generates a CSV or PDF file for download.
*   **Summary View (Printable Text)**:
    *   **Strategy**: After the initial SQL query, the server performs a second "Summarization Pass." It sends the top 5–10 rows of data + the user's original question back to the AI with a prompt: *"Based on these results, provide a 2–3 sentence natural language summary for a management report."*
    *   **Result**: The UI displays this printable text summary alongside the data.
*   **Chart View (Graphical Representation)**:
    *   **Strategy**: The AI's initial JSON response will include a `visualization` hint (e.g., `{ "type": "bar", "xAxis": "month", "yAxis": "total" }`).
    *   **Implementation**: We will integrate a lightweight charting library (like **Chart.js**) in the frontend. `dashboard.js` will map the SQL results to the suggested chart type automatically.

#### 3. AI Tuning: The "AI Onboarding" Knowledge Sheet

To handle ambiguous data (e.g., multiple "Date of Service" columns or similar table names), we will implement a configuration layer:

*   **The Knowledge Sheet**:
    *   A free-form text block accessible via a new **"AI Settings"** menu in the dashboard.
    *   The user can input specific rules, such as:
        > *"In the 'patients' table, use 'dos_actual' as the primary date of service; ignore 'dos_planned'. The 'chiros' table contains all providers, while 'chiropractors' only contains active ones."*
*   **Implementation**:
    *   Save this text to a server-side file: `web/api/basilsql-dashboard/cgi/lib/basilsql_ai_knowledge.txt`.
    *   Update `BuildSystemPrompt$()` in `basilsql_ai_sql.basil` to read this file and inject its content into the AI's system prompt as **"User-Defined Domain Knowledge."**
    *   This ensures the AI is aware of specific business logic and data reliability without needing a full model retraining.

#### 4. Additional Tuning Ideas for Effectiveness

*   **Few-Shot Examples**: Add a section to the Knowledge Sheet for "Golden Queries." The user provides a question and the *exact* SQL they expect. The AI uses these as examples to improve accuracy.
*   **Feedback Loop**: Add "Thumbs Up/Down" buttons on query results. A "Thumbs Down" could allow the user to suggest a correction, which is then added to the Knowledge Sheet automatically.
*   **Schema Metadata Enrichment**: Instead of just raw table names, we can provide the AI with a "Dictionary" mapping column names to human-friendly descriptions (e.g., `cust_status_code` -> *"Status: 1=Active, 2=Inactive"*).
*   **Vector Search (RAG)**: For much larger knowledge sheets, we could use a local vector search to find only the relevant "rules" for a specific query and inject only those into the prompt, keeping the token count low and the AI focused.

#### Clarification on Browser-side AI
While we *could* run AI in the browser, it is currently much more reliable and faster to use the **Server-side Two-Pass** approach described above. The browser's role will be **Execution and Presentation** (running the charting code, managing the window state), while the server handles the **Intelligence** (NL to SQL, and SQL Results to Summary).
