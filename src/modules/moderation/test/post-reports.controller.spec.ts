import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator.js';
import {
  PostStatus,
  Role,
  UserStatus,
} from '../../../shared/enums/domain.enums.js';
import { PostReportsController } from '../post-reports.controller.js';
import type { PostReportsService } from '../post-reports.service.js';

describe('PostReportsController', () => {
  it('delegates post reporting to PostReportsService', async () => {
    const expected = {
      id: '11111111-1111-4111-8111-111111111111',
      postId: '22222222-2222-4222-8222-222222222222',
      reportedById: '33333333-3333-4333-8333-333333333333',
      reason: 'Contenido inapropiado',
      postContentSnapshot: 'Texto reportado',
      aiVerdict: null,
      humanVerdict: null,
      postStatus: PostStatus.UNDER_REVIEW,
      createdAt: new Date('2026-12-22T12:00:00.000Z'),
    };
    const reportPostMock = vi.fn(async () => expected);
    const controller = new PostReportsController({
      reportPost: reportPostMock,
    } as unknown as PostReportsService);

    const actor: AuthenticatedUser = {
      sub: '33333333-3333-4333-8333-333333333333',
      email: 'coder@riwi.io',
      role: Role.CODER,
      status: UserStatus.ACTIVE,
      cohortId: '44444444-4444-4444-8444-444444444444',
    };

    const result = await controller.reportPost(
      '22222222-2222-4222-8222-222222222222',
      { reason: 'Contenido inapropiado' },
      actor,
    );

    expect(result).toEqual(expected);
    expect(reportPostMock).toHaveBeenCalledWith(
      '22222222-2222-4222-8222-222222222222',
      { reason: 'Contenido inapropiado' },
      actor,
    );
  });
});
