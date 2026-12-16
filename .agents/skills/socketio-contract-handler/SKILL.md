---
name: socketio-contract-handler
description: >-
  Implements the NestJS Socket.IO EventsGateway for chat (HU-23) and
  notifications (HU-26) with JWT handshake auth, conversation_participants
  checks, clientMessageId deduplication, and RN-12 graduate chat rules. Use
  whenever working on WebSockets in riwi-social-backend.
---

# Socket.IO Gateway Handler (Backend) — Riwi Social

1. **Scope:** MVP Socket.IO is strictly for Chat (`NEW_MESSAGE`) and Notifications (`NEW_NOTIFICATION`).
2. **Handshake Auth:** Verify JWT from `client.handshake.auth.token` AND check `user.status === 'ACTIVE'` in DB. Disconnect unauthorized sockets immediately.
3. **Personal Room:** On connection, join `user:{userId}` to push `NEW_NOTIFICATION`.
4. **Chat Room (`join_conversation`):** Query `conversation_participants` in PostgreSQL before calling `client.join(\`conversation:${conversationId}\`)`. Emit `SOCKET_ERROR` if unauthorized.
5. **Idempotent Persistence (`send_message`):**
   - Validate participation and insert into `messages` using unique `client_message_id`.
   - If duplicate `clientMessageId`, return/emit the existing message without creating duplicates.
   - Emit `NEW_MESSAGE` immediately to `conversation:{conversationId}` (never include `is_flagged`).
   - Trigger async background AI check (`RN-10`) after emitting.
6. **Direct Chat Rule (`RN-12`):** In `POST /api/v1/conversations/direct`, if one participant is `GRADUATE` and the other is `CODER`, reject with `403 Forbidden` unless the initiator is `CODER`.
