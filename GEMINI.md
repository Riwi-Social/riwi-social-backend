# Contexto del Proyecto — Riwi Social Backend (MVP 3 Semanas)

## Stack y Arquitectura

- **Framework:** NestJS (ESM only: imports relativos terminan en `.js`, usar `import.meta.dirname` en lugar de `__dirname`) + TypeScript (`strict: true`) + TypeORM (`synchronize: false`) + PostgreSQL (Amazon RDS) + Socket.IO + Vitest (`vi.fn()`, no `jest.fn()`). Docs oficiales: `https://docs.nestjs.com/llms.txt`.
- **Patrón:** Monolito Modular en `src/modules/` + Ports & Adapters en `src/integrations/` (`storage`, `ai`, `pdf`, `jitsi`).
- **Infraestructura MVP:** Amazon EC2 (Docker Compose + Nginx SSL/WS Upgrade + Certbot), Amazon RDS PostgreSQL (subred privada), S3 + CloudFront + AWS Lambda Sharp (con fallback local en NestJS).
- **Fuentes de verdad:** `contracts/api-and-events.md` y `docs/BUSINESS_RULES.md`.

## Restricciones Innegociables

1. **Base de datos:** Nunca activar `synchronize: true`. Todo cambio de esquema requiere una migración TypeORM versionada en `src/database/migrations/`.
2. **Controladores delgados:** Prohibida lógica de negocio o queries en controladores. Usar siempre DTOs validados con `ValidationPipe` global (`class-validator` / `class-transformer`) y nunca retornar Entities directamente (nunca exponer `password_hash` ni `messages.is_flagged` a coders).
3. **Transacciones ACID:** Obligatorio `DataSource.transaction` + `SELECT ... FOR UPDATE` cuando se afecten cupos o múltiples tablas (`RN-01`, `RN-05`, `RN-06`, `RN-07`, `RF-16`).
4. **Aislamiento y Privacidad:** Filtrar siempre por `cohort_id` / `academic_group_id` del JWT (`CohortIsolationGuard`, `RN-06`). `TL HSE` tiene acceso transversal a todos los clanes. El CV en PDF solo es accesible vía `CvAccessGuard` (`RN-13`).
5. **IA y Privacidad:** En llamadas a `AiModerationProvider`, enviar solo el texto sin PII (sin nombres, correos ni IDs). En posts: timeout `2.5s` con fail-safe `UNDER_REVIEW` (oculto). En chat: análisis asíncrono silencioso sin censura (`RN-10`).
6. **WebSockets:** En el MVP, Socket.IO se limita a Chat (`NEW_MESSAGE`) y Notificaciones (`NEW_NOTIFICATION`).
7. **Verificación obligatoria:** Ejecutar `npx tsc --noEmit`, `npm run build` y `npm test` (Vitest) antes de cerrar cualquier HU.
