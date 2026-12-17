import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '@/modules/user/user.entity';

export const GetUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): User => {
  return ctx.switchToHttp().getRequest().user;
});
