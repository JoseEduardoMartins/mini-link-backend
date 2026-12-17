import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetUser } from '@/common/decorators/get-user.decorator';
import { User } from '@/modules/user/user.entity';
import { AnalyticsService } from './analytics.service';
import { AnalyticsQueryDto, ClickHistoryQueryDto } from './dto/analytics.dto';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller()
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('analytics/overview')
  @ApiOperation({ summary: 'Visão geral da conta no período (série, top links, origens)' })
  overview(@GetUser() user: User, @Query() query: AnalyticsQueryDto) {
    return this.analytics.overview(user, query);
  }

  @Get('links/:id/analytics')
  @ApiOperation({ summary: 'Estatísticas de um link no período' })
  forLink(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analytics.forLink(user, id, query);
  }

  @Get('links/:id/clicks')
  @ApiOperation({ summary: 'Histórico de acessos de um link (mais recentes primeiro)' })
  history(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ClickHistoryQueryDto,
  ) {
    return this.analytics.history(user, id, query);
  }
}
