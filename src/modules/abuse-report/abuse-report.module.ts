import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Url } from '@/modules/url/url.entity';
import { AbuseReport } from './abuse-report.entity';
import { AbuseReportController } from './abuse-report.controller';
import { AbuseReportService } from './abuse-report.service';

@Module({
  imports: [TypeOrmModule.forFeature([AbuseReport, Url])],
  controllers: [AbuseReportController],
  providers: [AbuseReportService],
})
export class AbuseReportModule {}
