import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('post_reports')
export class PostReport {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'post_id', type: 'uuid', nullable: true })
  postId!: string | null;

  @Column({ name: 'reported_by_id', type: 'uuid' })
  reportedById!: string;

  @Column({ type: 'text' })
  reason!: string;

  @Column({ name: 'post_content_snapshot', type: 'text' })
  postContentSnapshot!: string;

  @Column({ name: 'ai_verdict', type: 'varchar', length: 50, nullable: true })
  aiVerdict!: string | null;

  @Column({
    name: 'human_verdict',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  humanVerdict!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
