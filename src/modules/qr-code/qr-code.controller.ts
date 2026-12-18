import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { GetUser } from '@/common/decorators/get-user.decorator';
import { UrlService } from '@/modules/url/url.service';
import { User } from '@/modules/user/user.entity';
import { QrCodeService } from './qr-code.service';
import { QrImageQueryDto, UpdateQrCodeDto } from './dto/qr-code.dto';

@ApiTags('qr-code')
@ApiBearerAuth()
@Controller('links/:id/qr')
export class QrCodeController {
  constructor(
    private readonly urls: UrlService,
    private readonly qr: QrCodeService,
  ) {}

  @Get()
  @ApiProduces('image/png', 'image/svg+xml')
  @ApiOperation({ summary: 'Imagem do QR Code do link curto (PNG ou SVG)' })
  async image(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: QrImageQueryDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const url = await this.urls.findOwned(user, id);
    const format = query.format ?? 'png';
    const body = await this.qr.render(url, format);
    res.set({
      'Content-Type': format === 'svg' ? 'image/svg+xml' : 'image/png',
      'Cache-Control': 'private, no-store',
      'Content-Disposition': `${query.download === '1' ? 'attachment' : 'inline'}; filename="mini-link-${url.code}.${format}"`,
    });
    return new StreamableFile(typeof body === 'string' ? Buffer.from(body) : body);
  }

  @Get('settings')
  @ApiOperation({ summary: 'Estilo do QR Code (cores, tamanho, margem)' })
  async settings(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.qr.getSettings(await this.urls.findOwned(user, id));
  }

  @Put('settings')
  @ApiOperation({ summary: 'Salva o estilo do QR Code' })
  async update(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateQrCodeDto,
  ) {
    return this.qr.updateSettings(await this.urls.findOwned(user, id), dto);
  }
}
