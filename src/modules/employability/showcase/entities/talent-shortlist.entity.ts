import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('talent_shortlists')
export class TalentShortlist {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'created_by_id', type: 'uuid' })
  createdById!: string;

  @Column({ name: 'company_name', type: 'varchar', length: 180 })
  companyName!: string;

  @Column({ name: 'share_token', type: 'varchar', length: 255, unique: true })
  shareToken!: string;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
