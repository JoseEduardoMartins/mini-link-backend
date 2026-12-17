import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Column, Entity, PrimaryColumn } from 'typeorm';

export enum PlanCode {
  FREE = 'free',
  PRO = 'pro',
  BUSINESS = 'business',
}

@Entity('plans')
export class Plan {
  @ApiProperty({ enum: PlanCode })
  @PrimaryColumn({ length: 20 })
  code: string;

  @ApiProperty()
  @Column({ length: 60 })
  name: string;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 300, nullable: true })
  description: string | null;

  @ApiProperty({ description: 'Preço mensal em centavos (BRL)' })
  @Column({ name: 'price_cents', type: 'int', default: 0 })
  priceCents: number;

  @ApiPropertyOptional({ description: 'null = ilimitado', nullable: true })
  @Column({ name: 'max_links_per_month', type: 'int', nullable: true })
  maxLinksPerMonth: number | null;

  @ApiProperty()
  @Column({ name: 'custom_codes', default: false })
  customCodes: boolean;

  @ApiProperty()
  @Column({ name: 'api_access', default: false })
  apiAccess: boolean;

  @ApiProperty()
  @Column({ name: 'max_api_keys', type: 'int', default: 0 })
  maxApiKeys: number;

  @ApiProperty({ description: 'Quantos dias de histórico o analytics mostra' })
  @Column({ name: 'analytics_days', type: 'int', default: 30 })
  analyticsDays: number;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}
