import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationDto } from './pagination.dto';

/**
 * Query base de listagem: paginação + busca textual opcional.
 * Cada módulo estende este DTO para adicionar o seu próprio `status` tipado
 * (o ValidationPipe com forbidNonWhitelisted exige declarar todo query param).
 */
export class ListQueryDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Termo de busca textual' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;
}
