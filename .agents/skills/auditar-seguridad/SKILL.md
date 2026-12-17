---
name: auditar-seguridad
description: >-
  Performs a security and business-rule audit across NestJS controllers,
  services, Guards, and AI integrations in riwi-social-backend. Use before
  merging PRs or closing critical HUs.
---

# Auditoría de Seguridad y Reglas — Riwi Social Backend

Revisa sistemáticamente los archivos modificados en busca de:

1. **Endpoints sin protección:** Ninguna ruta privada puede omitir `@UseGuards(JwtAuthGuard, ...)`.
2. **Fuga de datos / Entities:** Ningún controlador retorna Entities de TypeORM ni expone `password_hash` o `messages.is_flagged` a coders.
3. **Aislamiento de Cohortes (`RN-06`):** Ninguna consulta confía en `cohortId` del query param sin validarlo contra el JWT (salvo `ADMIN` y acceso transversal de `TL HSE`).
4. **Privacidad de CV (`RN-13`):** `GET /api/v1/users/:id/cv` protegido por `CvAccessGuard`.
5. **Privacidad hacia IA:** Ningún prompt enviado a `AiModerationProvider` contiene PII (nombres, correos, IDs).
6. **TypeORM Seguro:** `synchronize: false` intacto en `data-source.ts` y `database.config.ts`.
7. **Concurrencia:** Aprobación de miembros de PI usa transacción + lock pesimista (`RN-01`).
