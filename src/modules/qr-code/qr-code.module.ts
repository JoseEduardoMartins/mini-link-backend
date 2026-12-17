import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UrlModule } from '@/modules/url/url.module';
import { QrCode } from './qr-code.entity';
import { QrCodeController } from './qr-code.controller';
import { QrCodeService } from './qr-code.service';

@Module({
  imports: [TypeOrmModule.forFeature([QrCode]), UrlModule],
  controllers: [QrCodeController],
  providers: [QrCodeService],
})
export class QrCodeModule {}
