import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { User } from '@/modules/user/user.entity';

export enum UrlStatus {
  ACTIVE = 'active',
  BLOCKED = 'blocked',
}

@Entity('urls')
@Index('idx_urls_user_created', ['userId', 'createdAt'])
@Index('idx_urls_user_campaign', ['userId', 'utmCampaign'])
export class Url {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Exclude()
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  /** Código curto, sensível a maiúsculas. Continua reservado após a exclusão (soft delete). */
  @ApiProperty({ example: 'aZ3k9Qx' })
  @Column({ length: 32, unique: true })
  code: string;

  @ApiProperty({ example: 'https://exemplo.com/uma/url/bem/longa' })
  @Column({ name: 'original_url', type: 'text' })
  originalUrl: string;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 200, nullable: true })
  title: string | null;

  /** utm_campaign do destino (espelho para o filtro; quem manda é a URL). */
  @ApiPropertyOptional({ example: 'natal-2026' })
  @Column({ name: 'utm_campaign', type: 'varchar', length: 200, nullable: true })
  utmCampaign: string | null;

  @ApiProperty({ description: 'Código escolhido pelo usuário (true) ou gerado (false)' })
  @Column({ name: 'is_custom', default: false })
  isCustom: boolean;

  @ApiPropertyOptional()
  @Column({ name: 'expires_at', type: 'datetime', precision: 3, nullable: true })
  expiresAt: Date | null;

  @ApiProperty({ enum: UrlStatus })
  @Column({ type: 'enum', enum: UrlStatus, enumName: 'url_status', default: UrlStatus.ACTIVE })
  status: UrlStatus;

  @ApiPropertyOptional({ description: 'Motivo do bloqueio (moderação)' })
  @Column({ name: 'blocked_reason', type: 'varchar', length: 300, nullable: true })
  blockedReason: string | null;

  /** Cliques de pessoas (bots não contam). Desnormalizado para a listagem. */
  @ApiProperty()
  @Column({ name: 'click_count', type: 'int', default: 0 })
  clickCount: number;

  @ApiPropertyOptional()
  @Column({ name: 'last_clicked_at', type: 'datetime', precision: 3, nullable: true })
  lastClickedAt: Date | null;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;

  @Exclude()
  @DeleteDateColumn({ name: 'deleted_at', type: 'datetime', precision: 3 })
  deletedAt: Date | null;

  /** URL curta completa (calculada, não é coluna). */
  @ApiProperty({ example: 'https://mini-link.app/aZ3k9Qx' })
  shortUrl?: string;
}
