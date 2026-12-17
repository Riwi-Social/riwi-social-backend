---
name: implementar-hu
description: >-
  Standard end-to-end procedure to implement a Backend User Story (HU-01 to
  HU-32) in riwi-social-backend. Use whenever asked to implement or build a
  specific HU.
---

# Procedimiento Estándar para Implementar una HU (Backend)

1. **Lectura de Contexto:**
   - Revisa la `HU-XX` en `docs/PRODUCT_BACKLOG.md` (o `PRODUCT_BACKLOG.md`), las reglas aplicables en `docs/BUSINESS_RULES.md` y los contratos en `contracts/api-and-events.md`.
2. **Plan Breve antes de Codificar:**
   - Lista entidades, migraciones, DTOs, Guards, servicios y tests a crear/modificar.
   - Verifica qué reglas (`RN-01`..`RN-14`) y transacciones ACID se ven involucradas.
3. **Implementación:**
   - Activa las skills correspondientes (`nestjs-module-scaffolder`, `typeorm-safe-migration`, `riwi-guard-authorizer`, `socketio-contract-handler`, `ai-moderation-provider`, `aws-ec2-deploy-check`).
4. **Verificación Obligatoria:**
   - Ejecuta `npx tsc --noEmit`, `npm run build` y los tests unitarios/integración del módulo (`npm run test`).
   - Verifica que `synchronize` sigue en `false` y que ningún endpoint expone Entities o campos sensibles.
