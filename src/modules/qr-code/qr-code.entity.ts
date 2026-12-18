import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { Url } from '@/modules/url/url.entity';

/** Estilo do QR Code de um link (1:1). Sem registro → estilo padrão. */
@Entity('qr_codes')
export class QrCode {
  @PrimaryColumn({ name: 'url_id', type: 'uuid' })
  urlId: string;

  @OneToOne(() => Url, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'url_id' })
  url?: Url;

  @ApiProperty({ example: '#111827' })
  @Column({ name: 'fg_color', length: 7, default: '#000000' })
  fgColor: string;

  @ApiProperty({ example: '#ffffff' })
  @Column({ name: 'bg_color', length: 7, default: '#ffffff' })
  bgColor: string;

  @ApiProperty({ example: 512 })
  @Column({ type: 'int', default: 512 })
  size: number;

  @ApiProperty({ example: 2 })
  @Column({ type: 'int', default: 2 })
  margin: number;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 3 })
  updatedAt: Date;
}
