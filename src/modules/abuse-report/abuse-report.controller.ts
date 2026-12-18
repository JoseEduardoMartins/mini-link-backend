import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '@/common/decorators/public.decorator';
import { AbuseReportService } from './abuse-report.service';
import { CreateAbuseReportDto } from './dto/abuse-report.dto';

@ApiTags('reports')
@Controller('reports')
export class AbuseReportController {
  constructor(private readonly reports: AbuseReportService) {}

  @Public()
  @Post()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Denuncia um link curto (público, sem login)' })
  create(@Body() dto: CreateAbuseReportDto) {
    return this.reports.create(dto);
  }
}
