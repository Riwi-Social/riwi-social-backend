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