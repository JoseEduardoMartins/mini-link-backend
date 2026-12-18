import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetUser } from '@/common/decorators/get-user.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { User } from '@/modules/user/user.entity';
import { PlanService } from './plan.service';

@ApiTags('plans')
@Controller()
export class PlanController {
  constructor(private readonly plans: PlanService) {}

  @Public()
  @Get('plans')
  @ApiOperation({ summary: 'Planos disponíveis (público, para a página de preços)' })
  list() {
    return this.plans.listPublic();
  }

  @Get('subscription/me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Plano atual, assinatura e uso do mês' })
  mine(@GetUser() user: User) {
    return this.plans.subscriptionOf(user);
  }
}
