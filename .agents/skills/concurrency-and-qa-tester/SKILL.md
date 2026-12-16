---
name: concurrency-and-qa-tester
description: >-
  Writes unit, integration, authorization, and transactional concurrency tests
  (Jest + Supertest + PostgreSQL) for Riwi Social's critical rules (RN-01,
  RN-03, RN-06, RN-08, RN-09, RN-13, RF-02, RF-23). Use for HU-31 or when
  validating critical backend flows.
---

# Concurrency & Critical QA Tester — Riwi Social

## Mandatory Test Suites (`test/`)

1. **Unit Tests (Jest):**
   - `RN-08`: Post edit allowed at 9m59s, rejected (`403`) at 10m01s.
   - `RN-03`: Coder who led a previous PI in the same cohort is rejected as `LEADER` in a new PI.
   - `RN-14`: Profile & CV fallback to `bio_es` when `bio_en` is empty/null.
   - `RF-23`: Shortlist token expiration (7 days default) and manual revocation (`is_active = false`).
   - `RF-02`: CSV parser row validation, duplicate detection, and atomic rollback on error.
2. **Authorization & Isolation (Supertest + PostgreSQL):**
   - `RN-06`: Cohort A coder receives `403` or empty set when querying Cohort B posts/projects/coders.
   - `RN-07`: `GRADUATE` accesses `GENERAL` feed but is rejected (`403`) from `GROUP` feeds/chats.
   - `RN-13`: Another `CODER` receives `403` downloading a peer's CV PDF; owner, `TL`, `ADMIN`, and valid shortlist token succeed.
   - `RN-04` / `RF-15`: Only `TL` with `tl_area = 'DEV'` can complete a PI or confirm leader reassignment.
3. **Transactional Concurrency (`RN-01` & Chat Idempotency):**
   - Fire parallel `Promise.all` requests approving the same coder into two different active PIs: assert **exactly one succeeds** and the other fails cleanly without corrupting state.
   - Send duplicate `send_message` events with the same `clientMessageId`: assert a single row in `messages`.
4. **AI Fail-Safe & 15-Day Cron (`RN-09`):**
   - Mock AI provider timeout (>2.5s) and verify post is saved as `UNDER_REVIEW` (hidden from feed).
   - Run 15-day purge job and verify post is deleted while `post_reports.post_content_snapshot` remains intact (`post_id = NULL`).
