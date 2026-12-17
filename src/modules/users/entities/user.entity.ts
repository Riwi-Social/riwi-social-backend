import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AcademicGroup } from '../../academic/entities/academic-group.entity.js';
import {
  Role,
  TlArea,
  UserStatus,
} from '../../../shared/enums/domain.enums.js';

@Entity('users')
@Index('idx_users_lookup', ['role', 'status', 'academicGroupId'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 150 })
  fullName!: string;

  @Column({ type: 'varchar', length: 180, unique: true })
  email!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash!: string;

  @Column({
    type: 'enum',
    enum: Role,
    default: Role.CODER,
  })
  role!: Role;

  @Column({
    name: 'tl_area',
    type: 'enum',
    enum: TlArea,
    nullable: true,
  })
  tlArea!: TlArea | null;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.ACTIVE,
  })
  status!: UserStatus;

  @Column({ name: 'academic_group_id', type: 'uuid', nullable: true })
  academicGroupId!: string | null;

  @Column({ name: 'github_url', type: 'varchar', length: 255, nullable: true })
  githubUrl!: string | null;

  @Column({
    name: 'linkedin_url',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  linkedinUrl!: string | null;

  @Column({ name: 'bio_es', type: 'text', nullable: true })
  bioEs!: string | null;

  @Column({ name: 'bio_en', type: 'text', nullable: true })
  bioEn!: string | null;

  @Column({ name: 'avatar_url', type: 'varchar', length: 500, nullable: true })
  avatarUrl!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => AcademicGroup, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'academic_group_id' })
  academicGroup?: AcademicGroup | null;
}
