import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '@/modules/user/user.entity';

/** Chave de integração. A chave inteira só aparece uma vez, na criação; aqui fica o hash. */
@Entity('api_keys')
export class ApiKey {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Exclude()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Exclude()
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @ApiProperty({ example: 'Integração do CRM' })
  @Column({ length: 80 })
  name: string;

  /** Início visível da chave (ex.: mlk_a1b2c3d4), para reconhecê-la na lista. */
  @ApiProperty({ example: 'mlk_a1b2c3d4' })
  @Column({ length: 16 })
  prefix: string;

  @Exclude()
  @Column({ name: 'key_hash', length: 64, unique: true })
  keyHash: string;

  @ApiPropertyOptional()
  @Column({ name: 'last_used_at', type: 'datetime', precision: 3, nullable: true })
  lastUsedAt: Date | null;

  @ApiPropertyOptional()
  @Column({ name: 'revoked_at', type: 'datetime', precision: 3, nullable: true })
  revokedAt: Date | null;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt: Date;
}
