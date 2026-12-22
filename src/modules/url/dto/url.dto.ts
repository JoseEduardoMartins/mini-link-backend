import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ListQueryDto } from '@/common/dtos/list-query.dto';
import { CUSTOM_CODE_PATTERN } from '../code-generator.helper';
import { MAX_URL_LENGTH } from '../url-validation.helper';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Texto vazio vira null (limpa o campo na edição). */
const emptyToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === '' ? null : trim({ value });

export class CreateUrlDto {
  @ApiProperty({ example: 'https://exemplo.com/uma/url/muito/longa?utm_source=instagram' })
  @Transform(trim)
  @IsNotEmpty()
  @IsString()
  @MaxLength(MAX_URL_LENGTH)
  originalUrl: string;

  @ApiPropertyOptional({ example: 'Campanha de Natal' })
  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string | null;

  @ApiPropertyOptional({
    example: 'natal-2026',
    description: 'Código personalizado (3 a 32: letras, números, - e _). Vazio = gerado.',
  })
  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @Matches(CUSTOM_CODE_PATTERN, {
    message: 'Código: use de 3 a 32 caracteres entre letras, números, - e _.',
  })
  code?: string | null;

  @ApiPropertyOptional({ example: '2026-12-31T23:59:59-03:00', description: 'Expiração (futura)' })
  @Transform(emptyToNull)
  @IsOptional()
  @IsISO8601()
  expiresAt?: string | null;
}

/** O código não muda depois de criado: quem já recebeu o link continuaria com o antigo. */
export class UpdateUrlDto {
  @ApiPropertyOptional()
  @Transform(trim)
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  @MaxLength(MAX_URL_LENGTH)
  originalUrl?: string;

  @ApiPropertyOptional({ nullable: true })
  @Transform(emptyToNull)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string | null;

  @ApiPropertyOptional({ nullable: true, description: 'null remove a expiração' })
  @Transform(emptyToNull)
  @IsOptional()
  @IsISO8601()
  expiresAt?: string | null;
}

export const URL_LIST_STATUS = ['active', 'expired', 'blocked'] as const;
export const URL_LIST_SORT = ['createdAt', 'clickCount', 'lastClickedAt'] as const;

export class ListUrlsQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: URL_LIST_STATUS })
  @IsOptional()
  @IsIn(URL_LIST_STATUS)
  status?: (typeof URL_LIST_STATUS)[number];

  @ApiPropertyOptional({ example: 'natal-2026', description: 'Só links com esta utm_campaign' })
  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  campaign?: string;

  @ApiPropertyOptional({ enum: URL_LIST_SORT, default: 'createdAt' })
  @IsOptional()
  @IsIn(URL_LIST_SORT)
  sort?: (typeof URL_LIST_SORT)[number] = 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc' = 'desc';
}

export class CheckCodeQueryDto {
  @ApiProperty({ example: 'natal-2026' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(64)
  code: string;
}
