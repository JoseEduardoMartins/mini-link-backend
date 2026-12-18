import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as QRCode from 'qrcode';
import { Repository } from 'typeorm';
import { Url } from '@/modules/url/url.entity';
import { QrCode } from './qr-code.entity';
import { UpdateQrCodeDto } from './dto/qr-code.dto';

export const DEFAULT_QR = { fgColor: '#000000', bgColor: '#ffffff', size: 512, margin: 2 };

/** Contraste mínimo para a maioria dos leitores conseguir ler o código. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

@Injectable()
export class QrCodeService {
  constructor(@InjectRepository(QrCode) private readonly repo: Repository<QrCode>) {}

  async getSettings(url: Url): Promise<Omit<QrCode, 'url' | 'updatedAt'>> {
    const saved = await this.repo.findOne({ where: { urlId: url.id } });
    const { fgColor, bgColor, size, margin } = saved ?? DEFAULT_QR;
    return { urlId: url.id, fgColor, bgColor, size, margin };
  }

  async updateSettings(url: Url, dto: UpdateQrCodeDto) {
    const next = { ...(await this.getSettings(url)), ...dto };
    if (contrastRatio(next.fgColor, next.bgColor) < 3) {
      throw new BadRequestException(
        'As cores do QR Code têm pouco contraste e ele pode não ser lido. Escolha cores mais diferentes.',
      );
    }
    await this.repo.save(this.repo.create(next));
    return this.getSettings(url);
  }

  async render(url: Url, format: 'png' | 'svg'): Promise<Buffer | string> {
    const s = await this.getSettings(url);
    const options = {
      errorCorrectionLevel: 'M' as const,
      margin: s.margin,
      width: s.size,
      color: { dark: s.fgColor, light: s.bgColor },
    };
    const content = url.shortUrl;
    return format === 'svg'
      ? QRCode.toString(content, { ...options, type: 'svg' })
      : QRCode.toBuffer(content, { ...options, type: 'png' });
  }
}
