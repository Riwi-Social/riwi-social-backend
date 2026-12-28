import { Inject, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator.js';
import {
  AUTH_USER_REPOSITORY_PORT,
  type AuthUserRepositoryPort,
} from '../../auth/ports/auth-user.repository.port.js';
import type {
  NotificationRealtimePublisherPort,
  RealtimeNotificationPayload,
} from '../notifications/ports/notification-realtime-publisher.port.js';

interface ServerToClientEvents {
  NEW_NOTIFICATION: (payload: RealtimeNotificationPayload) => void;
  SOCKET_ERROR: (payload: { code: string; message: string }) => void;
}

interface SocketData {
  user?: AuthenticatedUser;
}

type AuthenticatedSocket = Socket<
  Record<string, unknown>,
  ServerToClientEvents,
  Record<string, unknown>,
  SocketData
>;

@WebSocketGateway({
  cors: {
    origin: (
      requestOrigin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      const allowedOrigins = (process.env.CORS_ORIGIN ?? '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);

      if (
        allowedOrigins.length === 0 ||
        !requestOrigin ||
        allowedOrigins.includes(requestOrigin)
      ) {
        callback(null, true);
        return;
      }

      callback(new Error('Origin not allowed by Socket.IO CORS policy'), false);
    },
    credentials: true,
  },
})
export class EventsGateway
  implements
    OnGatewayConnection,
    OnGatewayDisconnect,
    NotificationRealtimePublisherPort
{
  private readonly logger = new Logger(EventsGateway.name);

  @WebSocketServer()
  server?: Server;

  constructor(
    private readonly jwtService: JwtService,
    @Inject(AUTH_USER_REPOSITORY_PORT)
    private readonly authUsers: AuthUserRepositoryPort,
    @Optional() private readonly configService?: ConfigService,
  ) {}

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    const token = this.extractToken(client);
    if (!token) {
      this.rejectSocket(client, 'UNAUTHORIZED', 'Missing access token.');
      return;
    }

    try {
      const secret =
        this.configService?.get<string>('JWT_SECRET') ??
        process.env.JWT_SECRET ??
        'dev-secret-change-me';

      const payload = await this.jwtService.verifyAsync<AuthenticatedUser>(
        token,
        { secret },
      );

      const user = await this.authUsers.findByIdForAuth(payload.sub);
      if (!user || user.status !== 'ACTIVE') {
        this.rejectSocket(client, 'UNAUTHORIZED', 'Inactive or unknown user.');
        return;
      }

      client.data.user = {
        sub: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        cohortId: user.cohortId ?? null,
        academicGroupId: user.academicGroupId ?? null,
        tlArea: user.tlArea ?? null,
        mustChangePassword: user.mustChangePassword,
      };

      await client.join(this.getUserRoom(user.id));
    } catch {
      this.rejectSocket(client, 'UNAUTHORIZED', 'Invalid or expired token.');
    }
  }

  handleDisconnect(client: AuthenticatedSocket): void {
    if (client.data.user?.sub) {
      this.logger.debug(`Socket disconnected for user ${client.data.user.sub}`);
    }
  }

  emitToUser(userId: string, payload: RealtimeNotificationPayload): void {
    this.server?.to(this.getUserRoom(userId)).emit('NEW_NOTIFICATION', payload);
  }

  getUserRoom(userId: string): string {
    return `user:${userId}`;
  }

  private extractToken(client: AuthenticatedSocket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim().length > 0) {
      return authToken.trim().replace(/^Bearer\s+/i, '');
    }

    const headerAuth = client.handshake.headers?.authorization;
    if (typeof headerAuth === 'string' && /^Bearer\s+/i.test(headerAuth)) {
      return headerAuth.replace(/^Bearer\s+/i, '').trim();
    }

    return null;
  }

  private rejectSocket(
    client: AuthenticatedSocket,
    code: string,
    message: string,
  ): void {
    client.emit('SOCKET_ERROR', { code, message });
    client.disconnect(true);
  }
}
