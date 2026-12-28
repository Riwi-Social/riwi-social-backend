import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('talent_shortlist_items')
export class TalentShortlistItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'shortlist_id', type: 'uuid' })
  shortlistId!: string;

  @Column({ name: 'coder_id', type: 'uuid' })
  coderId!: string;

  @Column({
    name: 'selected_for_interview',
    type: 'boolean',
    default: false,
  })
  selectedForInterview!: boolean;
}
