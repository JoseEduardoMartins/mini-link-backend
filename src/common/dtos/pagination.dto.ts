import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/** Teto do tamanho de página: evita que `?limit=999999` force um `take` ilimitado. */
export const MAX_PAGE_SIZE = 100;

/**
 * Teto das rotas `/options` (id + nome para seletores). Bem acima de qualquer
 * empresa real, mas ainda um limite: a consulta nunca fica sem `take`.
 */
export const OPTIONS_LIMIT = 5000;

export class PaginationDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: MAX_PAGE_SIZE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  limit?: number = 10;
}
