# AGENTS.md — Riwi Social Backend (NestJS + Reglas del Proyecto)

Ver también `GEMINI.md`, `contracts/api-and-events.md` y `docs/BUSINESS_RULES.md`.

## Stack y Convenciones de NestJS (Versión del Proyecto)

- **Documentación oficial actualizada:** `https://docs.nestjs.com/llms.txt` (útil porque esta versión de NestJS es más reciente que el entrenamiento base).
- **ESM estricto:** Este proyecto y los paquetes de NestJS son **ESM only**:
  - Los imports relativos **deben terminar en `.js`** (ej. `import { UsersService } from './users.service.js';`).
  - `__dirname` **no existe**; usar `import.meta.dirname`.
- **Testing con Vitest:** Los tests corren en **Vitest** (`npm test`, `npm run test:e2e`), con unit tests en `*.spec.ts` junto al código y e2e en `test/`. Usar `vi.fn()` (NO `jest.fn()`).
- **Paquetes oficiales de NestJS a priorizar:** `@nestjs/typeorm`, `@nestjs/swagger`, `@nestjs/websockets`, `@nestjs/config`, `@nestjs/event-emitter`, `@nestjs/schedule`, `@nestjs/throttler`, `@nestjs/resilience` (timeouts/retries).
- **Validación:** Usamos `class-validator` + `ValidationPipe` global (compatible con esta versión; también soporta Standard Schema/Zod si se requiere).
- **Punto de entrada:** `src/main.ts` levanta en `PORT` (default `3000`); `src/app.module.ts` es el módulo raíz.

## Reglas Obligatorias de Riwi Social

1. **TypeORM:** `synchronize: false` siempre. Todo cambio de esquema requiere migración versionada en `src/database/migrations/`.
2. **Slim Controllers & DTOs:** Validar todo payload con `ValidationPipe` (`class-validator`). Nunca exponer Entities ni campos sensibles (`password_hash`, `messages.is_flagged`).
3. **Concurrencia y Reglas Críticas (`docs/BUSINESS_RULES.md`):**
   - `RN-01`: Transacción ACID + lock pesimista (`SELECT ... FOR UPDATE`) + índice parcial único para evitar doble PI activo; cancelar `PENDING` en otros PIs al aprobar.
   - `RN-03`: Liderazgo rotativo inhabilita para **toda la cohorte**.
   - `RN-04`: Alerta a TL `DEV` cuando el líder cierra la inscripción del equipo (`PATCH /projects/:id/close-recruitment`).
   - `RN-05`: Baja de líder reasigna automáticamente al miembro más antiguo pendiente de confirmación del TL `DEV`.
   - `RN-06`: `CohortIsolationGuard` deriva `cohort_id` del JWT (`TL HSE` tiene acceso transversal a todos los clanes).
   - `RN-07`: Graduación en bloque a `GRADUATE` con opción `excludeUserIds[]` / cambio individual.
   - `RN-08`: Ventana de edición de post de 10 minutos (`403` pasado el umbral).
   - `RN-09`: `UNDER_REVIEW` oculto del feed hasta aprobación; purga Cron de `REPORTED` a 15 días preservando `post_content_snapshot` (`ON DELETE SET NULL`).
   - `RN-10`: Moderación silenciosa asíncrona en chat sin censura.
   - `RN-12`: Solo `CODER` activo inicia chat 1 a 1 con `GRADUATE`.
   - `RN-13`: `CvAccessGuard` estricto (dueño, `TL`, `ADMIN`, o token shortlist vigente de 7 días).
   - `RN-14`: Fallback automático `bio_en -> bio_es`.
4. **Verificación:** Correr `npx tsc --noEmit`, `npm run build` y `npm test` (Vitest) antes de cerrar cada tarea.
