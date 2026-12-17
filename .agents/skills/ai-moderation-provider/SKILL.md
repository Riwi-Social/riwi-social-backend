---
name: ai-moderation-provider
description: >-
  Implements Riwi Social's AI moderation architecture (AiModerationService,
  AiModerationProvider Ports & Adapters, 2.5s fail-safe timeout, few-shot
  buffer, silent chat worker, and zero-PII enforcement). Use for HU-17, HU-18,
  and HU-24.
---

# AI Moderation Provider — Riwi Social

1. **Ports & Adapters (`src/integrations/ai/`):**
   - Define `AiModerationProvider` interface returning `{ verdict: 'SAFE' | 'UNCERTAIN' | 'VIOLATION', category?: 'VIOLENCE' | 'INSULTS' | 'EXPLICIT' | 'SPAM', confidence: number }`.
   - Support switching between external fast API (Gemini Flash / OpenAI / Groq) and Amazon Bedrock via environment variable (`AI_MODERATION_PROVIDER`).
2. **Zero PII:** Strip or never include user names, emails, UUIDs, or metadata in the prompt payload—send ONLY the text content.
3. **Flow A — Synchronous Posts (`HU-17`, `RN-09`):**
   - Enforce strict `2.5s` timeout (`AbortController` / `Promise.race`).
   - `SAFE` → `PUBLISHED`; `UNCERTAIN` or **Timeout/Error (Fail-Safe)** → `UNDER_REVIEW` (**hidden from feed** until TL/Admin approval); `VIOLATION` → `REPORTED` (`reported_at = NOW()`).
   - Inject recent human resolutions (`post_reports.human_verdict`) as few-shot examples in the prompt header (`HU-18`).
4. **Flow B — Asynchronous Silent Chat (`HU-24`, `RN-10`):**
   - Never block `send_message`. Persist and emit `NEW_MESSAGE` first.
   - Evaluate in background worker; if verbal aggression is detected, set `messages.is_flagged = true` and emit confidential `NEW_NOTIFICATION` to clan TLs and `ADMIN` without hiding the message from chat participants.
   - Retry deferred evaluation on transient provider failure.
