---
description: Reglas transversales de seguridad, privacidad de datos (PII) y moderación con IA para Riwi Social.
---

# Reglas de Seguridad y Moderación IA

1. **Cero PII hacia Proveedores de IA:**
   - Todo payload enviado a `AiModerationProvider` debe contener únicamente el texto a evaluar, eliminando nombres, correos, UUIDs y metadatos de usuario.
2. **Flujo A — Posts (Síncrono + Fail-Safe):**
   - Timeout estricto de `2.5s`.
   - `SAFE` → `PUBLISHED`; `UNCERTAIN` o **Timeout/Error** → `UNDER_REVIEW` (oculto del feed hasta aprobación manual de TL/Admin, `RN-09`); `VIOLATION` → `REPORTED`.
3. **Flujo B — Chat (Asíncrono Silencioso):**
   - Persistir y emitir `NEW_MESSAGE` por Socket.IO inmediatamente sin esperar a la IA.
   - Evaluar en background; si hay agresión verbal, marcar `messages.is_flagged = true` y despachar notificación confidencial a TLs/Admin sin ocultar el mensaje a los participantes (`RN-10`).
4. **Auditoría y Purga Cron (15 días):**
   - Antes de eliminar físicamente un post `REPORTED` con > 15 días, confirmar que `post_reports.post_content_snapshot` guarda el texto íntegro y que la FK `post_id` usa `ON DELETE SET NULL`.
5. **Guards Obligatorios:**
   - Ningún endpoint privado puede quedar sin `@UseGuards(JwtAuthGuard, ...)`.
   - `CohortIsolationGuard` deriva `cohort_id` del JWT, nunca de query params no validados (`RN-06`).
   - `CvAccessGuard` aplica estrictamente `RN-13` (dueño, `TL`, `ADMIN` o token shortlist vigente de 7 días).
