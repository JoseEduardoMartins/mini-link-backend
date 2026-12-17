import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AbuseReport } from '@/modules/abuse-report/abuse-report.entity';
import { Url } from '@/modules/url/url.entity';
import { UrlModule } from '@/modules/url/url.module';
import { User } from '@/modules/user/user.entity';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, Url, AbuseReport]), UrlModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
