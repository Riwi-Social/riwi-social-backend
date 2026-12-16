---
description: Reglas estrictas de arquitectura y persistencia Backend (NestJS, TypeORM, PostgreSQL) para Riwi Social.
---

# Reglas Backend — Riwi Social (NestJS + TypeORM)

1. **Controladores Delgados (Slim Controllers):**
   - Solo validación de DTOs (`ValidationPipe` global con `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`), aplicación de Guards y llamada al Service.
   - Nunca retornar Entities de TypeORM; exponer siempre DTOs tipados (nunca incluir `password_hash` ni `is_flagged`).
2. **Base de Datos y Transacciones:**
   - `synchronize: false` obligatorio en todos los entornos.
   - Usar `DataSource.transaction` en operaciones que afecten múltiples tablas o cupos (`RN-01`, `RN-05`, `RN-07`, `RF-02` CSV, `RF-16` badges).
   - Para `RN-01`, combinar `SELECT ... FOR UPDATE` con el índice parcial único en PostgreSQL.
3. **Fronteras Intermodulares:**
   - Prohibidas dependencias circulares (`forwardRef` solo como último recurso justificado).
   - Comunicación entre módulos mediante servicios exportados o `@nestjs/event-emitter` para efectos colaterales asíncronos (ej. notificaciones).
4. **Sesión y Enums:**
   - Validar siempre `user.status === 'ACTIVE'` al autenticar JWT para bloquear cuentas desactivadas.
   - Enums estrictos según `contracts/api-and-events.md` (`ProjectRole: LEADER | DEVELOPER`, `TlArea: DEV | HSE | ENGLISH`).
5. **Alcance de Team Leaders:**
   - `TL (DEV)`: 1 grupo asignado normalmente; único autorizado a `complete` PI y confirmación de líder (`RN-05`).
   - `TL (ENGLISH)`: soporte para múltiples grupos asignados.
   - `TL (HSE)`: acceso transversal de lectura/gestión a todos los clanes sin asignación fija.
