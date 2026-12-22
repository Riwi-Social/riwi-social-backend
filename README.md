# Riwi Social Backend

Backend de Riwi Social construido con NestJS, TypeScript, PostgreSQL y TypeORM.
El proyecto usa un monolito modular con adaptación hexagonal pragmática:
controllers delgados, servicios de aplicación, puertos y adaptadores de
persistencia/integraciones.

## Tecnologías implementadas

- NestJS 12 y TypeScript estricto.
- Node.js ESM (`"type": "module"`); imports relativos con extensión `.js`.
- PostgreSQL y TypeORM; `synchronize: false`.
- Migraciones versionadas con TypeORM CLI.
- JWT con Passport, bcrypt y guards de autenticación/roles.
- `class-validator`, `class-transformer` y Swagger/OpenAPI.
- Vitest para unit tests y pruebas E2E.
- PDFKit para generación de CV.
- AWS SDK S3 para URLs presignadas.
- Sharp como optimización local de imágenes.

## Requisitos

- Node.js compatible con las dependencias del proyecto.
- npm.
- PostgreSQL accesible por variables de entorno.
- Opcional: credenciales AWS S3 para el flujo de almacenamiento.

## Configuración

Copiar la configuración de ejemplo:

```bash
cp .env.example .env
```

Variables principales:

```dotenv
PORT=3000
CORS_ORIGIN=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=riwi_user
DB_PASSWORD=riwi_password
DB_NAME=riwi_social
DB_SSL=false
DB_LOGGING=false

JWT_SECRET=change-me
JWT_EXPIRES_IN=1d
```

El proyecto puede apuntar a PostgreSQL local o Supabase mediante `DB_*`. Para
Supabase suele ser necesario configurar `DB_SSL=true`.

## Levantar el backend

```bash
npm install
npm run migration:run
npm run seed
npm run start:dev
```

No hay un `docker-compose.yml` incluido en el estado actual del repositorio,
por lo que PostgreSQL debe levantarse por Docker localmente, un servicio externo
o estar conectado mediante las variables de entorno.

URL local por defecto:

- API: `http://localhost:3000/api/v1`
- Swagger: `http://localhost:3000/api/docs`

## Comandos

| Comando                                  | Uso                                          |
| ---------------------------------------- | -------------------------------------------- |
| `npm run start:dev`                      | Servidor de desarrollo con watch.            |
| `npm run start:prod`                     | Servidor compilado.                          |
| `npm run build`                          | Compila NestJS.                              |
| `npm run typecheck`                      | Ejecuta TypeScript sin emitir archivos.      |
| `npm run lint`                           | Ejecuta oxlint sobre `src/` y `test/`.       |
| `npm run format:check`                   | Comprueba Prettier.                          |
| `npm test`                               | Ejecuta unit tests con Vitest.               |
| `npm run test:e2e`                       | Ejecuta tests E2E con Vitest.                |
| `npm run check:rules`                    | Verifica reglas específicas del repositorio. |
| `npm run migration:run`                  | Aplica migraciones pendientes.               |
| `npm run migration:revert`               | Revierte la última migración.                |
| `npm run migration:generate -- <Nombre>` | Genera una migración.                        |
| `npm run seed`                           | Ejecuta seeds.                               |

## Endpoints implementados

Todos los endpoints usan el prefijo global `/api/v1`, salvo Swagger.

### Auth

| Método | Ruta                    | Acceso  |
| ------ | ----------------------- | ------- |
| `POST` | `/auth/login`           | Público |
| `GET`  | `/auth/me`              | JWT     |
| `POST` | `/auth/change-password` | JWT     |

### Users

| Método  | Ruta                        | Acceso                                                           |
| ------- | --------------------------- | ---------------------------------------------------------------- |
| `POST`  | `/users`                    | `ADMIN`                                                          |
| `POST`  | `/users/bulk-upload`        | `ADMIN`                                                          |
| `PATCH` | `/users/:id/status`         | `ADMIN`                                                          |
| `GET`   | `/users/:id/cv?lang=es\|en` | Propietario, TL, ADMIN o shortlist vigente según `CvAccessGuard` |

### Cohorts

| Método | Ruta                    | Acceso  |
| ------ | ----------------------- | ------- |
| `POST` | `/cohorts/:id/graduate` | `ADMIN` |

### Projects

| Método  | Ruta                                | Acceso                     |
| ------- | ----------------------------------- | -------------------------- |
| `PATCH` | `/projects/:id/leader-confirmation` | TL `DEV` asignado al grupo |

## Alcance pendiente o no expuesto por API

Los contratos pueden describir historias adicionales que todavía no tienen
controladores implementados en este estado del repositorio:

- Crear, listar y editar cohortes.
- Crear grupos académicos y asignar TL por área.
- Crear/listar/gestionar proyectos y membresías por API.
- Directorio de exploración de coders.
- Feed, moderación, comunicación y notificaciones mediante módulos completos.
- Empleabilidad, shortlists y showcase completos.
- Storage presignado: el módulo existe, pero no está registrado en `AppModule`
  en el estado actual y por tanto no se considera disponible desde la API.

Las carpetas [src/modules](./src/modules) pueden contener entidades, módulos
parcialmente implementados o marcadores; no deben interpretarse como endpoints
disponibles hasta que exista un controller registrado.

## Arquitectura

```text
src/
├── app.module.ts
├── main.ts
├── common/       # Decorators, guards, filtros e interceptores
├── config/
├── database/
│   ├── migrations/
│   ├── seeds/
│   └── data-source.ts
├── integrations/ # Storage, PDF y otros adaptadores externos
├── modules/
│   ├── academic/
│   ├── auth/
│   ├── users/
│   ├── projects/
│   ├── feed/
│   └── communication/
└── shared/
```

Las reglas TypeORM obligatorias son `synchronize: false` y cambios de esquema
mediante migraciones. Los controllers deben permanecer delgados y no exponer
Entities directamente.

## Migraciones

Ejemplo:

```bash
npm run migration:run
npm run typeorm -- migration:show
```

Antes de migrar una base compartida/Supabase, confirmar variables `DB_*`, entorno
y respaldo. No ejecutar migraciones de desarrollo directamente contra producción
sin aprobación.
