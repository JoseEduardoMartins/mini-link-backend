import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { GetUser } from '@/common/decorators/get-user.decorator';
import { User } from '@/modules/user/user.entity';
import { UrlService } from './url.service';
import { CheckCodeQueryDto, CreateUrlDto, ListUrlsQueryDto, UpdateUrlDto } from './dto/url.dto';

@ApiTags('links')
@ApiBearerAuth()
@Controller('links')
export class UrlController {
  constructor(private readonly urls: UrlService) {}

  @Post()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Encurta uma URL (código gerado ou personalizado)' })
  create(@GetUser() user: User, @Body() dto: CreateUrlDto) {
    return this.urls.create(user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista os links do usuário (busca, status, ordenação)' })
  findAll(@GetUser() user: User, @Query() query: ListUrlsQueryDto) {
    return this.urls.findAll(user, query);
  }

  // Antes de ':id', senão "campaigns" e "check-code" cairiam como id.
  @Get('campaigns')
  @ApiOperation({ summary: 'Campanhas (utm_campaign) dos links, com total de links e cliques' })
  campaigns(@GetUser() user: User) {
    return this.urls.campaigns(user);
  }

  @Get('check-code')
  @ApiOperation({ summary: 'Verifica se um código personalizado está livre' })
  checkCode(@Query() query: CheckCodeQueryDto) {
    return this.urls.checkCode(query.code);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhe de um link' })
  findOne(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.urls.findOwned(user, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita destino, título ou expiração (o código não muda)' })
  update(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUrlDto) {
    return this.urls.update(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Exclui um link (o código continua reservado)' })
  remove(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.urls.remove(user, id);
  }
}
