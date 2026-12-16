---
name: riwi-guard-authorizer
description: >-
  Implements and combines Riwi Social security Guards (JwtAuthGuard, RolesGuard,
  CohortIsolationGuard, CvAccessGuard, ShortlistTokenGuard) and TL area checks.
  Use whenever protecting endpoints or enforcing cohort isolation and CV privacy.
---

# Riwi Guard Authorizer

## Guard Matrix

- **`JwtAuthGuard`**: Validates JWT signature AND confirms `user.status === 'ACTIVE'` in DB.
- **`RolesGuard`**: Checks `@Roles(...)` against `user.role` (`CODER`, `GRADUATE`, `TL`, `ADMIN`).
- **`CohortIsolationGuard` (`RN-06`)**: Injects `cohortId` and `academicGroupId` from the verified JWT into request context. Rejects (`403`) or blocks cross-cohort query param tampering.
  - Note: `TL (HSE)` has global transversal read/management access across all clans; `TL (ENGLISH)` can access multiple assigned groups; `TL (DEV)` has scoped group ownership.
- **`CvAccessGuard` (`RN-13`)**: Allows `GET /api/v1/users/:id/cv` ONLY when:
  1. `user.id === :id` (owner), OR
  2. `user.role` is `TL` or `ADMIN`, OR
  3. Valid `shortlistToken` where `is_active = true`, `expires_at > NOW()`, and `:id` exists in `talent_shortlist_items`.
  - Any other `CODER` must receive `403 Forbidden`.
- **`ShortlistTokenGuard` (`RF-23`)**: Validates `/showcase/:token` (`is_active = true` and `expires_at > NOW()`, default 7 days).
- **TL DEV Exclusive Actions (`RN-04`, `RN-05`, `RF-15`)**: Verify `user.role === 'TL' && user.tlArea === 'DEV'` before completing a PI or confirming/rejecting leader reassignment.
