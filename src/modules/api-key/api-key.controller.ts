import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetUser } from '@/common/decorators/get-user.decorator';
import { User } from '@/modules/user/user.entity';
import { ApiKeyService } from './api-key.service';
import { CreateApiKeyDto } from './dto/api-key.dto';

@ApiTags('api-keys')
@ApiBearerAuth()
@Controller('api-keys')
export class ApiKeyController {
  constructor(private readonly apiKeys: ApiKeyService) {}

  @Get()
  @ApiOperation({ summary: 'Chaves de API do usuário (sem o segredo)' })
  list(@GetUser() user: User) {
    return this.apiKeys.list(user);
  }

  @Post()
  @ApiOperation({ summary: 'Cria uma chave. O campo `key` só é exibido nesta resposta.' })
  create(@GetUser() user: User, @Body() dto: CreateApiKeyDto) {
    return this.apiKeys.create(user, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Revoga uma chave (para de funcionar na hora)' })
  revoke(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.apiKeys.revoke(user, id);
  }
}
