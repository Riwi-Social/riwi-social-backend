---
description: Reglas obligatorias de CI/CD, calidad de código, checks automatizados y despliegue seguro en GitHub Actions y AWS EC2 para Riwi Social Backend.
---

# Reglas de CI/CD y Calidad — Riwi Social Backend

1. **Verificación Local Obligatoria (Pre-Commit / Pre-PR):**
   - Antes de abrir o actualizar un Pull Request, ejecutar `npm run verify` (o sus pasos individuales):
     - `npm run check:rules`: valida reglas estáticas del proyecto (sin `synchronize: true`, sin `__dirname`/`__filename`/`require`, sin `jest.*`, sin secretos ni `.env` versionados, y validación de `Dockerfile`/`docker-compose.yml` cuando existan).
     - `npm run typecheck` (`tsc --noEmit`): compilación estricta (`strict: true`, ESM `nodenext`).
     - `npm run lint`: análisis estático con `oxlint --type-aware src/ test/`.
     - `npm run format:check`: formato consistente con Prettier (`src/**/*.ts` y `test/**/*.ts`).
     - `npm test` y `npm run test:e2e`: pruebas unitarias y E2E con Vitest (`vi.fn()`).
     - `npm run build`: compilación de producción (`nest build`).
2. **Checks Obligatorios en GitHub Actions (`.github/workflows/ci-cd.yml`):**
   - Se ejecutan en todo `pull_request` hacia `main` o `develop` y en `push` a `main` / `develop`.
   - Jobs bloqueantes: `quality` (reglas del proyecto, typecheck, lint, format), `tests` (unitarias con cobertura + E2E), `security` (`npm audit --omit=dev --audit-level=high` + detección de archivos `.env` rastreados) y `build` (`nest build` + validación Docker/Compose cuando existan `Dockerfile` o `docker-compose.yml`).
   - Usar `permissions: contents: read` por defecto (principio de mínimo privilegio) y `concurrency` que cancele PRs obsoletos sin cancelar despliegues en curso sobre `main`.
3. **Reglas de Despliegue Continuo (CD → AWS EC2):**
   - El job `deploy` solo corre en `push` a `main`, tras aprobar todos los jobs anteriores, usando el entorno `production` y únicamente cuando existan `Dockerfile` y `docker-compose.yml` (`HU-02`).
   - Prohibido versionar credenciales AWS, llaves privadas o archivos `.env`; usar exclusivamente GitHub Secrets (`EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`) e IAM Instance Profile en EC2.
   - Ejecutar migraciones TypeORM (`npm run migration:run` cuando esté configurado) manteniendo siempre `synchronize: false`.
4. **Reglas de Pull Requests y Ramas:**
   - Todo PR debe completar `.github/PULL_REQUEST_TEMPLATE.md` verificando alineación con `contracts/api-and-events.md` y reglas `RN-01` a `RN-14`.
   - Prohibido hacer force-push a `main` o `develop` o fusionar PRs con checks fallidos.
