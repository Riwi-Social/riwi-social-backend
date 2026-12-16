import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import {
  CohortPhase,
  CohortStatus,
} from '../../../shared/enums/domain.enums.js';
import { AcademicGroup } from './academic-group.entity.js';

@Entity('cohorts')
@Check('CHK_cohorts_end_after_start', '"end_date" >= "start_date"')
export class Cohort {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ name: 'start_date', type: 'date' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date' })
  endDate!: string;

  @Column({
    name: 'current_phase',
    type: 'enum',
    enum: CohortPhase,
    default: CohortPhase.BASIC,
  })
  currentPhase!: CohortPhase;

  @Column({
    type: 'enum',
    enum: CohortStatus,
    default: CohortStatus.ACTIVE,
  })
  status!: CohortStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @OneToMany('AcademicGroup', 'cohort')
  academicGroups?: AcademicGroup[];
}
