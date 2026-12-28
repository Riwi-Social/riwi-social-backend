import { describe, expect, it } from 'vitest';
import { JitsiService } from '../jitsi.service.js';

describe('JitsiService', () => {
  it('generates unique riwi-social-pi-{uuid} room metadata', () => {
    const service = new JitsiService();
    const first = service.generateRoomMetadata();
    const second = service.generateRoomMetadata();

    expect(first.roomName).toMatch(
      /^riwi-social-pi-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(first.roomName).not.toBe(second.roomName);
    expect(first.jitsiDomain).toBe('meet.jit.si');
    expect(first.meetingRoomUrl).toBe(`https://meet.jit.si/${first.roomName}`);
    expect(first.excalidrawEnabled).toBe(true);
  });

  it('parses an existing stored meetingRoomUrl preserving domain and slug', () => {
    const service = new JitsiService();
    const resolved = service.resolveRoomMetadata(
      'https://meet.ffmuc.net/riwi-social-pi-custom-room',
      '11111111-1111-4111-8111-111111111111',
    );

    expect(resolved.jitsiDomain).toBe('meet.ffmuc.net');
    expect(resolved.roomName).toBe('riwi-social-pi-custom-room');
    expect(resolved.meetingRoomUrl).toBe(
      'https://meet.ffmuc.net/riwi-social-pi-custom-room',
    );
  });

  it('derives deterministic high-entropy metadata when no conversation URL exists yet', () => {
    const service = new JitsiService();
    const a = service.resolveRoomMetadata(
      null,
      '11111111-1111-4111-8111-111111111111',
    );
    const b = service.resolveRoomMetadata(
      null,
      '11111111-1111-4111-8111-111111111111',
    );

    expect(a.roomName).toBe(b.roomName);
    expect(a.roomName).toMatch(/^riwi-social-pi-11111111-[0-9a-f]{24}$/);
  });
});
