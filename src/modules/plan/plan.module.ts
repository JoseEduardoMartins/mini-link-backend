import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKey } from '@/modules/api-key/api-key.entity';
import { Url } from '@/modules/url/url.entity';
import { Plan } from './plan.entity';
import { PlanController } from './plan.controller';
import { PlanService } from './plan.service';
import { Subscription } from './subscription.entity';

/** Global: limites de plano são consultados por links, analytics e chaves de API. */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Plan, Subscription, Url, ApiKey])],
  controllers: [PlanController],
  providers: [PlanService],
  exports: [PlanService],
})
export class PlanModule {}
