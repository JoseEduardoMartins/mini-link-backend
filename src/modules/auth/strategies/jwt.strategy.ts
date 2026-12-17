import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { User } from '@/modules/user/user.entity';
import { UserService } from '@/modules/user/user.service';
import { passwordVersion } from '../password-version';

export interface JwtPayload {
  sub: string;
  role: string;
  /** Versão da senha (ver passwordVersion): trocar a senha derruba o token. */
  pv: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly users: UserService,
    config: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('jwt.secret'),
    });
  }

  async validate(payload: JwtPayload): Promise<User> {
    const user = await this.users.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Usuário não encontrado ou desativado.');
    }
    if (payload.pv !== passwordVersion(user.passwordHash)) {
      throw new UnauthorizedException('Sua senha foi alterada. Entre novamente.');
    }
    return user;
  }
}
