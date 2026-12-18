import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { randomToken, sha256 } from '@/common/helpers/hash.helper';
import { MailService } from '@/modules/mail/mail.service';
import { User } from '@/modules/user/user.entity';
import { UserService } from '@/modules/user/user.service';
import { ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './dto/auth.dto';
import { PasswordResetToken } from './password-reset-token.entity';
import { passwordVersion } from './password-version';

/** Hash fixo usado quando o e-mail não existe: o login leva o mesmo tempo nos dois casos. */
const DUMMY_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8.yZbYV0Lr6mvhGdQX4KBIW3tFYcAG';
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

export interface AuthResult {
  accessToken: string;
  user: User;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UserService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
    private readonly dataSource: DataSource,
    @InjectRepository(PasswordResetToken)
    private readonly resetTokens: Repository<PasswordResetToken>,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const user = await this.users.create(dto);
    return this.issue(user);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.users.findByEmail(dto.email);
    const ok = await bcrypt.compare(dto.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw new UnauthorizedException('E-mail ou senha incorretos.');
    if (!user.isActive) {
      throw new UnauthorizedException('Conta desativada. Fale com o suporte.');
    }
    return this.issue(user);
  }

  /** Sempre responde igual, exista ou não a conta (não vaza quais e-mails são cadastrados). */
  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.users.findByEmail(dto.email);
    if (!user || !user.isActive) return;

    const token = randomToken();
    await this.resetTokens.save(
      this.resetTokens.create({
        userId: user.id,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
        usedAt: null,
      }),
    );
    const link = `${this.config.get('app.frontendUrl')}/reset-password?token=${token}`;
    try {
      await this.mail.send({
        to: user.email,
        subject: 'mini-link — redefinição de senha',
        text:
          `Olá, ${user.name}!\n\nPara criar uma nova senha, acesse o link abaixo ` +
          `(válido por 1 hora):\n${link}\n\nSe você não pediu a troca, ignore este e-mail.`,
      });
    } catch (error) {
      // Falha de SMTP não pode virar 500 nem revelar que a conta existe.
      this.logger.error(`Falha ao enviar e-mail de redefinição: ${(error as Error).message}`);
    }
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(PasswordResetToken);
      const record = await repo.findOne({
        where: { tokenHash: sha256(dto.token), usedAt: IsNull(), expiresAt: MoreThan(new Date()) },
        lock: { mode: 'pessimistic_write' },
      });
      if (!record) {
        throw new BadRequestException('Link de redefinição inválido ou expirado. Peça um novo.');
      }
      await this.users.setPassword(record.userId, dto.newPassword, manager);
      // Invalida este e qualquer outro link pendente do mesmo usuário.
      await repo.update({ userId: record.userId, usedAt: IsNull() }, { usedAt: new Date() });
    });
  }

  private issue(user: User): AuthResult {
    const accessToken = this.jwt.sign({
      sub: user.id,
      role: user.role,
      pv: passwordVersion(user.passwordHash),
    });
    return { accessToken, user };
  }
}
