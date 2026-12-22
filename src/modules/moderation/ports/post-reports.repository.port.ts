import type {
  PostScope,
  PostStatus,
} from '../../../shared/enums/domain.enums.js';
import type { PostReportResponseDto } from '../dto/post-report-response.dto.js';

export interface ReportablePostRecord {
  readonly id: string;
  readonly authorId: string;
  readonly cohortId: string | null;
  readonly academicGroupId: string | null;
  readonly scope: PostScope;
  readonly content: string;
  readonly status: PostStatus;
}

export interface CreateReportInput {
  readonly postId: string;
  readonly reportedById: string;
  readonly reason: string;
  readonly postContentSnapshot: string;
  readonly nextPostStatus?: PostStatus;
}

export const POST_REPORTS_REPOSITORY_PORT = Symbol(
  'POST_REPORTS_REPOSITORY_PORT',
);

export interface PostReportsRepositoryPort {
  createReportTransaction(
    input: CreateReportInput,
    authorizePost: (post: ReportablePostRecord) => void,
  ): Promise<PostReportResponseDto>;
}
