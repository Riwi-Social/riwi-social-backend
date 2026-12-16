# GitHub Copilot Instructions — Riwi Social Backend

Sigue estrictamente `AGENTS.md`, `contracts/api-and-events.md` y `docs/BUSINESS_RULES.md`.

- Usa **NestJS + TypeScript estricto (`strict: true`) + TypeORM (`synchronize: false`) + PostgreSQL**.
- Organiza el dominio en `src/modules/<dominio>/` y adaptadores externos en `src/integrations/` (`storage`, `ai`, `pdf`, `jitsi`).
- Mantén controladores delgados; nunca pongas lógica de negocio ni queries en controllers.
- Nunca retornes Entities directamente; mapea siempre a DTOs de salida.
- Usa `DataSource.transaction` para operaciones multi-tabla o críticas (`RN-01`, `RN-05`, `RN-07`, `RF-16`).
- Respeta los enums exactos de `contracts/api-and-events.md` (`ProjectRole: LEADER | DEVELOPER`, `TlArea: DEV | HSE | ENGLISH`, etc.).
- No envíes PII al proveedor de IA; aplica timeout de `2.5s` con fail-safe `UNDER_REVIEW` en publicaciones.
