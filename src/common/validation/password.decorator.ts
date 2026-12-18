import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
  ValidateBy,
  buildMessage,
} from 'class-validator';

export const PASSWORD_MIN_LENGTH = 8;
/** O bcrypt só considera os primeiros 72 bytes; além disso a senha seria cortada em silêncio. */
export const PASSWORD_MAX_LENGTH = 72;

export function hasLettersAndNumbers(value: unknown): boolean {
  return typeof value === 'string' && /\p{L}/u.test(value) && /\d/.test(value);
}

/**
 * Regra única de senha nova (cadastro, criação de login, redefinição e troca):
 * de 8 a 72 caracteres, com letras e números. O login não usa esta regra, para
 * quem já tem senha antiga mais curta continuar entrando.
 */
export function IsPassword(description = 'Senha') {
  return applyDecorators(
    ApiProperty({
      example: 'senhaForte123',
      description: `${description} (${PASSWORD_MIN_LENGTH} a ${PASSWORD_MAX_LENGTH} caracteres, com letras e números)`,
      minLength: PASSWORD_MIN_LENGTH,
      maxLength: PASSWORD_MAX_LENGTH,
    }),
    IsNotEmpty(),
    IsString(),
    MinLength(PASSWORD_MIN_LENGTH),
    MaxLength(PASSWORD_MAX_LENGTH),
    ValidateBy({
      name: 'passwordStrength',
      validator: {
        validate: hasLettersAndNumbers,
        defaultMessage: buildMessage((each) => `${each}$property must contain letters and numbers`),
      },
    }),
  );
}
