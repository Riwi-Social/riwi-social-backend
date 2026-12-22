import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator.js';
import {
  PostScope,
  PostStatus,
  Role,
  UserStatus,
} from '../../../shared/enums/domain.enums.js';
import type { PostReportResponseDto } from '../dto/post-report-response.dto.js';
import type {
  CreateReportInput,
  PostReportsRepositoryPort,
  ReportablePostRecord,
} from '../ports/post-reports.repository.port.js';
import { PostReportsService } from '../post-reports.service.js';

const COHORT_A = '11111111-1111-4111-8111-111111111111';
const COHORT_B = '22222222-2222-4222-8222-222222222222';
const POST_ID = '33333333-3333-4333-8333-333333333333';

function makeActor(
  overrides: Partial<AuthenticatedUser> = {},
): AuthenticatedUser {
  return {
    sub: '44444444-4444-4444-8444-444444444444',
    email: 'coder@riwi.io',
    role: Role.CODER,
    status: UserStatus.ACTIVE,
    cohortId: COHORT_A,
    academicGroupId: '55555555-5555-4555-8555-555555555555',
    tlArea: null,
    ...overrides,
  };
}

function makeFakeRepo(post: ReportablePostRecord) {
  const createReportMock = vi.fn<
    PostReportsRepositoryPort['createReportTransaction']
  >(
    async (
      input: CreateReportInput,
      authorizePost,
    ): Promise<PostReportResponseDto> => {
      authorizePost(post);
      return {
        id: '66666666-6666-4666-8666-666666666666',
        postId: input.postId,
        reportedById: input.reportedById,
        reason: input.reason,
        postContentSnapshot: post.content,
        aiVerdict: null,
        humanVerdict: null,
        postStatus: input.nextPostStatus ?? post.status,
        createdAt: new Date('2026-12-22T12:00:00.000Z'),
      };
    },
  );

  return {
    repo: { createReportTransaction: createReportMock },
    createReportMock,
  };
}

describe('PostReportsService', () => {
  it('allows a same-cohort coder to report a PUBLISHED post and transitions to UNDER_REVIEW', async () => {
    const { repo, createReportMock } = makeFakeRepo({
      id: POST_ID,
      authorId: '77777777-7777-4777-8777-777777777777',
      cohortId: COHORT_A,
      academicGroupId: null,
      scope: PostScope.GENERAL,
      content: 'Contenido ofensivo de prueba',
      status: PostStatus.PUBLISHED,
    });
    const service = new PostReportsService(repo);

    const response = await service.reportPost(
      POST_ID,
      { reason: 'Agresion verbal en el muro' },
      makeActor(),
    );

    expect(createReportMock).toHaveBeenCalledTimes(1);
    expect(response.postId).toBe(POST_ID);
    expect(response.postContentSnapshot).toBe('Contenido ofensivo de prueba');
    expect(response.postStatus).toBe(PostStatus.UNDER_REVIEW);
  });

  it('rejects cross-cohort report attempts by non-TL/non-ADMIN users (RN-06)', async () => {
    const { repo } = makeFakeRepo({
      id: POST_ID,
      authorId: '77777777-7777-4777-8777-777777777777',
      cohortId: COHORT_B,
      academicGroupId: null,
      scope: PostScope.GENERAL,
      content: 'Post de otra cohorte',
      status: PostStatus.PUBLISHED,
    });
    const service = new PostReportsService(repo);

    await expect(
      service.reportPost(POST_ID, { reason: 'Spam externo' }, makeActor()),
    ).rejects.toThrow(ForbiddenException);
  });

  it('forbids GRADUATE users from reporting GROUP-scoped posts (RN-06)', async () => {
    const { repo } = makeFakeRepo({
      id: POST_ID,
      authorId: '77777777-7777-4777-8777-777777777777',
      cohortId: COHORT_A,
      academicGroupId: '55555555-5555-4555-8555-555555555555',
      scope: PostScope.GROUP,
      content: 'Post privado de clan',
      status: PostStatus.PUBLISHED,
    });
    const service = new PostReportsService(repo);

    await expect(
      service.reportPost(
        POST_ID,
        { reason: 'Contenido inapropiado' },
        makeActor({ role: Role.GRADUATE }),
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows TL and ADMIN to report posts across cohorts', async () => {
    const { repo } = makeFakeRepo({
      id: POST_ID,
      authorId: '77777777-7777-4777-8777-777777777777',
      cohortId: COHORT_B,
      academicGroupId: null,
      scope: PostScope.GROUP,
      content: 'Post para auditar',
      status: PostStatus.PUBLISHED,
    });
    const service = new PostReportsService(repo);

    const tlResult = await service.reportPost(
      POST_ID,
      { reason: 'Revision TL' },
      makeActor({ role: Role.TL, cohortId: null }),
    );
    expect(tlResult.postStatus).toBe(PostStatus.UNDER_REVIEW);

    const adminResult = await service.reportPost(
      POST_ID,
      { reason: 'Revision Admin' },
      makeActor({ role: Role.ADMIN, cohortId: null }),
    );
    expect(adminResult.postStatus).toBe(PostStatus.UNDER_REVIEW);
  });
});
