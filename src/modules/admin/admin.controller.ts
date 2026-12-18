import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetUser } from '@/common/decorators/get-user.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { User, UserRole } from '@/modules/user/user.entity';
import { AdminService } from './admin.service';
import {
  AdminLinksQueryDto,
  AdminReportsQueryDto,
  AdminSetPlanDto,
  AdminUpdateUserDto,
  AdminUsersQueryDto,
  BlockLinkDto,
  ResolveReportDto,
} from './dto/admin.dto';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Indicadores gerais da plataforma' })
  stats() {
    return this.admin.stats();
  }

  @Get('users')
  @ApiOperation({ summary: 'Usuários (com plano e quantidade de links)' })
  users(@Query() query: AdminUsersQueryDto) {
    return this.admin.listUsers(query);
  }

  @Patch('users/:id')
  @ApiOperation({ summary: 'Ativa/desativa ou muda o perfil de um usuário' })
  updateUser(
    @GetUser() admin: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminUpdateUserDto,
  ) {
    return this.admin.updateUser(admin, id, dto);
  }

  @Put('users/:id/plan')
  @ApiOperation({ summary: 'Troca o plano do usuário (sem cobrança)' })
  setPlan(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AdminSetPlanDto) {
    return this.admin.setPlan(id, dto.planCode);
  }

  @Get('links')
  @ApiOperation({ summary: 'Todos os links da plataforma' })
  links(@Query() query: AdminLinksQueryDto) {
    return this.admin.listLinks(query);
  }

  @Post('links/:id/block')
  @ApiOperation({ summary: 'Bloqueia um link (o redirect passa a cair na página de bloqueio)' })
  block(@Param('id', ParseUUIDPipe) id: string, @Body() dto: BlockLinkDto) {
    return this.admin.blockLink(id, dto.reason ?? null);
  }

  @Post('links/:id/unblock')
  @ApiOperation({ summary: 'Desbloqueia um link' })
  unblock(@Param('id', ParseUUIDPipe) id: string) {
    return this.admin.unblockLink(id);
  }

  @Get('reports')
  @ApiOperation({ summary: 'Denúncias de links' })
  reports(@Query() query: AdminReportsQueryDto) {
    return this.admin.listReports(query);
  }

  @Patch('reports/:id')
  @ApiOperation({ summary: 'Resolve ou descarta uma denúncia (opcionalmente bloqueando o link)' })
  resolve(
    @GetUser() admin: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResolveReportDto,
  ) {
    return this.admin.resolveReport(admin, id, dto);
  }
}
