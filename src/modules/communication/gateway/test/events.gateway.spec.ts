import type { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { Role, UserStatus } from '../../../../shared/enums/domain.enums.js';
import type { AuthUserRepositoryPort } from '../../../auth/ports/auth-user.repository.port.js';
import { EventsGateway } from '../events.gateway.js';

const USER_ID = '11111111-1111-4111-8111-111111111111';

function makeClient(token?: string, authHeader?: string) {
  return {
    handshake: {
      auth: token !== undefined ? { token } : {},
      headers: authHeader !== undefined ? { authorization: authHeader } : {},
    },
    data: {},
    join: vi.fn(async () => undefined),
    emit: vi.fn(),
    disconnect: vi.fn(),
  };
}

describe('EventsGateway', () => {
  it('joins user:{userId} room on valid JWT handshake for ACTIVE user', async () => {
    const jwtService = {
      verifyAsync: vi.fn(async () => ({ sub: USER_ID })),
    } as unknown as JwtService;

    const authUsers = {
      findByIdForAuth: vi.fn(async () => ({
        id: USER_ID,
        email: 'coder@riwi.io',
        passwordHash: 'hash',
        role: Role.CODER,
        status: UserStatus.ACTIVE,
        mustChangePassword: false,
        cohortId: '22222222-2222-4222-8222-222222222222',
        academicGroupId: null,
        tlArea: null,
      })),
    } as unknown as AuthUserRepositoryPort;

    const gateway = new EventsGateway(jwtService, authUsers);
    const client = makeClient('valid.jwt.token');

    await gateway.handleConnection(client as never);

    expect(client.join).toHaveBeenCalledWith(`user:${USER_ID}`);
    expect(client.disconnect).not.toHaveBeenCalled();
  });

  it('rejects connection when token is missing', async () => {
    const jwtService = {
      verifyAsync: vi.fn(),
    } as unknown as JwtService;
    const authUsers = {
      findByIdForAuth: vi.fn(),
    } as unknown as AuthUserRepositoryPort;

    const gateway = new EventsGateway(jwtService, authUsers);
    const client = makeClient();

    await gateway.handleConnection(client as never);

    expect(client.emit).toHaveBeenCalledWith('SOCKET_ERROR', {
      code: 'UNAUTHORIZED',
      message: 'Missing access token.',
    });
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });

  it('rejects connection when user is INACTIVE', async () => {
    const jwtService = {
      verifyAsync: vi.fn(async () => ({ sub: USER_ID })),
    } as unknown as JwtService;
    const authUsers = {
      findByIdForAuth: vi.fn(async () => ({
        id: USER_ID,
        email: 'inactive@riwi.io',
        passwordHash: 'hash',
        role: Role.CODER,
        status: UserStatus.INACTIVE,
        mustChangePassword: false,
      })),
    } as unknown as AuthUserRepositoryPort;

    const gateway = new EventsGateway(jwtService, authUsers);
    const client = makeClient(undefined, 'Bearer valid.jwt.token');

    await gateway.handleConnection(client as never);

    expect(client.emit).toHaveBeenCalledWith('SOCKET_ERROR', {
      code: 'UNAUTHORIZED',
      message: 'Inactive or unknown user.',
    });
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });

  it('emits NEW_NOTIFICATION to user:{userId} room', () => {
    const gateway = new EventsGateway(
      {} as JwtService,
      {} as AuthUserRepositoryPort,
    );
    const emit = vi.fn();
    const to = vi.fn(() => ({ emit }));
    gateway.server = { to } as never;

    const payload = {
      id: '33333333-3333-4333-8333-333333333333',
      title: 'Nuevo aviso',
      content: 'Tienes un mensaje nuevo',
      linkUrl: '/messages',
      createdAt: '2026-12-28T12:00:00.000Z',
    };

    gateway.emitToUser(USER_ID, payload);

    expect(to).toHaveBeenCalledWith(`user:${USER_ID}`);
    expect(emit).toHaveBeenCalledWith('NEW_NOTIFICATION', payload);
  });
});
