import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import {
  AcademicGroupType,
  TlArea,
} from '../../../shared/enums/domain.enums.js';
import { Cohort } from './cohort.entity.js';

@Entity('academic_groups')
@Check('CHK_academic_groups_team_bounds', '"max_team_size" >= "min_team_size"')
export class AcademicGroup {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'cohort_id', type: 'uuid' })
  cohortId!: string;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({
    type: 'enum',
    enum: AcademicGroupType,
  })
  type!: AcademicGroupType;

  @Column({
    type: 'enum',
    enum: TlArea,
    nullable: true,
  })
  specialty!: TlArea | null;

  @Column({ name: 'min_team_size', type: 'int', default: 1 })
  minTeamSize!: number;

  @Column({ name: 'max_team_size', type: 'int', default: 5 })
  maxTeamSize!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne('Cohort', 'academicGroups', {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'cohort_id' })
  cohort?: Cohort;
}
