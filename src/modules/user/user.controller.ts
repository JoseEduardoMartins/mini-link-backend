import { Body, Controller, Delete, HttpCode, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetUser } from '@/common/decorators/get-user.decorator';
import { User } from './user.entity';
import { UserService } from './user.service';
import { ChangePasswordDto, DeleteAccountDto, UpdateProfileDto } from './dto/user.dto';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users/me')
export class UserController {
  constructor(private readonly users: UserService) {}

  @Patch()
  @ApiOperation({ summary: 'Atualiza o perfil do usuário logado' })
  update(@GetUser() user: User, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(user, dto);
  }

  @Patch('password')
  @HttpCode(204)
  @ApiOperation({ summary: 'Troca a senha (exige a senha atual). Derruba as outras sessões.' })
  changePassword(@GetUser() user: User, @Body() dto: ChangePasswordDto) {
    return this.users.changePassword(user, dto);
  }

  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: 'Exclui a conta e todos os dados (LGPD)' })
  remove(@GetUser() user: User, @Body() dto: DeleteAccountDto) {
    return this.users.deleteAccount(user, dto);
  }
}
