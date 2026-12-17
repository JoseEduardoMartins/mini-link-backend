import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsHexColor, IsIn, IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

const HEX6 = /^#[0-9a-fA-F]{6}$/;

export class UpdateQrCodeDto {
  @ApiPropertyOptional({ example: '#111827' })
  @IsOptional()
  @IsHexColor()
  @Matches(HEX6, { message: 'Cor do QR Code: use o formato #RRGGBB.' })
  fgColor?: string;

  @ApiPropertyOptional({ example: '#ffffff' })
  @IsOptional()
  @IsHexColor()
  @Matches(HEX6, { message: 'Cor de fundo: use o formato #RRGGBB.' })
  bgColor?: string;

  @ApiPropertyOptional({ example: 512, minimum: 128, maximum: 2048 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(128)
  @Max(2048)
  size?: number;

  @ApiPropertyOptional({ example: 2, minimum: 0, maximum: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10)
  margin?: number;
}

export class QrImageQueryDto {
  @ApiPropertyOptional({ enum: ['png', 'svg'], default: 'png' })
  @IsOptional()
  @IsIn(['png', 'svg'])
  format?: 'png' | 'svg' = 'png';

  @ApiPropertyOptional({ description: '1 = baixar como arquivo' })
  @IsOptional()
  @IsIn(['0', '1'])
  download?: '0' | '1';
}
