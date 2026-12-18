import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { EntityManager, Repository } from 'typeorm';
import { isUniqueViolation } from '@/common/helpers/pg-error.helper';
import { User, UserRole } from './user.entity';
import { ChangePasswordDto, DeleteAccountDto, UpdateProfileDto } from './dto/user.dto';

export const BCRYPT_ROUNDS = 10;

@Injectable()
export class UserService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  findById(id: string): Promise<User | null> {
    return this.repo.findOne({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repo.findOne({ where: { email: email.trim().toLowerCase() } });
  }

  async create(
    data: { name: string; email: string; password: string; role?: UserRole },
    manager?: EntityManager,
  ): Promise<User> {
    const repo = manager ? manager.getRepository(User) : this.repo;
    const user = repo.create({
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      passwordHash: await bcrypt.hash(data.password, BCRYPT_ROUNDS),
      role: data.role ?? UserRole.USER,
    });
    try {
      return await repo.save(user);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Já existe uma conta com este e-mail.');
      }
      throw error;
    }
  }

  async setPassword(userId: string, password: string, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(User) : this.repo;
    await repo.update(userId, { passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS) });
  }

  async updateProfile(user: User, dto: UpdateProfileDto): Promise<User> {
    await this.repo.update(user.id, { name: dto.name.trim() });
    return this.getOrFail(user.id);
  }

  async changePassword(user: User, dto: ChangePasswordDto): Promise<void> {
    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new BadRequestException('Senha atual incorreta.');
    }
    await this.setPassword(user.id, dto.newPassword);
  }

  /** LGPD: apaga a conta e, em cascata, links, cliques e chaves do usuário. */
  async deleteAccount(user: User, dto: DeleteAccountDto): Promise<void> {
    if (!(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new BadRequestException('Senha incorreta.');
    }
    await this.repo.delete(user.id);
  }

  async getOrFail(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('Usuário não encontrado.');
    return user;
  }
}
