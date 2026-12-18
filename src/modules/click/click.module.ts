import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Url } from '@/modules/url/url.entity';
import { Click } from './click.entity';
import { ClickService } from './click.service';

@Module({
  imports: [TypeOrmModule.forFeature([Click, Url])],
  providers: [ClickService],
  exports: [ClickService, TypeOrmModule],
})
export class ClickModule {}
