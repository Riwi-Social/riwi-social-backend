import { createHmac, randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface JitsiRoomMetadata {
  roomName: string;
  meetingRoomUrl: string;
  jitsiDomain: string;
  excalidrawEnabled: boolean;
}

@Injectable()
export class JitsiService {
  constructor(@Optional() private readonly configService?: ConfigService) {}

  getJitsiDomain(): string {
    const raw =
      this.configService?.get<string>('JITSI_DOMAIN') ??
      process.env.JITSI_DOMAIN ??
      'meet.jit.si';

    const cleaned = raw
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/.*$/, '');

    return cleaned || 'meet.jit.si';
  }

  /**
   * Generates a unique cryptographically random Jitsi room identifier
   * (`riwi-social-pi-{uuid}`) for storage in `conversations.meeting_room_url`.
   */
  generateRoomMetadata(): JitsiRoomMetadata {
    const domain = this.getJitsiDomain();
    const roomName = `riwi-social-pi-${randomUUID()}`;
    return {
      roomName,
      meetingRoomUrl: `https://${domain}/${roomName}`,
      jitsiDomain: domain,
      excalidrawEnabled: true,
    };
  }

  /**
   * Resolves stored `conversations.meeting_room_url` or derives a deterministic
   * high-entropy room identifier bound to a project when no persisted URL exists yet.
   */
  resolveRoomMetadata(
    storedUrl: string | null | undefined,
    projectId: string,
  ): JitsiRoomMetadata {
    const defaultDomain = this.getJitsiDomain();
    const trimmed = storedUrl?.trim();

    if (trimmed) {
      if (/^https?:\/\//i.test(trimmed)) {
        try {
          const parsed = new URL(trimmed);
          const roomName = parsed.pathname.replace(/^\/+|\/+$/g, '');
          if (roomName) {
            return {
              roomName,
              meetingRoomUrl: parsed.toString(),
              jitsiDomain: parsed.host || defaultDomain,
              excalidrawEnabled: true,
            };
          }
        } catch {
          // Fall through to deterministic generation when stored URL is malformed
        }
      } else {
        const sanitizedSlug = trimmed.replace(/^\/+|\/+$/g, '');
        if (sanitizedSlug) {
          return {
            roomName: sanitizedSlug,
            meetingRoomUrl: `https://${defaultDomain}/${sanitizedSlug}`,
            jitsiDomain: defaultDomain,
            excalidrawEnabled: true,
          };
        }
      }
    }

    const secret =
      this.configService?.get<string>('JWT_SECRET') ??
      process.env.JWT_SECRET ??
      'riwi-social-jitsi-salt';
    const entropy = createHmac('sha256', secret)
      .update(`jitsi-room:${projectId}`)
      .digest('hex')
      .slice(0, 24);
    const roomName = `riwi-social-pi-${projectId.slice(0, 8)}-${entropy}`;

    return {
      roomName,
      meetingRoomUrl: `https://${defaultDomain}/${roomName}`,
      jitsiDomain: defaultDomain,
      excalidrawEnabled: true,
    };
  }
}
