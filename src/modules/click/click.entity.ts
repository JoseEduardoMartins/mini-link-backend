import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Url } from '@/modules/url/url.entity';

/**
 * Um acesso a um link curto. Pela LGPD não guardamos o IP: só um hash com sal
 * diário (permite contar visitantes únicos no dia sem identificar ninguém).
 */
@Entity('clicks')
@Index('idx_clicks_url_clicked', ['urlId', 'clickedAt'])
export class Click {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'url_id', type: 'uuid' })
  urlId: string;

  @ManyToOne(() => Url, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'url_id' })
  url?: Url;

  @Column({
    name: 'clicked_at',
    type: 'datetime',
    precision: 3,
    default: () => 'CURRENT_TIMESTAMP(3)',
  })
  clickedAt: Date;

  @Column({ name: 'ip_hash', type: 'varchar', length: 64, nullable: true })
  ipHash: string | null;

  /** ISO 3166-1 alfa-2 (ex.: BR). */
  @Column({ type: 'varchar', length: 2, nullable: true })
  country: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  region: string | null;

  /** desktop | mobile | tablet | other */
  @Column({ type: 'varchar', length: 20, nullable: true })
  device: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  browser: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  os: string | null;

  /** Só o host de origem (nunca a URL completa do Referer). */
  @Column({ name: 'referrer_host', type: 'varchar', length: 255, nullable: true })
  referrerHost: string | null;

  @Column({ name: 'is_bot', default: false })
  isBot: boolean;
}
