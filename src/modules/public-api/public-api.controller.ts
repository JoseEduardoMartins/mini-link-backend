import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { GetUser } from '@/common/decorators/get-user.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { AnalyticsService } from '@/modules/analytics/analytics.service';
import { AnalyticsQueryDto } from '@/modules/analytics/dto/analytics.dto';
import { ApiKeyGuard } from '@/modules/api-key/api-key.guard';
import { CreateUrlDto, ListUrlsQueryDto } from '@/modules/url/dto/url.dto';
import { UrlService } from '@/modules/url/url.service';
import { User } from '@/modules/user/user.entity';

/**
 * API pública v1 para integrações (header `x-api-key`). Mesmas regras do painel:
 * escopo do dono da chave, validação do destino e limites do plano.
 */
@ApiTags('public-api v1')
@ApiSecurity('api-key')
@Public()
@UseGuards(ApiKeyGuard)
@Throttle({ default: { limit: 60, ttl: 60_000 } })
@Controller('v1/links')
export class PublicApiController {
  constructor(
    private readonly urls: UrlService,
    private readonly analytics: AnalyticsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Encurta uma URL' })
  create(@GetUser() user: User, @Body() dto: CreateUrlDto) {
    return this.urls.create(user, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista os links da conta' })
  list(@GetUser() user: User, @Query() query: ListUrlsQueryDto) {
    return this.urls.findAll(user, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhe de um link' })
  get(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.urls.findOwned(user, id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Exclui um link' })
  remove(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.urls.remove(user, id);
  }

  @Get(':id/analytics')
  @ApiOperation({ summary: 'Estatísticas de um link no período' })
  stats(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analytics.forLink(user, id, query);
  }
}
