# Plan for Handling Specific Operational Use Cases (065)

This plan outlines the necessary updates to the BasilSQL AI system to support the complex operational questions described in `web/061_SAMPLE_QUESTIONS.md`.

## 1. Knowledge Base Enhancements (`basilsql_ai_knowledge.txt`)

We will update the AI knowledge base to be more explicit about operational definitions and field values.

*   **No-Show Definition**: Explicitly define `ns = 1` as the indicator for a "No Show" patient, as per the new requirements.
*   **Billing & Reimbursement Status**:
    *   **Billed**: `is_billed_emc` is 'Yes' or '1'.
    *   **Fully Reimbursed**: `is_billed_emc` is 'Yes' AND `balance_emc = 0`.
    *   **Payment Field**: Use `payment1_emc` for reimbursement amounts.
*   **Date Fields**: Reiterate that `dosa` (Date of Service Actual) should be the primary field for volume-based and chronological reporting.
*   **Provider Filtering**: Clarify that "Chiropractors or MRIs" both refer to the `chiropractors` table, often linked via `patients.chiroid`.

## 2. SQL Generation Improvements (`basilsql_ai_sql.basil`)

The system prompt for the SQL generator needs examples of complex logic required by the use cases.

*   **Exclusion Logic (Churn Analysis)**: Add examples using `NOT EXISTS` or `NOT IN` to identify providers who referred in Period A but not in Period B.
    *   *Example Prompt*: "Show me chiropractors who referred in the first half of 2025 but not the second half."
*   **Percentage Calculations**: Add patterns for calculating percentages within SQL.
    *   *Pattern*: `ROUND(SUM(CASE WHEN condition THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 0)`
*   **Monthly Grouping**: Provide examples for grouping by year and month.
    *   *Pattern*: `GROUP BY YEAR(dosa), MONTH(dosa)` or `DATE_FORMAT(dosa, '%Y-%m')`.
*   **Mode Selection**: 
    *   Train the AI to select `mode: "chart"` when keywords like "histogram", "pie chart", "trend", or "volume" are used in a visualization context.
    *   Train it to use `mode: "summary"` when "printable list" or "summary report" is requested.

## 3. Contextual Chat & Follow-up Logic (`basilsql_ai_chat.basil`)

To handle "Chat About This" and follow-up questions accurately:

*   **Enhanced Context Injection**: When a user initiates "Chat About This", the backend will now include:
    *   The previous SQL query.
    *   The column headers.
    *   A statistical summary of the results (row count, min/max/avg of numeric columns).
*   **Follow-up Intent Detection**: The chat prompt will be updated to better recognize when a follow-up question (e.g., "Can you break that down by...") requires a new Table or Chart window.
    *   It will be instructed to use the `suggested_action` JSON structure more aggressively for these transitions.

## 4. Frontend & Visualization Updates

*   **Dialog Automation**: Update the dashboard window manager to automatically open a new Table, Chart, or Summary window when the AI returns a `suggested_action`.
*   **Chart Components**:
    *   Ensure the `Histogram` component can handle time-series data (months/years) on the X-axis.
    *   Ensure the `PieChart` component is available for "Top X" style volume breakdowns.
*   **Summary View**: Implement a dedicated "Summary" window type that renders Markdown or plain text in a clean, printable layout, distinct from the data-heavy Table view.

## 5. Implementation & Verification Steps

1.  **Update Knowledge Base**: Modify `basilsql_ai_knowledge.txt` with new constants and rules.
2.  **Refine Prompts**: Update `basilsql_ai_sql.basil` and `basilsql_ai_chat.basil` with new examples and instructions.
3.  **Frontend Wiring**: Update `dashboard.js` to handle the `suggested_action` and new window types.
4.  **Verification**: Test each prompt from `web/061_SAMPLE_QUESTIONS.md` against the updated system to ensure:
    *   The correct SQL is generated.
    *   The correct `mode` is selected.
    *   Follow-up questions maintain context and trigger new windows when appropriate.

## 6. Example SQL Queries & Questions for Knowledge Base

To help the AI generalize from these use cases, we will add the following examples to `basilsql_ai_knowledge.txt` (or a related examples file).

### Churn Analysis (Providers lost)
*   **Question**: "Show me chiropractors who referred patients in the first half of 2024 but haven't referred anyone since July 2024."
*   **SQL Pattern**:
    ```sql
    SELECT c.id, c.location, c.first_name, c.last_name
    FROM chiropractors c
    WHERE EXISTS (
        SELECT 1 FROM patients p 
        WHERE p.chiroid = c.id 
        AND p.dosa BETWEEN '2024-01-01' AND '2024-06-30'
        AND p.deleted_at IS NULL
    )
    AND NOT EXISTS (
        SELECT 1 FROM patients p 
        WHERE p.chiroid = c.id 
        AND p.dosa >= '2024-07-01'
        AND p.deleted_at IS NULL
    );
    ```

### No-Show Percentage by Month
*   **Question**: "What is the monthly percentage of no-shows for the year 2024?"
*   **SQL Pattern**:
    ```sql
    SELECT 
        DATE_FORMAT(dosa, '%Y-%m') AS month,
        COUNT(*) AS total_patients,
        SUM(CASE WHEN ns = 1 THEN 1 ELSE 0 END) AS no_shows,
        ROUND(SUM(CASE WHEN ns = 1 THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 2) AS no_show_percentage
    FROM patients
    WHERE dosa BETWEEN '2024-01-01' AND '2024-12-31'
    AND deleted_at IS NULL
    GROUP BY month
    ORDER BY month;
    ```

### Top Providers by Fully Reimbursed Patients
*   **Question**: "Who are the top 10 chiropractors with the highest number of fully reimbursed patients in the last 12 months?"
*   **SQL Pattern**:
    ```sql
    SELECT 
        c.location, 
        COUNT(p.id) AS fully_reimbursed_count
    FROM chiropractors c
    JOIN patients p ON p.chiroid = c.id
    WHERE p.is_billed_emc = 'Yes' 
    AND p.balance_emc = 0 
    AND p.payment1_emc > 0
    AND p.dosa >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
    AND p.deleted_at IS NULL
    GROUP BY c.id, c.location
    ORDER BY fully_reimbursed_count DESC
    LIMIT 10;
    ```

### Average Reimbursement by Facility
*   **Question**: "What is the average reimbursement per billed patient for each facility in 2025?"
*   **SQL Pattern**:
    ```sql
    SELECT 
        facility_name,
        COUNT(*) AS billed_count,
        ROUND(AVG(payment1_emc), 2) AS avg_reimbursement
    FROM patients
    WHERE is_billed_emc = 'Yes'
    AND dosa >= '2025-01-01'
    AND deleted_at IS NULL
    GROUP BY facility_name
    ORDER BY avg_reimbursement DESC;
    ```

### Patient Volume Trend (Histogram candidate)
*   **Question**: "Show me the patient volume by month for the last 24 months."
*   **SQL Pattern**:
    ```sql
    SELECT 
        DATE_FORMAT(dosa, '%Y-%m') AS month,
        COUNT(*) AS patient_count
    FROM patients
    WHERE dosa >= DATE_SUB(CURDATE(), INTERVAL 24 MONTH)
    AND deleted_at IS NULL
    GROUP BY month
    ORDER BY month;
    ```
