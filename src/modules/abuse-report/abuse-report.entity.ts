import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Url } from '@/modules/url/url.entity';

export enum AbuseReason {
  SPAM = 'spam',
  PHISHING = 'phishing',
  MALWARE = 'malware',
  ILLEGAL = 'illegal',
  OTHER = 'other',
}

export enum AbuseStatus {
  OPEN = 'open',
  RESOLVED = 'resolved',
  DISMISSED = 'dismissed',
}

/** Denúncia pública de um link curto, tratada pela moderação no /admin. */
@Entity('abuse_reports')
export class AbuseReport {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty()
  @Column({ name: 'url_id', type: 'uuid' })
  urlId: string;

  @ManyToOne(() => Url, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'url_id' })
  url?: Url;

  @ApiProperty({ enum: AbuseReason })
  @Column({ type: 'enum', enum: AbuseReason, enumName: 'abuse_reason' })
  reason: AbuseReason;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 1000, nullable: true })
  details: string | null;

  @ApiPropertyOptional()
  @Column({ name: 'reporter_email', type: 'varchar', length: 254, nullable: true })
  reporterEmail: string | null;

  @ApiProperty({ enum: AbuseStatus })
  @Column({ type: 'enum', enum: AbuseStatus, enumName: 'abuse_status', default: AbuseStatus.OPEN })
  status: AbuseStatus;

  @ApiPropertyOptional()
  @Column({ name: 'resolution_note', type: 'varchar', length: 500, nullable: true })
  resolutionNote: string | null;

  @Column({ name: 'resolved_by', type: 'uuid', nullable: true })
  resolvedBy: string | null;

  @ApiPropertyOptional()
  @Column({ name: 'resolved_at', type: 'datetime', precision: 3, nullable: true })
  resolvedAt: Date | null;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;
}
