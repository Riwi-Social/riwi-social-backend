---
name: nestjs-module-scaffolder
description: >-
  Scaffolds or extends a modular NestJS domain module in src/modules/<domain>/
  following Riwi Social's slim controller, DTO validation, cohesive service, and
  zero circular dependency rules. Use when adding endpoints or domain modules.
---

# NestJS Module Scaffolder — Riwi Social

## Target Structure

```text
src/modules/<domain>/
├── <domain>.module.ts
├── controllers/       # Slim controllers (DTO validation, Guards, Service call)
├── services/          # Business rules (RN-01..RN-14), ACID transactions
├── dto/               # Request/Response DTOs with class-validator & Swagger decorators
└── entities/          # TypeORM entities (UUID PK, snake_case columns)
```

## Steps

1. Review `contracts/api-and-events.md` and `docs/BUSINESS_RULES.md` for endpoints, HTTP error codes, and business rules.
2. Create Request DTOs with `class-validator` decorators and Response DTOs (never return TypeORM entities directly).
3. Implement service logic using `DataSource.transaction` for multi-table writes and `@nestjs/event-emitter` for async side effects (like notifications).
4. Keep controllers thin and apply `@UseGuards(JwtAuthGuard, ...)` + `@Roles(...)`.
5. Register the module in `src/app.module.ts` and verify zero circular imports.
6. Run `npx tsc --noEmit` and `npm run build`.
