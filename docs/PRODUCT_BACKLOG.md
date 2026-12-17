# Product Backlog e Historias de Usuario — Riwi Social (MVP)

**Fuente:** `Arquitectura de Software - Riwi Social (Blueprint Técnico v2.3).docx` (SRS v2.3 — Diciembre 2026)  
**Stack:** React 19 + TypeScript + Tailwind CSS v4 + TanStack Query + Zustand | NestJS + TypeScript + TypeORM + Socket.IO | PostgreSQL (RDS) | AWS (S3, CloudFront, EC2, Lambda + Sharp) | Jitsi Meet IFrame API | IA Moderación  
**Equipo:** 5 desarrolladores — **Horizonte MVP:** 3 semanas (21 días / Fases 0 a 5)

---

## Propuesta de Organización para Trello (por confirmar)

Cuando apruebes este documento, propongo crear/organizar el tablero de Trello así:

- **Listas:**
  1. `📋 Product Backlog` (o divididas por `Fase 0` a `Fase 5` si prefieres ver el roadmap)
  2. `🔜 Sprint Actual / Por Hacer`
  3. `🚧 En Progreso`
  4. `👀 En Revisión / QA`
  5. `✅ Hecho`
  6. `🧊 Post-MVP (Fase 2)`
- **Etiquetas (Labels):** Por módulo (`M0: Infra/Base`, `M1: Identidad`, `M2: Feed & IA`, `M3: Proyectos`, `M4: Comunicación`, `M5: Empleabilidad`, `QA & Cierre`), prioridad (`Crítica`, `Alta`, `Media`) y capa técnica (`Backend`, `Frontend`, `Infra/DevOps`, `QA`).
- **Tarjetas:** Cada `HU-XX` será una tarjeta con su descripción, criterios de aceptación y un **Checklist técnico** listo para marcar avances.

---

## Resumen del Backlog

| Fase         | Días  | Módulo / Épica                               | Historias de Usuario | Requerimientos Cubiertos                         |
| :----------- | :---: | :------------------------------------------- | :------------------- | :----------------------------------------------- |
| **Fase 0**   |  1–3  | Épica 0: Infraestructura y Base Técnica      | `HU-01` a `HU-05`    | RNF-01 a RNF-05, RF-03/08 (Media)                |
| **Fase 1**   |  4–7  | Épica 1: Identidad, Perfiles y Gobernanza    | `HU-06` a `HU-13`    | RF-01 a RF-07, RN-05, RN-06, RN-07, RN-13, RN-14 |
| **Fase 2**   | 8–11  | Épica 2: Feed Segmentado y Moderación IA     | `HU-14` a `HU-18`    | RF-08 a RF-12, RN-06, RN-08, RN-09, RN-11        |
| **Fase 3**   | 12–15 | Épica 3: Proyectos Integradores y Badges     | `HU-19` a `HU-22`    | RF-13 a RF-16, RN-01 a RN-04                     |
| **Fase 4**   | 16–19 | Épica 4: Comunicación en Tiempo Real y Jitsi | `HU-23` a `HU-26`    | RF-17 a RF-20, RN-10, RN-11, RN-12               |
| **Fase 4**   | 16–19 | Épica 5: Buscador de Talento y Empleabilidad | `HU-27` a `HU-29`    | RF-21, RF-23, RN-13, RN-14                       |
| **Fase 5**   | 20–21 | Épica 6: Estabilización, QA y Sustentación   | `HU-31` a `HU-32`    | RNF-01 a RNF-05, Pruebas E2E/Concurrencia        |
| **Post-MVP** |   —   | Fuera de alcance MVP (Fase 2)                | `HU-30`              | RF-22                                            |

---

## Matriz de Responsables Confirmada (Equipo de 5)

| HU      |   Fase   | Backend / Infra / IA                                              | Frontend                                          |
| :------ | :------: | :---------------------------------------------------------------- | :------------------------------------------------ |
| `HU-01` |  Fase 0  | **Sebastian** (CI/CD, contratos) + **Camilo** (NestJS base)       | **Sebastian** (React base)                        |
| `HU-02` |  Fase 0  | **Sebastian** (AWS EC2, RDS, S3, CloudFront, Nginx)               | —                                                 |
| `HU-03` |  Fase 0  | **Camilo** (TypeORM, migraciones, seeds)                          | —                                                 |
| `HU-04` |  Fase 0  | —                                                                 | **Sebastian** (Layouts 3 cols, Zustand, TanStack) |
| `HU-05` |  Fase 0  | **Samuel** (Lambda Sharp) + **Camilo** (Presigned URL)            | **Sebastian** (`useS3Upload`)                     |
| `HU-06` |  Fase 1  | **Omar**                                                          | **Omar**                                          |
| `HU-07` |  Fase 1  | **Camilo**                                                        | **Sebastian**                                     |
| `HU-08` |  Fase 1  | **Camilo**                                                        | **Omar**                                          |
| `HU-09` |  Fase 1  | **Jonathan**                                                      | **Jonathan**                                      |
| `HU-10` |  Fase 1  | **Samuel** (`PdfGeneratorService`) + **Camilo** (`CvAccessGuard`) | **Jonathan**                                      |
| `HU-11` |  Fase 1  | **Omar**                                                          | **Omar**                                          |
| `HU-12` |  Fase 1  | **Camilo**                                                        | **Omar**                                          |
| `HU-13` |  Fase 1  | **Camilo**                                                        | **Jonathan**                                      |
| `HU-14` |  Fase 2  | **Camilo**                                                        | **Jonathan**                                      |
| `HU-15` |  Fase 2  | **Jonathan**                                                      | **Jonathan**                                      |
| `HU-16` |  Fase 2  | **Jonathan**                                                      | **Jonathan**                                      |
| `HU-17` |  Fase 2  | **Samuel** (IA síncrona 2.5s + reportes)                          | **Jonathan**                                      |
| `HU-18` |  Fase 2  | **Samuel** (Cola + Few-Shot + Cron 15d)                           | **Omar**                                          |
| `HU-19` |  Fase 3  | **Camilo**                                                        | **Omar**                                          |
| `HU-20` |  Fase 3  | **Camilo** (Lock `RN-01` + Alerta TL DEV)                         | **Omar**                                          |
| `HU-21` |  Fase 3  | **Omar**                                                          | **Omar**                                          |
| `HU-22` |  Fase 3  | **Omar**                                                          | **Omar**                                          |
| `HU-23` |  Fase 4  | **Camilo** (Socket.IO Gateway + Chat)                             | **Sebastian**                                     |
| `HU-24` |  Fase 4  | **Samuel** (Worker IA Chat silencioso)                            | —                                                 |
| `HU-25` |  Fase 4  | **Samuel** (Jitsi metadata)                                       | **Sebastian** (Jitsi + Excalidraw)                |
| `HU-26` |  Fase 4  | **Sebastian** (Notifications + EventEmitter)                      | **Sebastian**                                     |
| `HU-27` |  Fase 4  | **Omar**                                                          | **Omar**                                          |
| `HU-28` |  Fase 4  | **Omar**                                                          | **Omar**                                          |
| `HU-29` |  Fase 4  | **Sebastian** (`ShortlistTokenGuard` + Showcase API)              | **Sebastian**                                     |
| `HU-30` | Post-MVP | **Samuel** _(Fase 2)_                                             | —                                                 |
| `HU-31` |  Fase 5  | **Camilo** + **Samuel**                                           | **Jonathan** + **Omar**                           |
| `HU-32` |  Fase 5  | **Todo el equipo** (coordina **Sebastian**)                       | **Todo el equipo** (coordina **Sebastian**)       |

---

## Épica 0: Infraestructura, Repositorios y Base Técnica (Fase 0 — Días 1 a 3)

### HU-01: Configuración de repositorios y pipelines CI/CD

- **Fase:** Fase 0 | **Prioridad:** Crítica | **Trazabilidad:** RNF-04, RNF-05, ADR-02
- **Historia:** Como **Equipo de Desarrollo**, quiero contar con los repositorios `riwi-social-frontend` y `riwi-social-backend` configurados con TypeScript estricto y GitHub Actions, para trabajar en paralelo con despliegues automatizados y contratos sincronizados.
- **Criterios de Aceptación:**
  - Existen ambos repositorios con estructura modular definida (monolito modular en NestJS y feature-based en React 19).
  - `tsconfig.json` en ambos proyectos tiene `strict: true`.
  - Existe el archivo de contratos compartidos (`contracts/api-and-events.md`).
  - Pipeline en GitHub Actions ejecuta lint/build en cada PR y despliegue automático en push a `main` (S3 para front, SSH+Docker para back).
- **Checklist Técnico:**
  - [ ] Inicializar `riwi-social-backend` (NestJS + TypeScript estricto + ESLint/Prettier).
  - [ ] Inicializar `riwi-social-frontend` (React 19 + Vite + TypeScript + Tailwind CSS v4).
  - [ ] Configurar `ValidationPipe` global (`class-validator` / `class-transformer`), CORS y Swagger en `main.ts`.
  - [ ] Crear workflows de GitHub Actions y configurar GitHub Secrets.

### HU-02: Provisión de infraestructura base en AWS

- **Fase:** Fase 0 | **Prioridad:** Crítica | **Trazabilidad:** RNF-04, ADR-09
- **Historia:** Como **Arquitecto / DevOps**, quiero aprovisionar la infraestructura base en AWS (EC2, RDS PostgreSQL, S3, CloudFront), para desplegar el MVP de forma segura y dentro del presupuesto.
- **Criterios de Aceptación:**
  - Instancia EC2 Ubuntu ejecutando Docker Compose con NestJS, Nginx (reverse proxy + Upgrade WebSocket) y Certbot (TLS/HTTPS).
  - Instancia Amazon RDS PostgreSQL en subred privada accesible únicamente desde el Security Group de EC2 por el puerto 5432.
  - Backups automáticos diarios en RDS (retención 7 días).
  - Buckets S3 `riwi-social-frontend` y `riwi-social-media` distribuidos vía CloudFront con HTTPS estricto y redirección SPA 404 → `/index.html`.
  - EC2 cuenta con IAM Instance Profile de mínimos privilegios para S3 (sin credenciales estáticas en código).
- **Checklist Técnico:**
  - [ ] Configurar VPC, subred privada para RDS y Security Groups.
  - [ ] Levantar `Dockerfile` multi-stage y `docker-compose.yml` con Nginx + Certbot.
  - [ ] Configurar buckets S3 (`raw/` con lifecycle 24h y `optimized/`) y distribución CloudFront.

### HU-03: Configuración de PostgreSQL, migraciones TypeORM y seeds base

- **Fase:** Fase 0 | **Prioridad:** Crítica | **Trazabilidad:** RNF-05, ADR-03
- **Historia:** Como **Desarrollador Backend**, quiero configurar TypeORM con `synchronize: false`, migraciones versionadas y seeds iniciales, para garantizar la integridad referencial y reproducibilidad de la base de datos.
- **Criterios de Aceptación:**
  - TypeORM configurado con `synchronize: false` en todos los entornos (`src/database/data-source.ts`).
  - Migración inicial crea las tablas base, restricciones `CHECK` (`end_date >= start_date`, `max_team_size >= min_team_size`), índices compuestos e índices parciales.
  - Script de seeds crea al menos un usuario `ADMIN`, cohortes, grupos de prueba y catálogo inicial de `skills` y `badges`.
- **Checklist Técnico:**
  - [ ] Configurar `data-source.ts` y variables en `config/database.config.ts`.
  - [ ] Crear migración inicial versionada en TypeScript.
  - [ ] Implementar scripts de `seeds/` ejecutables en entorno local y staging.

### HU-04: Layout base responsivo de 3 columnas y arquitectura de estado Frontend

- **Fase:** Fase 0 | **Prioridad:** Alta | **Trazabilidad:** RNF-01, ADR-04
- **Historia:** Como **Usuario de la plataforma**, quiero navegar sobre una interfaz limpia de 3 columnas en escritorio y adaptativa en móvil, para acceder de forma intuitiva al feed, navegación y widgets contextuales.
- **Criterios de Aceptación:**
  - `MainLayout` implementa 3 columnas en escritorio (navegación izquierda, contenido central scrollable, widgets derecha) y colapsa a 1 columna con bottom bar y drawer en móvil.
  - Existen `AuthLayout`, `AdminLayout` y `ShowcaseLayout` según el rol/contexto.
  - Cliente HTTP unificado (`api-client.ts`) inyecta Bearer JWT y maneja errores 401 (redirección limpia a login) y 403.
  - Separación estricta: TanStack Query para server state y Zustand (`authStore`, `uiStore`, `profileLangStore`) para estado global.
- **Checklist Técnico:**
  - [ ] Implementar layouts base en `src/app/layouts/` con Tailwind CSS v4.
  - [ ] Configurar `QueryClientProvider` y stores de Zustand.
  - [ ] Implementar `api-client.ts` con interceptores de auth y manejo de errores.

### HU-05: Pipeline multimedia de Presigned URLs S3 y optimización a WebP

- **Fase:** Fase 0 | **Prioridad:** Alta | **Trazabilidad:** RF-03, RF-08, RNF-02, ADR-06
- **Historia:** Como **Usuario**, quiero que las imágenes de perfil y publicaciones se suban directamente a S3 y se optimicen a formato WebP, para reducir el peso entre 60% y 80% sin sobrecargar el servidor backend.
- **Criterios de Aceptación:**
  - Endpoint `POST /api/v1/storage/presigned-url` genera URL firmada hacia `uploads/raw/...` validando tipo y tamaño de archivo.
  - El cliente sube el binario vía `PUT` directo a S3 (sin pasar por NestJS en multipart/base64).
  - Lambda + Sharp convierte automáticamente a `.webp` en `uploads/optimized/...` (con fallback síncrono en NestJS + Sharp disponible ante fallos/demoras de Lambda).
- **Checklist Técnico:**
  - [ ] Implementar `StorageService` en `integrations/storage/` y endpoint `presigned-url`.
  - [ ] Implementar AWS Lambda con Sharp disparada por evento `ObjectCreated` en S3.
  - [ ] Implementar fallback local con Sharp en NestJS activable por variable de entorno.
  - [ ] Crear hook `useS3Upload` en frontend con previsualización.

---

## Épica 1: Gobernanza Académica, Identidad y Perfiles (Módulo 1 — Fase 1 — Días 4 a 7)

### HU-06: Gestión de Cohortes, Clanes/Rutas y asignación de Team Leaders

- **Fase:** Fase 1 | **Prioridad:** Crítica | **Trazabilidad:** RF-01
- **Historia:** Como **Administrador**, quiero crear y editar cohortes (incluyendo reajuste de fechas en curso), clanes/rutas y asignar Team Leaders por especialidad (`DEV`, `HSE`, `ENGLISH`), para estructurar el entorno académico de Riwi.
- **Criterios de Aceptación:**
  - `POST /api/v1/cohorts` y `PATCH /api/v1/cohorts/:id` permiten crear y ajustar fechas de cohortes activas validando `end_date >= start_date`.
  - `POST /api/v1/academic-groups` crea grupos (`CLAN`, `ROUTE`) con `min_team_size` y `max_team_size` (`max >= min`).
  - `POST /api/v1/academic-groups/:id/tls` asigna TLs a grupos especificando su área (`DEV`, `HSE`, `ENGLISH`) en `academic_group_tls`.
  - Solo usuarios con rol `ADMIN` pueden crear o modificar cohortes, grupos y asignaciones de TLs.
- **Checklist Técnico:**
  - [ ] Crear entidades `Cohort`, `AcademicGroup`, `AcademicGroupTl` y sus migraciones.
  - [ ] Implementar `CohortsController`, `AcademicGroupsController` y sus servicios.
  - [ ] Construir vistas de gestión académica en `modules/administration/` (Frontend).

### HU-07: Autenticación JWT y cambio obligatorio de contraseña provisional

- **Fase:** Fase 1 | **Prioridad:** Crítica | **Trazabilidad:** RF-02, RNF-03
- **Historia:** Como **Usuario registrado**, quiero iniciar sesión con mis credenciales asignadas y cambiar mi contraseña provisional, para acceder de forma segura a la plataforma según mi rol.
- **Criterios de Aceptación:**
  - No existe endpoint ni vista de autoregistro público.
  - `POST /api/v1/auth/login` valida credenciales con `bcrypt` (factor de costo >= 10), verifica `status = 'ACTIVE'` (o `GRADUATE` activo) y retorna JWT + datos de sesión.
  - `GET /api/v1/auth/me` devuelve el perfil autenticado actual.
  - `POST /api/v1/auth/change-password` permite actualizar la credencial provisional.
  - `JwtAuthGuard` y `RolesGuard` protegen todas las rutas privadas.
- **Checklist Técnico:**
  - [ ] Implementar `AuthModule` (`AuthController`, `AuthService`, `JwtStrategy`).
  - [ ] Implementar `JwtAuthGuard`, `RolesGuard` y decoradores `@CurrentUser`, `@Roles`.
  - [ ] Construir pantallas de Login y Cambio de Contraseña en `modules/auth/` (Frontend).

### HU-08: Aprovisionamiento masivo de usuarios vía CSV e individual

- **Fase:** Fase 1 | **Prioridad:** Crítica | **Trazabilidad:** RF-02
- **Historia:** Como **Administrador**, quiero cargar masivamente hasta ~200 coders mediante un archivo CSV o dar de alta usuarios individuales, para matricular rápidamente una cohorte sin registro público.
- **Criterios de Aceptación:**
  - `POST /api/v1/users/bulk-upload` procesa un CSV en una transacción atómica, validando correos únicos, grupo académico existente y generando `password_hash` con `bcrypt`.
  - Si hay errores de formato o duplicados, se reportan claramente las filas afectadas sin dejar datos corruptos.
  - `POST /api/v1/users` permite el alta individual por parte de `ADMIN` (incluyendo TLs con `tl_area`).
- **Checklist Técnico:**
  - [ ] Implementar parser/validador CSV por lotes con transacción ACID en `UsersService`.
  - [ ] Crear endpoints `POST /api/v1/users` y `POST /api/v1/users/bulk-upload`.
  - [ ] Construir interfaz de carga CSV con vista previa de errores y alta individual en Frontend.

### HU-09: Perfil técnico bilingüe (ES/EN), skills, enlaces y avatar WebP

- **Fase:** Fase 1 | **Prioridad:** Alta | **Trazabilidad:** RF-03, RN-14
- **Historia:** Como **Coder o Egresado**, quiero editar mi perfil técnico en español e inglés, agregar mis enlaces de GitHub/LinkedIn, mis skills y mi avatar WebP, para proyectar mi marca profesional ante Riwi y empresas aliadas.
- **Criterios de Aceptación:**
  - `GET /api/v1/users/:id` retorna la ficha técnica del usuario (respetando aislamiento de cohorte si aplica).
  - `PATCH /api/v1/users/me` permite al dueño actualizar `bio_es`, `bio_en`, `github_url`, `linkedin_url`, `avatar_url` (WebP) y `skills`.
  - La vista de Perfil incluye el conmutador bilingüe ES/EN (`profileLangStore`); si `bio_en` está vacío, el sistema aplica fallback automático a `bio_es` (RN-14).
- **Checklist Técnico:**
  - [ ] Crear entidades `Skill` y `UserSkill` con `UNIQUE(user_id, skill_id)`.
  - [ ] Implementar `ProfilesController` y lógica de fallback lingüístico en `UsersService`.
  - [ ] Construir vista y formulario de edición de perfil bilingüe en `modules/profile/`.

### HU-10: Generación y descarga de CV dinámico en PDF bilingüe con privacidad estricta

- **Fase:** Fase 1 | **Prioridad:** Alta | **Trazabilidad:** RF-04, RN-13, RN-14
- **Historia:** Como **Coder, TL, Admin o Empresa autorizada**, quiero generar y descargar la hoja de vida en PDF en español o inglés, respetando estrictas reglas de privacidad, para usarla en procesos de empleabilidad.
- **Criterios de Aceptación:**
  - `GET /api/v1/users/:id/cv?lang=es|en` compila un PDF estandarizado en tiempo real incluyendo bio, skills, proyectos completados y badges.
  - `CvAccessGuard` autoriza únicamente si: (a) el solicitante es el propio usuario (`sub === :id`), (b) es `TL` o `ADMIN`, o (c) incluye un token de shortlist vigente que contenga al coder.
  - Otro `CODER` que intente descargar el CV recibe `403 Forbidden`.
  - Si `lang=en` y `bio_en` es nulo/vacío, usa `bio_es` como fallback.
- **Checklist Técnico:**
  - [ ] Implementar `PdfGeneratorService` en `integrations/pdf/` con plantillas ES y EN.
  - [ ] Implementar `CvAccessGuard` con pruebas de autorización estrictas.
  - [ ] Conectar botón de descarga de CV (ES/EN) en el perfil del usuario.

### HU-11: Gestión de permisos horarios por Team Leaders

- **Fase:** Fase 1 | **Prioridad:** Media | **Trazabilidad:** RF-05
- **Historia:** Como **Team Leader**, quiero emitir y revocar permisos horarios temporales para los coders de mi grupo, para llevar control de ausencias o salidas y que sean visibles en su perfil.
- **Criterios de Aceptación:**
  - `POST /api/v1/users/:id/permissions` permite a `TL` o `ADMIN` registrar un permiso con `permission_type`, `reason`, `valid_from` y `valid_until`.
  - `PATCH /api/v1/users/:id/permissions/:pId/revoke` cambia el estado a `REVOKED`.
  - Los permisos vigentes se muestran como un badge informativo en el perfil del estudiante.
- **Checklist Técnico:**
  - [ ] Crear entidad `UserPermission` y `UserPermissionsController`.
  - [ ] Implementar lógica de vigencia temporal (`ACTIVE`, `EXPIRED`, `REVOKED`).
  - [ ] Crear panel de gestión horaria para TLs y badge en perfil en Frontend.

### HU-12: Ciclo de vida: Desactivación con liberación de cupos y Graduación de cohorte

- **Fase:** Fase 1 | **Prioridad:** Alta | **Trazabilidad:** RF-06, RN-05, RN-07
- **Historia:** Como **Administrador**, quiero desactivar cuentas individuales liberando sus cupos en proyectos y graduar una cohorte al finalizar su ciclo, para mantener la integridad operativa y académica.
- **Criterios de Aceptación:**
  - `PATCH /api/v1/users/:id/status` ejecutado en transacción ACID (`UsersService.deactivateUser()`): pasa `status` a `INACTIVE`, revoca sesiones/tokens y actualiza membresías `APPROVED` o `PENDING` en proyectos activos a `RELEASED`, conservando historial.
  - Graduación de cohorte (`CohortsService.graduateCohort()`): pasa la cohorte a `FINISHED` / `GRADUATED`, cambia el rol de los estudiantes a `GRADUATE` y revoca acceso a chats grupales privados y muros de clan, manteniendo acceso al muro general.
- **Checklist Técnico:**
  - [ ] Implementar transacciones ACID en `UsersService.deactivateUser()` y `CohortsService.graduateCohort()`.
  - [ ] Ajustar Guards para restringir acceso de `GRADUATE` a recursos privados de clan/ruta.
  - [ ] Añadir acciones administrativas de desactivación y cierre de cohorte en Frontend.

### HU-13: Directorio "Explorar Coders" aislado por cohorte activa

- **Fase:** Fase 1 | **Prioridad:** Alta | **Trazabilidad:** RF-07, RN-06
- **Historia:** Como **Coder activo**, quiero explorar el directorio de compañeros de mi misma cohorte, para conocer sus perfiles técnicos y conectar para proyectos integradores.
- **Criterios de Aceptación:**
  - `GET /api/v1/users/explore` retorna resultados paginados filtrados estrictamente por el `cohort_id` extraído del JWT del usuario autenticado (`CohortIsolationGuard`).
  - No se permite consultar coders de otras cohortes manipulando query params (retorna `403` o ignora/valida el filtro cruzado).
  - Permite filtrar por nombre, grupo/clan o skills dentro de la misma cohorte.
- **Checklist Técnico:**
  - [ ] Implementar `CohortIsolationGuard` e inyección contextual en `UsersService.explore()`.
  - [ ] Construir vista `modules/coders/` con buscador con debounce (300ms) y tarjetas de perfil.

---

## Épica 2: Feed Segmentado, Interacciones y Moderación con IA (Módulo 2 — Fase 2 — Días 8 a 11)

### HU-14: Publicaciones segmentadas (General vs. Grupo), comunicados oficiales e imágenes WebP

- **Fase:** Fase 2 | **Prioridad:** Crítica | **Trazabilidad:** RF-08, RN-06, RN-11
- **Historia:** Como **Coder, Egresado, TL o Admin**, quiero crear y consultar publicaciones en el feed general de mi cohorte o en el feed exclusivo de mi clan/ruta, para compartir conocimiento, dudas y comunicados oficiales.
- **Criterios de Aceptación:**
  - `GET /api/v1/posts?scope=GENERAL|GROUP&groupId=&cursor=` pagina publicaciones respetando `CohortIsolationGuard` (`RN-06`): `GRADUATE` solo accede a `GENERAL`.
  - `POST /api/v1/posts` permite texto, categoría temática e imagen WebP (key S3).
  - Solo `TL` y `ADMIN` pueden marcar `is_official = true`, lo cual dispara notificaciones masivas (`RN-11`) a la población del alcance correspondiente.
  - Índice compuesto `idx_posts_feed` garantiza tiempos de respuesta < 500ms.
- **Checklist Técnico:**
  - [ ] Crear entidad `Post` con índice `idx_posts_feed` y `FeedModule`.
  - [ ] Implementar paginación por cursor y emisión de evento para `is_official`.
  - [ ] Construir feed en `modules/feed/` con conmutador General/Grupo, composer de posts y subida de imagen S3.

### HU-15: Edición temporizada de 10 minutos y eliminación de publicaciones

- **Fase:** Fase 2 | **Prioridad:** Media | **Trazabilidad:** RF-09, RN-08
- **Historia:** Como **Autor de una publicación**, quiero poder editar mi post dentro de los primeros 10 minutos tras publicarlo o eliminarlo si es necesario, para corregir errores sin alterar la trazabilidad histórica.
- **Criterios de Aceptación:**
  - `PATCH /api/v1/posts/:id` valida en backend `Date.now() - post.createdAt <= 10 * 60 * 1000` y autoría. Pasados los 10 minutos, retorna `403 Forbidden`.
  - `DELETE /api/v1/posts/:id` permite al autor o a un `ADMIN` eliminar la publicación (lógica/auditoría).
  - En Frontend, el botón de editar se oculta/deshabilita automáticamente al vencer la ventana de 10 minutos.
- **Checklist Técnico:**
  - [ ] Implementar validación temporal estricta en `PostsService.update()`.
  - [ ] Implementar `DELETE /api/v1/posts/:id` con control de roles/autoría.
  - [ ] Mostrar indicador/opción de edición temporizada en la UI del post.

### HU-16: Interacciones en publicaciones (Likes, Guardados, Comentarios anidados y Fijado TL)

- **Fase:** Fase 2 | **Prioridad:** Alta | **Trazabilidad:** RF-12
- **Historia:** Como **Usuario**, quiero dar like, guardar publicaciones en mi colección privada, comentar en hilos anidados y ver avisos fijados por TLs, para interactuar activamente en la comunidad.
- **Criterios de Aceptación:**
  - `POST /api/v1/posts/:id/like` alterna reacción atómica en `post_likes` (`PRIMARY KEY (post_id, user_id)`).
  - `POST /api/v1/posts/:id/bookmark` alterna guardado privado en `post_bookmarks` (`PRIMARY KEY (post_id, user_id)`).
  - `POST /api/v1/posts/:id/comments` crea comentarios raíz o respuestas anidadas (`parent_comment_id`).
  - `PATCH /api/v1/posts/:id/pin` permite exclusivamente a `TL` y `ADMIN` fijar/desfijar publicaciones prioritarias al inicio del feed.
- **Checklist Técnico:**
  - [ ] Crear entidades `PostLike`, `PostBookmark` y `PostComment` (con `idx_comments_thread`).
  - [ ] Implementar endpoints de interacciones y pin en `PostsController` / `CommentsController`.
  - [ ] Construir componentes de hilo de comentarios anidados, reacciones y vista de "Guardados" en Frontend.

### HU-17: Moderación preventiva síncrona con IA y reportes manuales

- **Fase:** Fase 2 | **Prioridad:** Crítica | **Trazabilidad:** RF-10, RN-09
- **Historia:** Como **Sistema / Usuario**, quiero que cada publicación sea evaluada por IA al publicarse y pueda ser reportada manualmente, para prevenir contenido ofensivo sin bloquear la operación ante fallos del proveedor de IA.
- **Criterios de Aceptación:**
  - Al crear un post (`POST /api/v1/posts`), `AiModerationService` evalúa solo el texto (sin PII) con un timeout estricto de `2.5s`:
    - `SAFE` → estado `PUBLISHED`.
    - `UNCERTAIN` o **Timeout/Fallo (Fail-Safe)** → estado `UNDER_REVIEW` (no bloquea al usuario).
    - `VIOLATION` → estado `REPORTED` (oculto del feed, `reported_at = NOW()`).
  - El adaptador `AiModerationProvider` permite alternar entre API externa rápida (ej. Gemini Flash/OpenAI/Groq) y Amazon Bedrock vía variables de entorno.
  - `POST /api/v1/posts/:id/report` permite a cualquier usuario reportar manualmente un post creando registro en `post_reports`.
- **Checklist Técnico:**
  - [ ] Implementar interfaz `AiModerationProvider` y adaptadores en `integrations/ai/`.
  - [ ] Integrar timeout de 2.5s, fallback `UNDER_REVIEW` y sanitización de PII en payload.
  - [ ] Implementar `POST /api/v1/posts/:id/report` y modal de reporte en Frontend.

### HU-18: Cola de moderación humana, aprendizaje few-shot y purga Cron (15 días)

- **Fase:** Fase 2 | **Prioridad:** Alta | **Trazabilidad:** RF-10, RF-11, RN-09
- **Historia:** Como **Team Leader o Administrador**, quiero revisar publicaciones en cola de moderación, resolver reportes y contar con purga automática a los 15 días preservando auditoría, para mantener la calidad del entorno y mejorar la precisión de la IA.
- **Criterios de Aceptación:**
  - `GET /api/v1/moderation/queue` lista posts en `UNDER_REVIEW` o `REPORTED` para `TL` y `ADMIN`.
  - `PATCH /api/v1/moderation/posts/:id/resolve` registra `human_verdict` en `post_reports` y transiciona el post a `PUBLISHED` o `REPORTED`/`DELETED`.
  - Las resoluciones humanas recientes se inyectan como ejemplos contextuales (_few-shot_) en el prompt de `AiModerationService`.
  - Cron diario (`@nestjs/schedule`) purga físicamente de `posts` los registros `REPORTED` con > 15 días, habiendo guardado el texto íntegro en `post_reports.post_content_snapshot` (`ON DELETE SET NULL`).
- **Checklist Técnico:**
  - [ ] Crear entidad `PostReport` con `post_content_snapshot` y `ON DELETE SET NULL`.
  - [ ] Implementar `ModerationController`, buffer _few-shot_ y Cron job de purga a 15 días.
  - [ ] Construir bandeja de moderación humana en `modules/administration/`.

---

## Épica 3: Proyectos Integradores, Liderazgo Rotativo y Badges (Módulo 3 — Fase 3 — Días 12 a 15)

### HU-19: Creación y listado de Proyectos (Integradores y Generales) con liderazgo rotativo

- **Fase:** Fase 3 | **Prioridad:** Crítica | **Trazabilidad:** RF-13, RN-02, RN-03
- **Historia:** Como **Coder o Team Leader**, quiero crear y visualizar proyectos (`INTEGRATIVE` o `GENERAL`) respetando reglas de visibilidad y liderazgo rotativo, para organizar el trabajo colaborativo académico.
- **Criterios de Aceptación:**
  - `GET /api/v1/projects` filtra proyectos por cohorte y grupo (`COHORT_PUBLIC` visible en toda la cohorte; `GROUP_ONLY` solo en el grupo; TLs tienen visibilidad transversal).
  - `POST /api/v1/projects`:
    - Un `CODER` crea proyectos `INTEGRATIVE` validando que no haya sido `LEADER` en un PI previo (`RN-03`) y que `max_slots` esté dentro de `[min_team_size, max_team_size]` del grupo.
    - Un `TL` crea proyectos `GENERAL` con asignación directa de integrantes y `due_date` obligatorio.
- **Checklist Técnico:**
  - [ ] Crear entidades `Project` y `ProjectMember`.
  - [ ] Implementar validación de `RN-02` y `RN-03` en `ProjectsService`.
  - [ ] Construir catálogo y modal de creación de proyectos en `modules/projects/`.

### HU-20: Postulación, aprobación transaccional de cupos y alerta exclusiva a TL DEV

- **Fase:** Fase 3 | **Prioridad:** Crítica | **Trazabilidad:** RF-14, RN-01, RN-04
- **Historia:** Como **Coder**, quiero postularme a un Proyecto Integrador y que el líder apruebe mi ingreso garantizando cupo único y notificando al TL DEV cuando el equipo esté completo, para evitar duplicidades y agilizar el inicio del PI.
- **Criterios de Aceptación:**
  - `POST /api/v1/projects/:id/apply` registra postulación en estado `PENDING`.
  - `PATCH /api/v1/projects/:id/members/:mId` (por `LÍDER` o `TL`) ejecuta transacción ACID con bloqueo pesimista (`SELECT ... FOR UPDATE`) e índice parcial único (`RN-01`):
    - Impide que un coder esté `APPROVED` en más de un PI activo simultáneamente.
    - Al aprobarse en un PI, cancela/rechaza atómicamente sus postulaciones `PENDING` en otros PIs.
  - Al igualar el número de aprobados a `max_slots`, el sistema filtra `academic_group_tls` por `area = 'DEV'` y genera notificación automática exclusiva para esos TLs (`RN-04`).
- **Checklist Técnico:**
  - [ ] Configurar índice parcial único `idx_unique_active_pi_member` en PostgreSQL.
  - [ ] Implementar transacción con lock pesimista, cancelación de `PENDING` y disparo de alerta a TL `DEV`.
  - [ ] Construir flujo de postulación y gestión de aspirantes en Frontend.

### HU-21: Entrega técnica de proyecto, auditoría transversal y aprobación final por TL DEV

- **Fase:** Fase 3 | **Prioridad:** Alta | **Trazabilidad:** RF-15
- **Historia:** Como **Líder de Proyecto / Team Leader**, quiero registrar los enlaces de repositorio GitHub y despliegue en producción para que los TLs auditen el avance y el TL DEV otorgue la aprobación final, para certificar la entrega del proyecto.
- **Criterios de Aceptación:**
  - `PATCH /api/v1/projects/:id/delivery` permite al `LEADER` registrar/actualizar `github_repo_url` y `deploy_url` válidos.
  - Todos los TLs (`DEV`, `HSE`, `ENGLISH`) pueden visualizar y auditar la entrega.
  - `PATCH /api/v1/projects/:id/complete` está restringido exclusivamente a `TL` con `tl_area = 'DEV'` y transiciona el proyecto a `COMPLETED`.
- **Checklist Técnico:**
  - [ ] Implementar endpoints `delivery` y `complete` con validación estricta de `tl_area === 'DEV'`.
  - [ ] Construir vista de detalle de proyecto, formulario de entrega y panel de auditoría TL en Frontend.

### HU-22: Emisión automática de Badges de rol técnico al completar PI

- **Fase:** Fase 3 | **Prioridad:** Alta | **Trazabilidad:** RF-16
- **Historia:** Como **Coder miembro de un PI**, quiero recibir automáticamente un badge oficial de rol técnico cuando el TL DEV apruebe y cierre el proyecto, para acreditar mis logros en mi perfil, CV y búsquedas de empleabilidad.
- **Criterios de Aceptación:**
  - Dentro de la misma transacción de `PATCH /api/v1/projects/:id/complete`, se otorgan registros en `user_badges` (`UNIQUE(user_id, badge_id)`) a los miembros `APPROVED` del proyecto.
  - Los badges se muestran inmediatamente en el perfil del coder, en el CV en PDF y en el buscador de talento.
- **Checklist Técnico:**
  - [ ] Crear entidades `Badge`, `UserBadge` y `BadgesController` (`GET /api/v1/badges`).
  - [ ] Integrar asignación transaccional de badges al completar proyecto.
  - [ ] Renderizar sección de insignias en Perfil y Showcase.

---

## Épica 4: Comunicación en Tiempo Real y Videocolaboración (Módulo 4 — Fase 4 — Días 16 a 19)

### HU-23: Gateway Socket.IO, chat directo 1 a 1 y chat grupal de proyecto

- **Fase:** Fase 4 | **Prioridad:** Crítica | **Trazabilidad:** RF-17, RN-12, ADR-05
- **Historia:** Como **Usuario**, quiero chatear en tiempo real 1 a 1 o dentro del canal grupal de mi proyecto con entrega confiable, para coordinar con mi equipo y comunidad.
- **Criterios de Aceptación:**
  - `EventsGateway` autentica el handshake Socket.IO con JWT y suscribe al usuario a `user:{userId}`.
  - Al aprobarse un proyecto, se crea su canal `PROJECT` en `conversations`.
  - `join_conversation` valida pertenencia en `conversation_participants` antes de unir al socket a `conversation:{id}`.
  - `send_message` garantiza idempotencia mediante `clientMessageId` (`UNIQUE`), persiste en PostgreSQL y emite `NEW_MESSAGE`.
  - `POST /api/v1/conversations/direct` valida la regla de contacto con egresados (`RN-12`) y `GET /api/v1/conversations/:id/messages` provee historial paginado.
  - Reconexión automática en Frontend con re-suscripción y refetch en TanStack Query.
- **Checklist Técnico:**
  - [ ] Crear entidades `Conversation`, `ConversationParticipant`, `Message` (`idx_messages_chronological`).
  - [ ] Implementar `EventsGateway`, `ConversationsController` y lógica `RN-12`.
  - [ ] Implementar `SocketProvider`, hooks `useChatSocket` y UI optimista de chat en `modules/chat/`.

### HU-24: Moderación silenciosa y asíncrona de agresión verbal en chats con IA

- **Fase:** Fase 4 | **Prioridad:** Alta | **Trazabilidad:** RF-18, RN-10
- **Historia:** Como **Team Leader / Administrador**, quiero recibir alertas confidenciales cuando la IA detecte agresión verbal en chats sin censurar la conversación en vivo, para intervenir oportunamente sin afectar la latencia del chat.
- **Criterios de Aceptación:**
  - El mensaje se persiste y emite por Socket.IO inmediatamente (latencia cercana a cero).
  - Un worker asíncrono en segundo plano evalúa el texto (sin PII) vía `AiModerationProvider`.
  - Si detecta agresión verbal, actualiza `messages.is_flagged = true` y genera una notificación confidencial para TLs del clan y `ADMIN`, sin ocultar ni alterar el mensaje para los participantes.
- **Checklist Técnico:**
  - [ ] Implementar worker asíncrono post-persistencia en `CommunicationModule` con reintento diferido ante fallos.
  - [ ] Despachar `NEW_NOTIFICATION` confidencial a supervisores cuando `is_flagged = true`.

### HU-25: Videollamadas y pizarra colaborativa Excalidraw con Jitsi Meet

- **Fase:** Fase 4 | **Prioridad:** Media | **Trazabilidad:** RF-19
- **Historia:** Como **Miembro de un Proyecto o Team Leader**, quiero acceder a una sala de videollamada con pantalla compartida y pizarra Excalidraw desde mi proyecto, para realizar reuniones síncronas y diseño técnico.
- **Criterios de Aceptación:**
  - Al conformarse un proyecto, el backend genera un identificador único con entropía criptográfica (`riwi-social-pi-{uuid}`) en `conversations.meeting_room_url`.
  - El componente `ProjectMeetingRoom` embebe Jitsi Meet IFrame API con Excalidraw habilitado.
  - Solo miembros `APPROVED` del proyecto o usuarios con rol `TL` pueden acceder a la sala.
- **Checklist Técnico:**
  - [ ] Implementar `integrations/jitsi/` para generación de metadatos de sala.
  - [ ] Implementar componente `ProjectMeetingRoom` con control perimetral de acceso y prueba temprana de servidor Jitsi.

### HU-26: Centro de notificaciones internas en tiempo real

- **Fase:** Fase 4 | **Prioridad:** Alta | **Trazabilidad:** RF-20, RN-11
- **Historia:** Como **Usuario**, quiero recibir notificaciones en tiempo real y consultar mi historial con estado de lectura, para enterarme al instante de postulaciones, comunicados oficiales, alertas de equipo o moderación.
- **Criterios de Aceptación:**
  - `GET /api/v1/notifications` lista notificaciones del usuario autenticado ordenadas cronológicamente (`idx_user_unread_notifs`).
  - `PATCH /api/v1/notifications/:id/read` y `PATCH /api/v1/notifications/read-all` actualizan `is_read = true`.
  - Toda notificación creada dispara evento `NEW_NOTIFICATION` por Socket.IO a la sala `user:{userId}`.
- **Checklist Técnico:**
  - [ ] Crear entidad `Notification`, `NotificationsController` y escucha de eventos vía `@nestjs/event-emitter`.
  - [ ] Construir campana/centro de notificaciones en `modules/notifications/` con `useNotificationsSocket`.

---

## Épica 5: Buscador de Talento y Empleabilidad Corporativa (Módulo 5 — Fase 4 — Días 16 a 19)

### HU-27: Motor de búsqueda avanzada de talento para Empleabilidad

- **Fase:** Fase 4 | **Prioridad:** Alta | **Trazabilidad:** RF-21
- **Historia:** Como **Administrador / Analista de Empleabilidad**, quiero buscar y filtrar talento por múltiples criterios (skills, cohorte, ruta académica y badges), para identificar rápidamente perfiles alineados con vacantes de empresas aliadas.
- **Criterios de Aceptación:**
  - `GET /api/v1/employability/talent` (restringido a `ADMIN`) soporta filtros combinados con respuesta < 500ms mediante índices GIN/B-Tree.
  - Muestra resumen técnico del coder, badges acreditados, proyectos completados y acceso rápido a su CV.
- **Checklist Técnico:**
  - [ ] Optimizar consultas compuestas e índices en PostgreSQL para `TalentSearchController`.
  - [ ] Construir interfaz de filtros combinados y resultados en `modules/employability/`.

### HU-28: Gestión y revocación de Shortlists corporativas con token criptográfico

- **Fase:** Fase 4 | **Prioridad:** Alta | **Trazabilidad:** RF-23, ADR-08
- **Historia:** Como **Analista de Empleabilidad (Admin)**, quiero crear listas de candidatos (`shortlists`) para una empresa aliada generando un enlace temporal cifrado y poder revocarlo, para compartir talento de forma segura y controlada.
- **Criterios de Aceptación:**
  - `POST /api/v1/employability/shortlists` crea la lista (`company_name`, `expires_at`, `share_token` criptográfico único, `is_active = true`) y asocia los `coder_id` en `talent_shortlist_items`.
  - `GET /api/v1/employability/shortlists` permite auditar listas enviadas y selecciones de entrevista.
  - `PATCH /api/v1/employability/shortlists/:id/revoke` desactiva inmediatamente el enlace (`is_active = false`).
- **Checklist Técnico:**
  - [ ] Crear entidades `TalentShortlist` y `TalentShortlistItem`.
  - [ ] Implementar `ShortlistsController` y constructor de shortlists en Frontend.

### HU-29: Portal público corporativo `/showcase/:token`, descarga de CV y selección para entrevista

- **Fase:** Fase 4 | **Prioridad:** Alta | **Trazabilidad:** RF-23, RN-13, RN-14
- **Historia:** Como **Empresa Aliada / Reclutador Externo**, quiero acceder sin login mediante un enlace temporal a una shortlist bilingüe (ES/EN), descargar los CVs y marcar candidatos para entrevista, para agilizar mi proceso de selección.
- **Criterios de Aceptación:**
  - `GET /api/v1/showcase/:token` validado por `ShortlistTokenGuard` (verifica `is_active = true` y `expires_at > NOW()`). Si expiró o fue revocado, muestra mensaje controlado de enlace inválido.
  - Vista pública `/showcase/:token` (`ShowcaseLayout`) con selector ES/EN completo, cuadrícula de perfiles con skills, proyectos y badges.
  - Descarga directa de CV en PDF en el idioma elegido autorizada por `CvAccessGuard` (`RN-13`).
  - `POST /api/v1/showcase/:token/selections` registra candidatos seleccionados para entrevista y notifica automáticamente al equipo de Empleabilidad (`ADMIN`).
- **Checklist Técnico:**
  - [ ] Implementar `ShortlistTokenGuard` y `PublicShowcaseController`.
  - [ ] Construir vista `/showcase/:token` con `ShowcaseLayout` e i18n ES/EN en Frontend.

### HU-30 _(Post-MVP / Fase 2)_: Detección preventiva de filtración de pruebas técnicas

- **Fase:** Post-MVP | **Prioridad:** Baja (Fuera de alcance MVP) | **Trazabilidad:** RF-22, Sección 14.1
- **Historia:** Como **Equipo Académico**, quiero que la IA detecte preventivamente la publicación o envío de soluciones de pruebas técnicas en muros o chats, para proteger la integridad de las evaluaciones.
- **Nota:** Explícitamente diferida a Fase 2 según la evaluación de factibilidad del cronograma de 3 semanas (Sección 14.1).

---

## Épica 6: Estabilización, QA y Sustentación (Fase 5 — Días 20 a 21)

### HU-31: Pruebas críticas de autorización, concurrencia e integración

- **Fase:** Fase 5 | **Prioridad:** Crítica | **Trazabilidad:** Sección 13 (Estrategia QA), RN-01, RN-06, RN-08, RN-09, RN-13
- **Historia:** Como **Equipo de Ingeniería**, quiero ejecutar pruebas automatizadas sobre las reglas críticas de negocio, aislamiento y concurrencia, para certificar la seguridad e integridad antes de producción.
- **Criterios de Aceptación:**
  - **Unitarias:** Ventana de 10 min (`RN-08`), liderazgo rotativo (`RN-03`), fallback ES/EN (`RN-14`), expiración de tokens (`RF-23`), parser CSV (`RF-02`).
  - **Autorización y Aislamiento:** Cohorte A no ve datos de Cohorte B (`403`/vacío); `GRADUATE` bloqueado en clanes; `CODER` recibe `403` al intentar descargar CV ajeno (`RN-13`).
  - **Concurrencia:** `Promise.all` aprobando al mismo coder en dos PIs simultáneos solo aprueba uno (`RN-01`); envío duplicado con mismo `clientMessageId` persiste un único mensaje.
  - **Fail-Safe IA y Cron:** Caída de IA no bloquea publicación (`UNDER_REVIEW`); purga cron de 15 días preserva `post_content_snapshot`.
- **Checklist Técnico:**
  - [ ] Implementar suite de pruebas unitarias (Jest/Vitest) e integración (Supertest + PostgreSQL).
  - [ ] Ejecutar pruebas de concurrencia y seguridad de Guards.

### HU-32: Pruebas E2E, datos demo realistas y preparación de sustentación

- **Fase:** Fase 5 | **Prioridad:** Alta | **Trazabilidad:** Sección 13 y 14.2 (Fase 5)
- **Historia:** Como **Equipo de Desarrollo**, quiero validar el flujo End-to-End completo en entorno productivo y cargar datos demo realistas, para garantizar una sustentación exitosa.
- **Criterios de Aceptación:**
  - Flujo E2E validado: Carga CSV → Login → Post con imagen WebP → Postulación y aprobación PI → Alerta a TL DEV → Cierre PI con Badges → Creación de Shortlist y selección en `/showcase/:token`.
  - Ajustes visuales finales verificados contra los prototipos de Figma (3 columnas en escritorio y móvil).
  - Base de datos cargada con datos demostrativos coherentes y realistas.
- **Checklist Técnico:**
  - [ ] Ejecutar pruebas E2E (Playwright / flujo guiado).
  - [ ] Verificar maquetación final contra Figma y cargar seeds de demo.

---

## Puntos Abiertos a Validar con Stakeholders (Bloqueantes / Informativos)

Estos puntos figuran en la **Sección 15** del Blueprint Técnico v2.3 y deben quedar documentados como bloqueos/decisiones pendientes en las HUs correspondientes:

1. **RN-03 (`HU-19`) — ✅ RESUELTO:** La inhabilitación de liderazgo rotativo aplica para **toda la cohorte** (si un coder ya lideró un PI en la cohorte, no puede liderar otro PI en la misma cohorte).
2. **RN-05 (`HU-12`) — ✅ RESUELTO:** Si un líder de PI es desactivado, el sistema **reasigna automáticamente** al miembro más antiguo y queda **pendiente de confirmación del TL DEV**; si el TL rechaza la propuesta, el TL debe elegir manualmente otro integrante.
3. **RN-04 (`HU-20`) — ✅ RESUELTO:** La alerta automática al TL DEV se dispara **cuando el líder del proyecto cierra/finaliza la inscripción del equipo** (dentro del rango `[min_team_size, max_team_size]` permitido por el grupo).
4. **RN-12 (`HU-23`) — ✅ RESUELTO:** **Solo el Coder Activo puede iniciar un chat 1 a 1 con un Egresado** (el egresado únicamente puede responder en hilos existentes; no puede abrir chats nuevos con coders activos).
5. **RN-09 (`HU-17`) — ✅ RESUELTO:** Cuando un post queda en `UNDER_REVIEW`, **permanece oculto del feed hasta que un TL o Admin lo apruebe** manualmente.
6. **RN-07 (`HU-12`) — ✅ RESUELTO:** La graduación pasa **todos los coders en bloque a `GRADUATE`**, pero el Admin tiene la opción de **excluir/seleccionar uno a uno o cambiar el estado individualmente** (para casos de reprobación por notas).
7. **RF-23 (`HU-28`) — ✅ RESUELTO:** La vigencia estándar por defecto de los enlaces de shortlist para empresas es de **7 días calendario** (configurable/revocable por Admin).
8. **RF-01 / RF-14 (`HU-06`/`HU-20`) — ✅ RESUELTO:** Los **TL DEV** normalmente supervisan **1 grupo/clan**; los **TL ENGLISH** pueden tener múltiples grupos (mañana/tarde) con filtro por grupo; y los **TL HSE** (Recursos Humanos) tienen **acceso transversal a todos los clanes** sin requerir asignación a un clan específico.
