<<<<<<< HEAD

# Contratos de API REST y Eventos WebSocket — Riwi Social

## Convenciones generales

- Prefijo base REST: `/api/v1`
- Autenticación: `Authorization: Bearer <jwt>` (salvo rutas públicas o de showcase por token)
- Formato de fechas: ISO 8601 (`YYYY-MM-DDTHH:mm:ss.sssZ`)

## Grupos de endpoints REST

- Auth y usuarios: `/auth/login`, `/auth/me`, `/auth/change-password`, `/users`, `/users/bulk-upload`, `/users/explore`, `/users/:id`, `/users/me`, `/users/:id/status`, `/users/:id/cv`, `/users/:id/permissions`
- Estructura académica: `/cohorts`, `/cohorts/:id`, `/academic-groups`, `/academic-groups/:id/tls`
- Feed y moderación: `/posts`, `/posts/:id`, `/posts/:id/like`, `/posts/:id/bookmark`, `/posts/:id/comments`, `/posts/:id/pin`, `/posts/:id/report`, `/moderation/queue`, `/moderation/posts/:id/resolve`
- Proyectos y badges: `/projects`, `/projects/:id/apply`, `/projects/:id/members/:mId`, `/projects/:id/delivery`, `/projects/:id/complete`, `/badges`
- Comunicación y notificaciones: `/conversations`, `/conversations/direct`, `/conversations/:id/messages`, `/notifications`, `/notifications/:id/read`, `/notifications/read-all`
- Empleabilidad y showcase: `/employability/talent`, `/employability/shortlists`, `/employability/shortlists/:id/revoke`, `/showcase/:token`, `/showcase/:token/selections`
- Almacenamiento: `/storage/presigned-url`

## Eventos Socket.IO

### Cliente -> Servidor

- `join_conversation`: `{ conversationId: string }`
- `send_message`: `{ conversationId: string, clientMessageId: string, content: string }`

### Servidor -> Cliente

- `NEW_MESSAGE`: `{ id: string, conversationId: string, clientMessageId: string, sender: { id: string, fullName: string, avatarUrl?: string }, content: string, createdAt: string }`
- `NEW_NOTIFICATION`: `{ id: string, title: string, content: string, linkUrl?: string, createdAt: string }`
- `SOCKET_ERROR`: `{ code: string, message: string }`
  \=======

# Contratos de API REST y Eventos Socket.IO — Riwi Social (MVP)

**Versión:** 1.0 (Alineado con Blueprint Técnico v2.3 + Decisiones de Stakeholders)  
**Prefijo Base REST:** `/api/v1`  
**Autenticación:** `Authorization: Bearer <JWT>` (salvo `/auth/login` y `/showcase/:token`).

---

## 1. Convenciones Globales

- **JSON:** `camelCase` en requests/responses DTO; `snake_case` únicamente en columnas de PostgreSQL.
- **IDs:** UUID v4 (`string`).
- **Fechas:** ISO 8601 en UTC (`2026-12-16T12:00:00.000Z`).
- **Errores estándar NestJS:**
  ```json
  {
    "statusCode": 403,
    "message": "No tienes permisos para acceder a este recurso",
    "error": "Forbidden"
  }
  ```
- **Enums Oficiales:**
  - `Role`: `CODER` | `GRADUATE` | `TL` | `ADMIN`
  - `TlArea`: `DEV` | `HSE` | `ENGLISH`
  - `UserStatus`: `ACTIVE` | `INACTIVE`
  - `CohortPhase`: `BASIC` | `ADVANCED` | `GRADUATED`
  - `CohortStatus`: `ACTIVE` | `FINISHED`
  - `AcademicGroupType`: `CLAN` | `ROUTE`
  - `PostScope`: `GENERAL` | `GROUP`
  - `PostStatus`: `PUBLISHED` | `UNDER_REVIEW` | `REPORTED` | `DELETED`
  - `ProjectType`: `INTEGRATIVE` | `GENERAL`
  - `ProjectVisibility`: `COHORT_PUBLIC` | `GROUP_ONLY`
  - `ProjectStatus`: `RECRUITING` | `IN_PROGRESS` | `COMPLETED`
  - `ProjectRole`: `LEADER` | `DEVELOPER`
  - `ProjectMemberStatus`: `PENDING` | `APPROVED` | `REJECTED` | `RELEASED`
  - `ConversationType`: `DIRECT` | `PROJECT`
  - `PermissionStatus`: `ACTIVE` | `EXPIRED` | `REVOKED`

---

## 2. Endpoints REST (`/api/v1`)

### Autenticación y Ciclo de Vida de Usuarios

| Método  | Ruta                                 | Acceso                 | Descripción                                                                                                     |
| :------ | :----------------------------------- | :--------------------- | :-------------------------------------------------------------------------------------------------------------- |
| `POST`  | `/auth/login`                        | Público                | Login con `email` y `password`. Valida `bcrypt` y `status = ACTIVE`. Retorna `{ accessToken, user }`.           |
| `GET`   | `/auth/me`                           | Autenticado            | Retorna el usuario autenticado en contexto (incluyendo `cohortId`, `academicGroupId`, `role`, `tlArea`).        |
| `POST`  | `/auth/change-password`              | Autenticado            | Cambio obligatorio de credencial provisional (`currentPassword`, `newPassword`).                                |
| `POST`  | `/users`                             | `ADMIN`                | Alta individual de usuario (Coder, TL con `tlArea` o Admin).                                                    |
| `POST`  | `/users/bulk-upload`                 | `ADMIN`                | Carga masiva multipart CSV (~200 coders) en transacción ACID.                                                   |
| `GET`   | `/users/explore`                     | `CODER`, `TL`, `ADMIN` | Directorio paginado de coders filtrado estrictamente por `cohort_id` del JWT (`RN-06`).                         |
| `GET`   | `/users/:id`                         | Autenticado            | Ficha técnica del usuario (con fallback `bio_en -> bio_es`, `RN-14`).                                           |
| `PATCH` | `/users/me`                          | Dueño                  | Actualiza `bioEs`, `bioEn`, `githubUrl`, `linkedinUrl`, `avatarUrl` (WebP) y `skillIds`.                        |
| `PATCH` | `/users/:id/status`                  | `ADMIN`                | Desactivación (`INACTIVE`) con liberación de cupos (`RN-05`) o ajuste individual de rol/estado.                 |
| `GET`   | `/users/:id/cv?lang=es\|en`          | `CvAccessGuard`        | Genera/descarga PDF del CV. Autorizado: dueño, `TL`, `ADMIN` o header/query `shortlistToken` vigente (`RN-13`). |
| `POST`  | `/users/:id/permissions`             | `TL`, `ADMIN`          | Emite permiso horario (`permissionType`, `reason`, `validFrom`, `validUntil`).                                  |
| `PATCH` | `/users/:id/permissions/:pId/revoke` | `TL`, `ADMIN`          | Revoca permiso horario activo (`REVOKED`).                                                                      |

### Estructura y Gobernanza Académica

| Método  | Ruta                       | Acceso        | Descripción                                                                            |
| :------ | :------------------------- | :------------ | :------------------------------------------------------------------------------------- |
| `GET`   | `/cohorts`                 | `ADMIN`, `TL` | Lista cohortes registradas.                                                            |
| `POST`  | `/cohorts`                 | `ADMIN`       | Crea cohorte (`endDate >= startDate`).                                                 |
| `PATCH` | `/cohorts/:id`             | `ADMIN`       | Edita cohorte (permite reajuste de fechas en ejecución).                               |
| `POST`  | `/cohorts/:id/graduate`    | `ADMIN`       | Graduación en bloque a `GRADUATE` con soporte opcional `excludeUserIds[]` (`RN-07`).   |
| `GET`   | `/academic-groups`         | Autenticado   | Lista clanes y rutas (TL `HSE` ve todos; TL `ENGLISH`/`DEV` ven sus grupos asignados). |
| `POST`  | `/academic-groups`         | `ADMIN`       | Crea clan/ruta (`maxTeamSize >= minTeamSize`).                                         |
| `POST`  | `/academic-groups/:id/tls` | `ADMIN`       | Asigna TL a grupo por área (`DEV`, `HSE`, `ENGLISH`).                                  |

### Feed Segmentado, Interacciones y Moderación IA

| Método   | Ruta                                           | Acceso         | Descripción                                                                                                                  |
| :------- | :--------------------------------------------- | :------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/posts?scope=GENERAL\|GROUP&groupId=&cursor=` | Autenticado    | Feed paginado por cursor (`CohortIsolationGuard`, solo `PUBLISHED`). `GRADUATE` solo accede a `GENERAL`.                     |
| `POST`   | `/posts`                                       | Autenticado    | Crea publicación + evaluación síncrona IA (`2.5s` timeout, fail-safe `UNDER_REVIEW` oculto). `isOfficial` solo `TL`/`ADMIN`. |
| `PATCH`  | `/posts/:id`                                   | Autor          | Edición permitida solo si `now - createdAt <= 10 min` (`403` si venció, `RN-08`).                                            |
| `DELETE` | `/posts/:id`                                   | Autor, `ADMIN` | Eliminación de publicación con auditoría.                                                                                    |
| `POST`   | `/posts/:id/like`                              | Autenticado    | Alterna like atómico (`post_likes`).                                                                                         |
| `POST`   | `/posts/:id/bookmark`                          | Autenticado    | Alterna guardado privado (`post_bookmarks`).                                                                                 |
| `POST`   | `/posts/:id/comments`                          | Autenticado    | Crea comentario raíz o anidado (`parentCommentId`).                                                                          |
| `PATCH`  | `/posts/:id/pin`                               | `TL`, `ADMIN`  | Alterna fijado prioritario del post.                                                                                         |
| `POST`   | `/posts/:id/report`                            | Autenticado    | Reporte manual de publicación (`post_reports`).                                                                              |
| `GET`    | `/moderation/queue`                            | `TL`, `ADMIN`  | Cola de posts en `UNDER_REVIEW` y `REPORTED`.                                                                                |
| `PATCH`  | `/moderation/posts/:id/resolve`                | `TL`, `ADMIN`  | Resolución humana (`PUBLISHED`, `REPORTED`, `DELETED`) + retroalimentación _few-shot_.                                       |

### Proyectos Integradores, Liderazgo Rotativo y Badges

| Método  | Ruta                                | Acceso                       | Descripción                                                                                                                                     |
| :------ | :---------------------------------- | :--------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`   | `/projects`                         | Autenticado                  | Lista proyectos filtrados por cohorte/grupo (`COHORT_PUBLIC` vs `GROUP_ONLY`; TLs tienen auditoría transversal).                                |
| `POST`  | `/projects`                         | `CODER` (PI), `TL` (General) | Crea proyecto. Para `INTEGRATIVE`, valida `RN-03` (sin liderazgo previo en toda la cohorte). Para `GENERAL`, `dueDate` obligatorio.             |
| `POST`  | `/projects/:id/apply`               | `CODER`                      | Postulación en estado `PENDING`.                                                                                                                |
| `PATCH` | `/projects/:id/members/:mId`        | Líder, `TL`                  | Aprueba/rechaza postulación con lock pesimista (`RN-01`) y cancela otros `PENDING`.                                                             |
| `PATCH` | `/projects/:id/close-recruitment`   | Líder                        | Cierra inscripción del equipo dentro de `[min_team_size, max_team_size]`, pasa a `IN_PROGRESS` y notifica exclusivamente a TLs `DEV` (`RN-04`). |
| `PATCH` | `/projects/:id/leader-confirmation` | `TL (DEV)`                   | Confirma o rechaza propuesta automática de nuevo líder tras baja (`RN-05`); si rechaza, envía `newLeaderId`.                                    |
| `PATCH` | `/projects/:id/delivery`            | Líder                        | Registra/actualiza `githubRepoUrl` y `deployUrl`.                                                                                               |
| `PATCH` | `/projects/:id/complete`            | `TL (DEV)`                   | Aprueba proyecto (`COMPLETED`) y emite `user_badges` en la misma transacción (`RF-16`).                                                         |
| `GET`   | `/badges`                           | Autenticado                  | Catálogo de badges disponibles.                                                                                                                 |

### Comunicación, Notificaciones y Almacenamiento

| Método  | Ruta                          | Acceso       | Descripción                                                                            |
| :------ | :---------------------------- | :----------- | :------------------------------------------------------------------------------------- |
| `GET`   | `/conversations`              | Autenticado  | Lista chats 1 a 1 y canales grupales de proyectos del usuario.                         |
| `POST`  | `/conversations/direct`       | Autenticado  | Crea chat 1 a 1. Valida `RN-12`: si el otro es `GRADUATE`, solo `CODER` puede iniciar. |
| `GET`   | `/conversations/:id/messages` | Participante | Historial paginado de mensajes (nunca expone `isFlagged` a coders).                    |
| `GET`   | `/notifications`              | Autenticado  | Lista notificaciones del usuario autenticado.                                          |
| `PATCH` | `/notifications/:id/read`     | Dueño        | Marca notificación como leída.                                                         |
| `PATCH` | `/notifications/read-all`     | Dueño        | Marca todas como leídas.                                                               |
| `POST`  | `/storage/presigned-url`      | Autenticado  | Genera Presigned URL S3 para subir imágenes directas a `raw/` (`WebP` pipeline).       |

### Talento, Shortlists y Showcase Corporativo

| Método  | Ruta                                   | Acceso                          | Descripción                                                                              |
| :------ | :------------------------------------- | :------------------------------ | :--------------------------------------------------------------------------------------- |
| `GET`   | `/employability/talent`                | `ADMIN`                         | Buscador multicriterio (skills, cohorte, ruta, badges).                                  |
| `POST`  | `/employability/shortlists`            | `ADMIN`                         | Crea shortlist y genera `shareToken` criptográfico (expiración por defecto: **7 días**). |
| `GET`   | `/employability/shortlists`            | `ADMIN`                         | Lista y audita shortlists enviadas y selecciones de entrevista.                          |
| `PATCH` | `/employability/shortlists/:id/revoke` | `ADMIN`                         | Revoca acceso inmediato (`isActive = false`).                                            |
| `GET`   | `/showcase/:token`                     | Público (`ShortlistTokenGuard`) | Retorna perfiles de la shortlist si `isActive = true` y `expiresAt > NOW()`.             |
| `POST`  | `/showcase/:token/selections`          | Público (`ShortlistTokenGuard`) | Registra candidatos seleccionados para entrevista y notifica a `ADMIN`.                  |

---

## 3. Contratos Socket.IO (MVP: Solo Chat y Notificaciones)

**Handshake:**

```ts
io(API_URL, { auth: { token: accessToken } });
```

Al autenticar, el servidor suscribe automáticamente al socket en la sala personal `user:{userId}`.

### Cliente → Servidor

- `join_conversation`: `{ conversationId: string }` _(el servidor valida pertenencia en `conversation_participants` antes de unir a `conversation:{conversationId}`)_.
- `send_message`: `{ conversationId: string, clientMessageId: string, content: string }` _(idempotente por `clientMessageId` único)_.

### Servidor → Cliente

- `NEW_MESSAGE`:
  ```ts
  {
    id: string;
    conversationId: string;
    clientMessageId: string;
    sender: {
      id: string;
      fullName: string;
      avatarUrl: string | null;
    }
    content: string;
    createdAt: string;
  }
  ```
- `NEW_NOTIFICATION`:
  ```ts
  {
    id: string;
    title: string;
    content: string;
    linkUrl: string | null;
    createdAt: string;
  }
  ```
- `SOCKET_ERROR`: `{ code: string; message: string }`

> > > > > > > origin/main
