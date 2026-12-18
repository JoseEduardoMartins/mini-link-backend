import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { AbuseReason } from '../abuse-report.entity';

const trimOrNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class CreateAbuseReportDto {
  @ApiProperty({ example: 'aZ3k9Qx', description: 'Código do link curto denunciado' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty()
  @IsString()
  @MaxLength(64)
  code: string;

  @ApiProperty({ enum: AbuseReason })
  @IsEnum(AbuseReason)
  reason: AbuseReason;

  @ApiPropertyOptional({ example: 'A página pede a senha do banco.' })
  @Transform(trimOrNull)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  details?: string | null;

  @ApiPropertyOptional({ example: 'voce@exemplo.com', description: 'Opcional, para retorno' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() || null : value,
  )
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  reporterEmail?: string | null;
}
