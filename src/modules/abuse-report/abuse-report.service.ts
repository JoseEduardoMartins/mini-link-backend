import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Url } from '@/modules/url/url.entity';
import { AbuseReport } from './abuse-report.entity';
import { CreateAbuseReportDto } from './dto/abuse-report.dto';

@Injectable()
export class AbuseReportService {
  constructor(
    @InjectRepository(AbuseReport) private readonly reports: Repository<AbuseReport>,
    @InjectRepository(Url) private readonly urls: Repository<Url>,
  ) {}

  /** Denúncia pública. Não devolve nada sobre o link (nem destino, nem dono). */
  async create(dto: CreateAbuseReportDto): Promise<{ received: true }> {
    const url = await this.urls.findOne({ where: { code: dto.code }, select: { id: true } });
    if (!url) throw new NotFoundException('Não encontramos um link com esse código.');
    await this.reports.insert({
      urlId: url.id,
      reason: dto.reason,
      details: dto.details ?? null,
      reporterEmail: dto.reporterEmail ?? null,
    });
    return { received: true };
  }
}
