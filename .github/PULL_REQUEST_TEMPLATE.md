## Descripción

- **HU relacionada:** `HU-XX`
- **Resumen del cambio:**

## Checklist de Arquitectura y Reglas (Riwi Social)

- [ ] Alineado con `contracts/api-and-events.md` (rutas `/api/v1`, DTOs en `camelCase`, enums exactos).
- [ ] Reglas de negocio aplicables verificadas (`RN-01`..`RN-14` en `docs/BUSINESS_RULES.md`).
- [ ] **Controladores delgados:** sin queries ni lógica de negocio en controllers; validación con DTOs y `ValidationPipe`.
- [ ] **Sin fuga de datos:** ningún endpoint retorna Entities directamente ni expone `password_hash` o `messages.is_flagged`.
- [ ] **Base de datos segura:** `synchronize: false` intacto; cambios de esquema con migración TypeORM versionada en `src/database/migrations/`.
- [ ] **Concurrencia / Transacciones:** `DataSource.transaction` + `SELECT ... FOR UPDATE` aplicado si afecta cupos o múltiples tablas (`RN-01`, `RN-05`, `RN-07`, `RF-16`).
- [ ] **Seguridad e IA:** Guards aplicados (`JwtAuthGuard`, `RolesGuard`, `CohortIsolationGuard`, `CvAccessGuard`, `ShortlistTokenGuard`) y llamadas a `AiModerationProvider` sin PII + timeout `2.5s`.
- [ ] **ESM estricto y Vitest:** imports relativos terminan en `.js`, se usa `import.meta.dirname` (sin `__dirname`) y mocks con `vi.fn()`.

## Verificación Ejecutada

- [ ] `npm run check:rules`
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run format:check`
- [ ] `npm test`
- [ ] `npm run test:e2e`
- [ ] `npm run build`
