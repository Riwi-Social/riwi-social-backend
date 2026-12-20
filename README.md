# Riwi Social — Backend (`riwi-social-backend`)

Backend oficial de **Riwi Social**, desarrollado bajo una arquitectura de **Monolito Modular** con NestJS, TypeScript en modo estricto y PostgreSQL. Centraliza la lógica de negocio, seguridad, tiempo real y persistencia para conectar a coders, egresados, Team Leaders (TLs) y el equipo de empleabilidad de Riwi.

---

## Stack Tecnológico

- **Framework:** NestJS + TypeScript (`strict: true`, módulo nativo **Node ESM** `"type": "module"`)
- **Base de Datos y ORM:** PostgreSQL 16 + TypeORM (`synchronize: false`)
- **Infraestructura Local:** Docker & Docker Compose
- **Seguridad y Validación:** `bcrypt`, `class-validator`, `class-transformer`
- **Documentación API:** Swagger / OpenAPI (`/api/docs`)

---

## Puesta en Marcha (Onboarding)

1. **Clonar el repositorio y ubicarse en la rama `develop`:**

   ```bash
   git clone https://github.com/Riwi-Social/riwi-social-backend.git
   cd riwi-social-backend
   git checkout develop
   npm install
   ```

2. **Configurar variables de entorno:**
   Copia el archivo de ejemplo y ajusta tus credenciales locales:

   ```bash
   cp .env.example .env
   ```

3. **Levantar la base de datos PostgreSQL en Docker:**

   ```bash
   docker compose up -d
   ```

4. **Ejecutar migraciones y poblar datos iniciales (_Seeds_):**

   ```bash
   npm run migration:run
   npm run seed
   ```

5. **Iniciar el servidor en modo desarrollo:**
   ```bash
   npm run start:dev
   ```

---

## Arquitectura y Estructura de Carpetas (`src/`)

El proyecto sigue una arquitectura de **Monolito Modular** orientada por dominios de negocio:

```text
src/
├── config/                  # Configuración tipada de variables de entorno (database.config.ts)
├── database/                # Capa de persistencia explícita
│   ├── data-source.ts       # Instancia DataSource para CLI de TypeORM (synchronize: false)
│   ├── migrations/          # Migraciones SQL versionadas en TypeScript
│   └── seeds/               # Scripts idempotentes de población inicial (run-seed.ts)
├── modules/                 # Dominios funcionales aislados
│   ├── academic/            # Cohortes, grupos académicos (clanes/rutas) y asignación de TLs
│   ├── users/               # Usuarios, roles, perfiles bilingües y permisos
│   ├── feed/                # Muro general y por grupo, comentarios, likes y reportes
│   ├── projects/            # Proyectos integradores/generales y gestión de integrantes
│   ├── communication/       # Chat 1:1 y grupal (Socket.IO) y notificaciones
│   └── employability/       # Shortlists de talento y tokens públicos de visualización
├── shared/                  # Recursos transversales
│   └── enums/               # Enums oficiales del dominio alineados con los contratos
└── main.ts                  # Bootstrap, ValidationPipe global, CORS y Swagger
```

---

## Comandos Útiles

| Comando                    | Descripción                                                                                 |
| :------------------------- | :------------------------------------------------------------------------------------------ |
| `npm run start:dev`        | Inicia el servidor NestJS en modo observación (_watch_).                                    |
| `npm run migration:run`    | Aplica las migraciones pendientes en PostgreSQL.                                            |
| `npm run migration:revert` | Revierte la última migración ejecutada.                                                     |
| `npm run seed`             | Ejecuta el script idempotente de semillas (`ADMIN`, cohortes, grupos, `skills` y `badges`). |
| `npm run build`            | Compila el proyecto TypeScript a JavaScript en `dist/`.                                     |

---

## Flujo de Trabajo Git y Convenciones

- **Ramas base:** `main` (producción) y `develop` (integración).
- **Ramas de trabajo:** Siempre desde `develop` usando `kebab-case` en inglés:
  - `feat/hu-03-typeorm-migrations-seeds`
  - `fix/hu-05-auth-token-refresh`
- **Commits (_Conventional Commits_):** En inglés y formato imperativo:
  - `feat(database): add initial schema migration with check constraints and indexes`
  - `feat(database): add idempotent seeds for admin, cohorts, groups, skills and badges`

---

## Historial Técnico: Hitos Implementados y Resolución de Errores

Durante la configuración inicial y el desarrollo de la capa de datos (`[HU-01]` y `[HU-03]`), se implementaron decisiones arquitectónicas clave y se resolvieron incidencias propias de entornos modernos con **Node ESM + TypeORM**:

### 1. Implementación Realizada

- **Configuración Segura (`synchronize: false`):** Se desactivó la sincronización automática de TypeORM tanto en tiempo de ejecución (`AppModule`) como en CLI (`data-source.ts`) para garantizar cambios controlados mediante migraciones versionadas.
- **Esquema Relacional Robusto:** Se creó la migración inicial (`InitialSchema`) con tipos `ENUM` nativos en PostgreSQL, restricciones de integridad `CHECK` (ej. `end_date >= start_date`, `max_team_size >= min_team_size`), reglas explícitas `ON DELETE` (`CASCADE`, `SET NULL`, `RESTRICT`), índices compuestos para consultas de feed/mensajería e índices parciales únicos.
- **Seeds Idempotentes:** Se implementó `src/database/seeds/run-seed.ts` dentro de una transacción ACID (`QueryRunner`), permitiendo ejecutar `npm run seed` múltiples veces sin duplicar registros ni romper claves únicas.

### 2. Errores Encontrados y Soluciones Aplicadas

#### A. `ERR_MODULE_NOT_FOUND` al ejecutar scripts TypeScript bajo Node ESM

- **Causa:** Al tener `"type": "module"` en `package.json`, Node.js exige resoluciones de módulos ESM estrictas. Ejecutar `ts-node` de forma tradicional fallaba al no encontrar archivos importados sin la extensión `.js` explícita.
- **Solución:**
  1. Se actualizaron todas las importaciones relativas en TypeScript para incluir la extensión `.js` (ej. `import { AppDataSource } from '../data-source.js'`).
  2. Se configuraron los scripts de `package.json` (`typeorm` y `seed`) utilizando el cargador ESM nativo: `node --loader ts-node/esm`.

#### B. Dependencia Circular en Entidades (`ReferenceError: Cannot access 'Cohort' before initialization`)

- **Causa:** En modo ESM, los módulos se evalúan estrictamente en orden de importación. La relación bidireccional entre `Cohort` (`@OneToMany`) y `AcademicGroup` (`@ManyToOne`) provocaba que `AcademicGroup` intentara leer la referencia de clase `Cohort` en los metadatos del decorador antes de que `cohort.entity.ts` terminara de inicializarse. Intentar resolverlo con `import type` generó errores de compilación (`TS1361` / `TS7053`) porque TypeORM requiere referencias en tiempo de ejecución.
- **Solución:** Se mantuvieron las importaciones normales para el tipado estricto de TypeScript, pero se reemplazaron las referencias directas de clase dentro de los decoradores relacionales por **referencias basadas en cadenas de texto (_string-based entity references_)**:
  - En `Cohort`: `@OneToMany('AcademicGroup', 'cohort')`
  - En `AcademicGroup`: `@ManyToOne('Cohort', 'academicGroups', { onDelete: 'CASCADE' })`
    Esto desacopla la evaluación en tiempo de carga del módulo mientras TypeORM resuelve la relación dinámicamente al inicializar el `DataSource`.

#### C. `QueryFailedError: relation "cohorts" does not exist` (`42P01`) al correr Seeds

- **Causa:** Al conectar `run-seed.ts` contra una instancia nueva de PostgreSQL con `synchronize: false`, las tablas aún no existían porque la migración inicial no había sido aplicada.
- **Solución:** Se estableció el orden obligatorio de inicialización de entorno: levantar PostgreSQL (`docker compose up -d`), ejecutar las migraciones pendientes (`npm run migration:run`) y finalmente poblar los datos base (`npm run seed`).
