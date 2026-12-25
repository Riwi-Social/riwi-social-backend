import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { PostScope, PostStatus } from '../../shared/enums/domain.enums.js';
import type { PostReportResponseDto } from './dto/post-report-response.dto.js';
import { PostReport } from './entities/post-report.entity.js';
import type {
  CreateReportInput,
  PostReportsRepositoryPort,
  ReportablePostRecord,
} from './ports/post-reports.repository.port.js';

interface PostRow {
  id: string;
  author_id: string;
  cohort_id: string | null;
  academic_group_id: string | null;
  scope: PostScope;
  content: string;
  status: PostStatus;
}

@Injectable()
export class TypeOrmPostReportsRepository implements PostReportsRepositoryPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async createReportTransaction(
    input: CreateReportInput,
    authorizePost: (post: ReportablePostRecord) => void,
  ): Promise<PostReportResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const postRows = await manager.query<PostRow[]>(
        `SELECT id, author_id, cohort_id, academic_group_id, scope, content, status
           FROM "posts"
          WHERE id = $1
          FOR UPDATE`,
        [input.postId],
      );

      const postRow = postRows[0];
      if (!postRow || postRow.status === PostStatus.DELETED) {
        throw new NotFoundException('Post not found.');
      }

      const postRecord: ReportablePostRecord = {
        id: postRow.id,
        authorId: postRow.author_id,
        cohortId: postRow.cohort_id,
        academicGroupId: postRow.academic_group_id,
        scope: postRow.scope,
        content: postRow.content,
        status: postRow.status,
      };

      authorizePost(postRecord);

      const existing = await manager.query<{ id: string }[]>(
        `SELECT id
           FROM "post_reports"
          WHERE post_id = $1
            AND reported_by_id = $2
            AND human_verdict IS NULL
          LIMIT 1`,
        [input.postId, input.reportedById],
      );

      if (existing.length > 0) {
        throw new ConflictException(
          'You already have an active report for this post.',
        );
      }

      let resultingPostStatus: PostStatus = postRow.status;
      if (
        postRow.status === PostStatus.PUBLISHED &&
        input.nextPostStatus &&
        input.nextPostStatus !== PostStatus.PUBLISHED
      ) {
        await manager.query(
          `UPDATE "posts"
              SET status = $1,
                  updated_at = NOW()
            WHERE id = $2`,
          [input.nextPostStatus, postRow.id],
        );
        resultingPostStatus = input.nextPostStatus;
      }

      const reportRepo = manager.getRepository(PostReport);
      const saved = await reportRepo.save(
        reportRepo.create({
          postId: postRow.id,
          reportedById: input.reportedById,
          reason: input.reason,
          postContentSnapshot: postRow.content,
          aiVerdict: null,
          humanVerdict: null,
        }),
      );

      return {
        id: saved.id,
        postId: saved.postId,
        reportedById: saved.reportedById,
        reason: saved.reason,
        postContentSnapshot: saved.postContentSnapshot,
        aiVerdict: saved.aiVerdict,
        humanVerdict: saved.humanVerdict,
        postStatus: resultingPostStatus,
        createdAt: saved.createdAt,
      };
    });
  }
}
