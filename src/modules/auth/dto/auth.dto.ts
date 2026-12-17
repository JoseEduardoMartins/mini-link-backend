import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { IsNormalizedEmail } from '@/common/validation/email.decorator';
import { IsPassword } from '@/common/validation/password.decorator';

export class RegisterDto {
  @ApiProperty({ example: 'Maria Souza' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @IsNormalizedEmail()
  email: string;

  @IsPassword()
  password: string;
}

export class LoginDto {
  @IsNormalizedEmail()
  email: string;

  @ApiProperty({ example: 'senhaForte123' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(72)
  password: string;
}

export class ForgotPasswordDto {
  @IsNormalizedEmail()
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ description: 'Token recebido por e-mail' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  token: string;

  @IsPassword('Nova senha')
  newPassword: string;
}
