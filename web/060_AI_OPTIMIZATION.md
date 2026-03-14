# AI Optimization Plan: Durable Conversations & Contextual Chat

This document outlines the plan to enhance the BasilSQL Dashboard with advanced AI capabilities, focusing on durable conversation state, context-aware data discussion, and seamless transitions between chat and data visualization.

## 1. Backend Infrastructure: Durable Conversations

To support persistent state across sessions and devices, we will extend the AI interaction layer.

### 1.1. Basil `obj-ai` Library Enhancements
- **Conversation IDs**: Update the `obj-ai` feature to support an optional `conversation_id` parameter in `AI.CHAT$`.
    - If provided, the library will interface with OpenAI's Threads (Assistants API) or manage a message history array internally to maintain state.
- **New Functions**:
    - `AI.CONVERSATION.CREATE$()`: Returns a new `conv_...` ID.
    - `AI.CONVERSATION.DELETE(id$)`: Cleanup.
    - `AI.CONVERSATION.LIST$()`: Returns a JSON list of active conversation IDs for the current user.
- **Chaining Turns**: Support `previous_response_id` in `AI.CHAT$` options to allow quick turn-based chaining without full conversation management.

### 1.2. New API Endpoint: `chat.basil`
- Create `web/api/basilsql-dashboard/cgi/api/chat.basil`.
- **Inputs**: 
    - `prompt`: User's message.
    - `conversation_id`: (Optional) ID to continue a thread.
    - `context`: (Optional) Data snapshot from a Table/Chart/Summary.
- **Output**: 
    - `text`: AI response.
    - `conversation_id`: The ID used/created.
    - `suggested_action`: (Optional) If the AI wants to show a new table or chart.

### 1.3. Conversation Persistence
- Store conversation metadata and history in `.basil/basilsql/conversations/`.
- Each file will be named `{user_id}_{conv_id}.json` and contain the full message transcript.

## 2. Frontend Enhancement: The "Chat" Dialog

We will introduce a first-class "Chat" dialog to the desktop environment.

### 2.1. Window Manager Integration
- Add `type: 'chat'` to the `dashboard.js` window manager.
- Implement `renderChat(win)` to display a message-based UI within the window body.
- Chat UI components:
    - Scrollable message history.
    - Auto-expanding textarea for input.
    - "Send" button and Enter-to-send support.

### 2.2. Mode 1: Global Chat
- Add a "Chat" button to the `desktop-toolbar` (right side, near "+ Table").
- Clicking this opens a fresh Chat window with no initial context, using a new or default conversation ID.

### 2.3. Mode 2: "Chat About This" (Contextual)
- Add a "Chat" icon button to the header of all `Table`, `Summary`, and `Chart` windows.
- **Tooltip**: "Chat About This".
- **Action**: 
    1. Collect the `lastResult` (SQL and rows) from the current window.
    2. Open a new Chat window.
    3. Send an initial hidden "context" message to the AI containing the data, followed by the user's focus (e.g., "I am looking at this table of patients, let's discuss it.").

## 3. Advanced Interconnectivity

### 3.1. Chat to Data Windows
- Allow the Chat AI to return a specific JSON structure if it decides the user needs a new visualization.
- **Example**: `{"action": "open_window", "type": "table", "prompt": "Show all no-shows for Dr. Smith"}`.
- `dashboard.js` will catch these "Suggested Actions" and trigger `createQueryWindow()`.

### 3.2. Data Knowledge Injection
- Both `query.basil` and `chat.basil` will continue to use `BuildSystemPrompt()` from `basilsql_ai_sql.basil` to ensure ChatGPT is always educated via:
    - `web/api/basilsql-dashboard/cgi/lib/basilsql_ai_knowledge.txt`
    - `web/api/basilsql-dashboard/docs/BASILSQL_SCHEMA_QUICKREF.md`

## 4. Implementation Phases

1.  **Phase A (Backend)**: Implement `chat.basil` and basic conversation history storage.
2.  **Phase B (Frontend)**: Add "Chat" window type and the Global Chat button.
3.  **Phase C (Context)**: Implement "Chat About This" button and context-passing logic.
4.  **Phase D (Durable)**: Connect to OpenAI Conversations/Threads API for true `conv_...` ID support.
5.  **Phase E (Refinement)**: Add UI for managing/deleting previous conversations.
