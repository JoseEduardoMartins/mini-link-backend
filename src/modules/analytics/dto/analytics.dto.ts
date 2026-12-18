import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, ValidateBy } from 'class-validator';
import { PaginationDto } from '@/common/dtos/pagination.dto';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function isValidTimeZone(value: unknown): boolean {
  if (typeof value !== 'string' || !value) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export class AnalyticsQueryDto {
  @ApiPropertyOptional({
    example: '2026-11-17',
    description: 'Dia inicial (padrão: 30 dias atrás)',
  })
  @IsOptional()
  @Matches(DATE_ONLY, { message: 'Data inicial: use o formato AAAA-MM-DD.' })
  from?: string;

  @ApiPropertyOptional({
    example: '2026-12-17',
    description: 'Dia final, inclusivo (padrão: hoje)',
  })
  @IsOptional()
  @Matches(DATE_ONLY, { message: 'Data final: use o formato AAAA-MM-DD.' })
  to?: string;

  @ApiPropertyOptional({ example: 'America/Sao_Paulo', description: 'Fuso dos dias do gráfico' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  @ValidateBy({
    name: 'isTimeZone',
    validator: { validate: isValidTimeZone, defaultMessage: () => 'Fuso horário inválido.' },
  })
  tz?: string;
}

export class ClickHistoryQueryDto extends PaginationDto {}
