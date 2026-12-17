# Reglas de Negocio y Decisiones Confirmadas — Riwi Social (SRS v2.3)

Este documento resume las 14 reglas de negocio (`RN-01` a `RN-14`) junto con las **8 decisiones de Stakeholders ya resueltas**. Es fuente obligatoria de verdad para Backend y Frontend.

---

## Reglas de Negocio (`RN-01` a `RN-14`)

- **RN-01 (Unicidad de PI Activo):** Un `CODER` solo puede estar `APPROVED` en un proyecto `INTEGRATIVE` no completado a la vez. Se aplica en backend con transacción ACID (`SELECT ... FOR UPDATE`) + índice parcial único en PostgreSQL. Al aprobarse en un PI, se rechazan/cancelan atómicamente sus postulaciones `PENDING` en otros PIs.
- **RN-02 (Tipología y Visibilidad de Proyectos):**
  - `COHORT_PUBLIC`: visible para toda la cohorte del creador.
  - `GROUP_ONLY`: visible solo para el clan/ruta asociado.
  - Proyectos `GENERAL` son creados por `TL` con asignación directa y `due_date` obligatorio.
  - Los `TL` tienen auditoría transversal de lectura sobre proyectos.
- **RN-03 (Liderazgo Rotativo en PI — ✅ Confirmado):** Un coder que ya ejerció como `LEADER` en un PI queda inhabilitado para volver a ser `LEADER` en **toda la cohorte**.
- **RN-04 (Cierre de Equipo y Alerta Exclusiva a TL DEV — ✅ Confirmado):** La alerta automática al `TL` con `area = 'DEV'` se dispara **cuando el líder del proyecto cierra/finaliza la inscripción del equipo** (`PATCH /projects/:id/close-recruitment`), validando que el número de miembros aprobados esté dentro de `[min_team_size, max_team_size]` del grupo.
- **RN-05 (Desactivación de Usuario y Reasignación de Líder — ✅ Confirmado):**
  - Desactivar usuario (`INACTIVE`) revoca sesiones y pasa sus membresías `APPROVED`/`PENDING` en proyectos activos a `RELEASED` (conservando historial).
  - Si el usuario desactivado era `LEADER` de un PI activo, el sistema **reasigna automáticamente al miembro más antiguo** y notifica al **TL DEV** para su confirmación; si el TL DEV la rechaza, el TL debe elegir manualmente otro integrante.
- **RN-06 (Aislamiento por Cohorte y Grupo):** `CohortIsolationGuard` inyecta siempre `cohort_id` y `academic_group_id` desde el JWT validado. Nunca confiar en `cohortId` enviado por query params sin validación cruzada.
- **RN-07 (Graduación de Cohorte — ✅ Confirmado):** Al cerrar una cohorte (`FINISHED` / `GRADUATED`), todos los coders pasan **en bloque a `GRADUATE`** (perdiendo acceso a muros y chats privados de clan, manteniendo muro general), pero el `ADMIN` tiene opción de **excluir/seleccionar uno a uno o cambiar estado individualmente** (ej. por reprobación).
- **RN-08 (Ventana de Edición de 10 Minutos):** Un post solo puede editarse por su autor si `Date.now() - post.createdAt <= 10 * 60 * 1000`. Pasado el umbral, el backend responde `403 Forbidden`.
- **RN-09 (Moderación IA Preventiva y Purga Cron — ✅ Confirmado):**
  - Timeout de IA en posts: `2.5s`. Veredictos: `SAFE` → `PUBLISHED`; `UNCERTAIN` o **Fallo/Timeout (Fail-Safe)** → `UNDER_REVIEW`; `VIOLATION` → `REPORTED`.
  - Los posts en `UNDER_REVIEW` **permanecen ocultos del feed hasta aprobación manual** de un `TL` o `ADMIN`.
  - Cron diario purga físicamente de `posts` los `REPORTED` con > 15 días, preservando el texto íntegro en `post_reports.post_content_snapshot` (`ON DELETE SET NULL`).
- **RN-10 (Moderación Silenciosa de Chat):** Los mensajes se persisten y emiten por Socket.IO inmediatamente. Un worker asíncrono evalúa el texto (sin PII); si detecta agresión verbal, marca `messages.is_flagged = true` y notifica confidencialmente a TLs/Admin **sin ocultar ni censurar el mensaje** en el chat.
- **RN-11 (Comunicados Oficiales):** Posts con `is_official = true` (solo `TL`/`ADMIN`) disparan notificación masiva al alcance del post (`GENERAL` o `GROUP`).
- **RN-12 (Contacto 1 a 1 con Egresados — ✅ Confirmado):** **Solo un `CODER` activo puede iniciar un chat 1 a 1 con un `GRADUATE`**. El egresado únicamente puede responder en conversaciones ya existentes.
- **RN-13 (Privacidad Estricta de CV en PDF):** `CvAccessGuard` autoriza descarga únicamente a: (a) el propio usuario, (b) `TL`, (c) `ADMIN`, o (d) acceso corporativo con `share_token` vigente que incluya al coder en `talent_shortlist_items`. Otro `CODER` recibe `403 Forbidden`.
- **RN-14 (Alcance Bilingüe ES/EN Acotado):** Solo Perfil, Showcase corporativo y CV PDF soportan conmutador `ES/EN`. Si `bio_en` está vacío/nulo, aplicar fallback transparente a `bio_es`.

---

## Decisiones Adicionales de Operación (Confirmadas)

- **Shortlists (`RF-23`):** Vigencia estándar por defecto de **7 días calendario** (revocable manualmente en cualquier momento).
- **Alcance de Team Leaders (`RF-01` / `RF-14`):**
  - `TL (DEV)`: normalmente asignado a **1 grupo/clan** específico; único autorizado a aprobar/cerrar PIs y recibir alertas de conformación de equipo.
  - `TL (ENGLISH)`: puede tener **múltiples grupos** (mañana/tarde); su consola/filtros deben permitir segmentar por grupo.
  - `TL (HSE)`: representa Recursos Humanos; tiene **acceso transversal a todos los clanes** sin requerir asignación fija a un clan.
- **Fuera de alcance MVP:** `RF-22` (detección preventiva de filtración de pruebas técnicas) queda diferida a Fase 2.
