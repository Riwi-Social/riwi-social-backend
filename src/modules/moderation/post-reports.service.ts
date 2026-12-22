import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator.js';
import {
  PostScope,
  PostStatus,
  Role,
} from '../../shared/enums/domain.enums.js';
import type { CreatePostReportDto } from './dto/create-post-report.dto.js';
import type { PostReportResponseDto } from './dto/post-report-response.dto.js';
import {
  POST_REPORTS_REPOSITORY_PORT,
  type PostReportsRepositoryPort,
  type ReportablePostRecord,
} from './ports/post-reports.repository.port.js';

@Injectable()
export class PostReportsService {
  constructor(
    @Inject(POST_REPORTS_REPOSITORY_PORT)
    private readonly postReportsRepo: PostReportsRepositoryPort,
  ) {}

  async reportPost(
    postId: string,
    dto: CreatePostReportDto,
    actor: AuthenticatedUser,
  ): Promise<PostReportResponseDto> {
    return this.postReportsRepo.createReportTransaction(
      {
        postId,
        reportedById: actor.sub,
        reason: dto.reason,
        postContentSnapshot: '',
        nextPostStatus: PostStatus.UNDER_REVIEW,
      },
      (post) => this.assertCanReportPost(post, actor),
    );
  }

  private assertCanReportPost(
    post: ReportablePostRecord,
    actor: AuthenticatedUser,
  ): void {
    if (actor.role === Role.ADMIN) {
      return;
    }

    if (actor.role === Role.GRADUATE && post.scope === PostScope.GROUP) {
      throw new ForbiddenException(
        'Graduates cannot report group-restricted posts.',
      );
    }

    if (actor.role === Role.TL) {
      return;
    }

    if (post.cohortId && actor.cohortId !== post.cohortId) {
      throw new ForbiddenException(
        'You cannot report posts from another cohort.',
      );
    }
  }
}
