import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { IsPassword } from '@/common/validation/password.decorator';

export class UpdateProfileDto {
  @ApiProperty({ example: 'Maria Souza' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @MaxLength(72)
  currentPassword: string;

  @IsPassword('Nova senha')
  newPassword: string;
}

export class DeleteAccountDto {
  @ApiProperty({ description: 'Senha atual, para confirmar a exclusão' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(72)
  password: string;
}
