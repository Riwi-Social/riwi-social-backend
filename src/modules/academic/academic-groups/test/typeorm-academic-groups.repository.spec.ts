import { describe, expect, it, vi } from 'vitest';
import { TlArea } from '../../../../shared/enums/domain.enums.js';
import { TypeOrmAcademicGroupsRepository } from '../typeorm-academic-groups.repository.js';

describe('TypeOrmAcademicGroupsRepository.findTls', () => {
  it('returns assignments for ADMIN', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([{ id: 'group-1' }])
      .mockResolvedValueOnce([
        {
          tl_id: 'tl-1',
          full_name: 'TL DEV',
          area: 'DEV',
        },
      ]);
    const repository = new TypeOrmAcademicGroupsRepository({
      query,
    } as unknown as import('typeorm').DataSource);

    await expect(
      repository.findTls('group-1', {
        userId: 'admin-1',
        role: 'ADMIN',
        tlArea: null,
      }),
    ).resolves.toEqual({
      kind: 'found',
      assignments: [
        {
          tlId: 'tl-1',
          fullName: 'TL DEV',
          area: 'DEV',
        },
      ],
    });
  });

  it('returns forbidden for TL DEV without assignment', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([{ id: 'group-1' }])
      .mockResolvedValueOnce([]);
    const repository = new TypeOrmAcademicGroupsRepository({
      query,
    } as unknown as import('typeorm').DataSource);

    await expect(
      repository.findTls('group-1', {
        userId: 'tl-1',
        role: 'TL',
        tlArea: 'DEV',
      }),
    ).resolves.toEqual({ kind: 'forbidden' });
  });

  it('returns not-found for unknown group', async () => {
    const query = vi.fn().mockResolvedValueOnce([]);
    const repository = new TypeOrmAcademicGroupsRepository({
      query,
    } as unknown as import('typeorm').DataSource);

    await expect(
      repository.findTls('missing', {
        userId: 'admin-1',
        role: 'ADMIN',
        tlArea: null,
      }),
    ).resolves.toEqual({ kind: 'not-found' });
  });

  it('assigns an ACTIVE TL matching its tlArea', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([{ id: 'group-1' }])
      .mockResolvedValueOnce([
        {
          id: 'tl-1',
          full_name: 'TL DEV',
          role: 'TL',
          status: 'ACTIVE',
          tl_area: 'DEV',
        },
      ])
      .mockResolvedValueOnce([]);
    const repository = new TypeOrmAcademicGroupsRepository({
      query,
    } as unknown as import('typeorm').DataSource);

    await expect(
      repository.assignTl('group-1', 'tl-1', TlArea.DEV),
    ).resolves.toEqual({
      kind: 'assigned',
      assignment: {
        tlId: 'tl-1',
        fullName: 'TL DEV',
        area: 'DEV',
      },
    });
  });

  it('rejects area mismatch', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([{ id: 'group-1' }])
      .mockResolvedValueOnce([
        {
          id: 'tl-1',
          full_name: 'TL DEV',
          role: 'TL',
          status: 'ACTIVE',
          tl_area: 'DEV',
        },
      ]);
    const repository = new TypeOrmAcademicGroupsRepository({
      query,
    } as unknown as import('typeorm').DataSource);

    await expect(
      repository.assignTl('group-1', 'tl-1', TlArea.HSE),
    ).resolves.toEqual({ kind: 'area-mismatch' });
  });
});
