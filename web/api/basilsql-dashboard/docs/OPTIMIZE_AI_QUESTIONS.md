That error is **not** “your prompt is bigger than the model’s context window.” It’s a **TPM (tokens-per-minute) rate limit**: your *single request* is estimated at **31,853 tokens (input + potential output)**, but your org’s `gpt-4o` limit is **30,000 TPM**, so it gets rejected. (Even one request can trip TPM if it’s huge.) ([OpenAI Help Center][1])

Here’s how to make this rock-solid without sacrificing “it just works”.

---

## What’s actually causing the blow-up

You’re currently stacking tokens from multiple sources at once:

1. **Conversation history** (because you’re retaining context via `conversation_id` / thread history / your own message array)
2. **Two knowledge files** you resend every prompt
3. Any **SQL + result snippets** you might be feeding back in follow-ups
4. A possibly-large **max output tokens** setting (even if the model won’t use it, it’s part of the “requested” budget)

So your token budget is being eaten *before* the model even starts thinking.

---

## The best practice pattern for “knowledge files that can change”

### ✅ Rule of thumb

**Send knowledge “by version”, not “by turn”.**

Do this:

### 1) Hash the knowledge files

Compute something like:

* `schema_hash = sha256(BASILSQL_SCHEMA_QUICKREF.md)`
* `caveats_hash = sha256(basilsql_ai_knowledge.txt)`
* `kb_version = schema_hash[0:8] + "-" + caveats_hash[0:8]`

### 2) Per conversation/thread, only inject KB when it changes

Maintain `last_kb_version` in your conversation state.

* If `kb_version != last_kb_version`:
  send a **KB injection message** once (system/developer message), then update `last_kb_version`.
* Else:
  send **nothing**, or at most a tiny marker like: `KB_VERSION=abcd1234-ef567890`.

This alone usually fixes your problem because you stop re-paying the KB tokens every prompt.

---

## Even better: send only the *relevant chunks* (RAG-lite)

Your KB files contain multiple sections. Most prompts only need one or two.

### Recommended approach (super effective)

1. Split both KB files into “chunks” (e.g., per heading or paragraph block)
2. Pre-embed chunks once (or re-embed when file changes)
3. For each user prompt:

  * embed the prompt
  * retrieve top **K=4–8** chunks
  * include only those chunks in the prompt

This keeps your “knowledge” payload to like **300–1200 tokens** instead of thousands.

You already have `EMBED` in `obj-ai`, so this is very “Phase 2-ish” and totally on brand.

---

## Make your KB *AI-sized* (this is huge)

Right now, your schema quickref includes long “critical fields” lists. That’s expensive and often counterproductive.

Instead, create a **second version of the file** for the AI:

* `BASILSQL_SCHEMA_AI.md` (tiny, curated, safe)
* keep the human one as-is for reference

AI schema file should include:

* tables + primary keys
* 3–10 “safe default columns” per table
* relationship hints
* soft delete rule
* date rules / no-show rule
* **do not list sensitive credential fields** in the AI prompt (keep those only in your server-side denylist)

This reduces tokens **and** reduces the chance the model tries to use forbidden columns.

---

## Conversation context: keep it, but compress it

If you keep entire back-and-forth forever, your requests will grow until they hit limits again.

Do one of these:

### Option A (simple): rolling summary

Keep:

* the last ~6 messages
* plus one “conversation summary” message you update occasionally

### Option B (if you use the Responses API): compaction / truncation

The Responses API supports truncation strategies (dropping older items) to manage context growth. ([OpenAI Platform][2])

---

## Immediate quick fix (do this today)

### 1) Clamp output tokens hard

If you’re generating SQL plans, you don’t need big outputs.

Set `max_output_tokens` to something like **400–800**. ([OpenAI Platform][3])

That alone can drop your “Requested” tokens below TPM.

### 2) Stop resending the KB each prompt

Only send on:

* new conversation
* KB hash change

### 3) Don’t feed large result sets back into the model

For follow-ups like “now group that by chiropractor”, don’t send 10,000 rows back.

Send only:

* the SQL you ran
* column names + types
* maybe first 10 rows (with PII masked)
* aggregate stats

---

## About “pay more / raise limits”

You can absolutely do that too.

* TPM/RPM depends on your account’s **Trust Tier / rate limits**. ([OpenAI Help Center][4])
* OpenAI also offers Scale Tier options (token units per minute) for higher throughput. ([OpenAI Help Center][5])
* If you’re using Projects, there are endpoints/docs for project rate limits. ([OpenAI Platform][6])

But even if you raise limits, you’ll still want the KB/versioning + compaction approach because it also reduces latency and cost.

---

## Bonus: prompt caching (nice, but not your main fix)

OpenAI supports **prompt caching** via `prompt_cache_key` and retention (e.g., 24h) so repeated prefixes can be cached. ([OpenAI Platform][7])

This can help **cost/latency**, but it’s **not a guarantee** against TPM errors—so still shrink the request.

---

## A practical “gold standard” prompt assembly (what I’d implement)

On each `/api/query`:

1. `kb_version = hash(files)`
2. `context = (rolling_summary + last_few_turns)`
3. `kb_chunks = topK(embed(prompt), embed(kb_chunks))`
4. Build messages:

* System: “BasilSQL SQL generator. Read-only. Soft delete. No sensitive columns. Output JSON plan only.”
* Developer: (only if kb_version changed) include the **full** KB or refreshed condensed KB
* Developer: include `kb_chunks` (always, small)
* User: the prompt
* Assistant: (optional) last SQL plan reference / last query metadata

5. Set:

* `max_output_tokens = 600`
* temperature low

6. If you hit 429:

* don’t spam retries; use backoff. ([OpenAI Help Center][1])

---

If you want, paste (or describe) **how you’re calling the API** (Chat Completions vs Responses vs Assistants/Threads, plus whether you’re storing history client-side), and I’ll give you an exact “drop-in” strategy for **where** to store `kb_version`, where to inject “KB updated” messages, and how to do the embedding chunk retrieval with your current `obj-ai` functions.

[1]: https://help.openai.com/en/articles/5955604-how-can-i-solve-429-too-many-requests-errors?utm_source=chatgpt.com "How can I solve 429: 'Too Many Requests' errors?"
[2]: https://platform.openai.com/docs/api-reference/responses/compacted-object?lang=python&utm_source=chatgpt.com "Responses | OpenAI API Reference"
[3]: https://platform.openai.com/docs/api-reference/realtime-sessions?ref=taivo.ai&utm_source=chatgpt.com "Client Secrets | OpenAI API Reference"
[4]: https://help.openai.com/en/articles/8264778-what-is-prepaid-billing?utm_source=chatgpt.com "What is prepaid billing?"
[5]: https://help.openai.com/en/articles/9890166-api-platform-scale-tier-for-existing-enterprise-customers?utm_source=chatgpt.com "API Platform - Scale Tier for Existing Enterprise Customers"
[6]: https://platform.openai.com/docs/api-reference/project-rate-limits?ref=applied-language-understanding.ghost.io&utm_source=chatgpt.com "Project rate limits | OpenAI API Reference"
[7]: https://platform.openai.com/docs/api-reference/responses/list?ref=test-ippon.ghost.io&utm_source=chatgpt.com "Responses | OpenAI API Reference"
