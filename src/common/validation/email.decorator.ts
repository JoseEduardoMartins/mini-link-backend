import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, MaxLength } from 'class-validator';

/** E-mail normalizado (sem espaços, minúsculo) para não duplicar contas. */
export function IsNormalizedEmail() {
  return applyDecorators(
    ApiProperty({ example: 'voce@exemplo.com' }),
    Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value)),
    IsNotEmpty(),
    IsEmail(),
    MaxLength(254),
  );
}
