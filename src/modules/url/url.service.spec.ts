import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { User } from '@/modules/user/user.entity';
import { UrlCacheService } from './url-cache.service';
import { UrlService } from './url.service';

const uniqueError = () => {
  const e = new QueryFailedError('INSERT', [], new Error('dup'));
  (e as any).driverError = { code: 'ER_DUP_ENTRY', errno: 1062 };
  return e;
};

describe('UrlService', () => {
  const user = { id: 'u1' } as User;
  const repo = {
    create: jest.fn((x) => ({ ...x })),
    save: jest.fn(async (x) => ({ id: 'l1', ...x })),
    findOne: jest.fn(),
    exists: jest.fn(),
    softDelete: jest.fn(),
  };
  const cache = new UrlCacheService();
  const config = {
    get: jest.fn(
      (key: string) =>
        ({
          'app.shortBaseUrl': 'https://mini-link.app',
          'app.frontendUrl': 'https://painel.mini-link.app',
          'app.blockedDomains': ['bloqueado.com'],
        })[key],
    ),
  };
  const plans = {
    assertCanCreateLink: jest.fn().mockResolvedValue({ code: 'pro', customCodes: true }),
    assertFeature: jest.fn(),
  };
  const service = new UrlService(repo as any, cache, config as any, plans as any);

  beforeEach(() => {
    jest.clearAllMocks();
    cache.clear();
    repo.exists.mockResolvedValue(false);
  });

  it('cria com código gerado e devolve a URL curta', async () => {
    const url = await service.create(user, { originalUrl: 'https://exemplo.com' });
    expect(url.code).toMatch(/^[0-9A-Za-z]{7}$/);
    expect(url.isCustom).toBe(false);
    expect(url.userId).toBe('u1');
    expect(url.shortUrl).toBe(`https://mini-link.app/${url.code}`);
  });

  it('tenta outro código quando o gerado colide', async () => {
    repo.save.mockRejectedValueOnce(uniqueError());
    const url = await service.create(user, { originalUrl: 'https://exemplo.com' });
    expect(repo.save).toHaveBeenCalledTimes(2);
    expect(url.id).toBe('l1');
  });

  it('código personalizado reservado ou em uso dá 409', async () => {
    await expect(
      service.create(user, { originalUrl: 'https://exemplo.com', code: 'Dashboard' }),
    ).rejects.toBeInstanceOf(ConflictException);
    repo.exists.mockResolvedValue(true);
    await expect(
      service.create(user, { originalUrl: 'https://exemplo.com', code: 'minha-promo' }),
    ).rejects.toThrow('já está em uso');
  });

  it('corrida no código personalizado (UNIQUE do banco) também vira 409', async () => {
    repo.save.mockRejectedValueOnce(uniqueError());
    await expect(
      service.create(user, { originalUrl: 'https://exemplo.com', code: 'minha-promo' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('recusa destino da própria plataforma ou bloqueado', async () => {
    await expect(
      service.create(user, { originalUrl: 'https://mini-link.app/abc' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(user, { originalUrl: 'https://painel.mini-link.app/x' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(user, { originalUrl: 'https://www.bloqueado.com' }),
    ).rejects.toThrow('não é permitido');
  });

  it('respeita os limites do plano (cota e código personalizado)', async () => {
    await service.create(user, { originalUrl: 'https://exemplo.com', code: 'minha-promo' });
    expect(plans.assertCanCreateLink).toHaveBeenCalledWith(user);
    expect(plans.assertFeature).toHaveBeenCalledWith(user, 'customCodes', expect.anything());
    plans.assertCanCreateLink.mockRejectedValueOnce(new Error('cota'));
    await expect(service.create(user, { originalUrl: 'https://exemplo.com' })).rejects.toThrow(
      'cota',
    );
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it('só acha link do próprio dono (filtra por userId)', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findOwned(user, 'l9')).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 'l9', userId: 'u1' } });
  });

  it('editar invalida o cache do redirect', async () => {
    repo.findOne.mockResolvedValue({
      id: 'l1',
      userId: 'u1',
      code: 'abc1234',
      originalUrl: 'https://a.com',
    });
    cache.set('abc1234', {
      id: 'l1',
      originalUrl: 'https://a.com',
      status: 'active' as any,
      expiresAt: null,
      ownerActive: true,
    });
    await service.update(user, 'l1', { originalUrl: 'https://b.com' });
    expect(cache.get('abc1234')).toBeUndefined();
  });

  it('guarda a campanha do destino ao criar', async () => {
    const url = await service.create(user, {
      originalUrl: 'https://loja.com/?utm_source=ig&utm_campaign=natal',
    });
    expect(url.utmCampaign).toBe('natal');
    const plain = await service.create(user, { originalUrl: 'https://loja.com/' });
    expect(plain.utmCampaign).toBeNull();
  });

  it('trocar o destino atualiza a campanha; editar só o nome mantém', async () => {
    const stored = {
      id: 'l1',
      userId: 'u1',
      code: 'abc1234',
      originalUrl: 'https://a.com/?utm_campaign=velha',
      utmCampaign: 'velha',
    };
    repo.findOne.mockResolvedValue(stored);
    expect((await service.update(user, 'l1', { title: 'Novo nome' })).utmCampaign).toBe('velha');
    const moved = await service.update(user, 'l1', {
      originalUrl: 'https://a.com/?utm_campaign=nova',
    });
    expect(moved.utmCampaign).toBe('nova');
    const cleared = await service.update(user, 'l1', { originalUrl: 'https://a.com/' });
    expect(cleared.utmCampaign).toBeNull();
  });

  it('resolve usa o cache (inclusive para código inexistente)', async () => {
    repo.findOne.mockResolvedValue(null);
    await service.resolve('nada');
    await service.resolve('nada');
    expect(repo.findOne).toHaveBeenCalledTimes(1);
  });

  it('resolve informa se o dono está ativo; limpar o cache força nova consulta', async () => {
    repo.findOne.mockResolvedValue({
      id: 'l1',
      originalUrl: 'https://a.com/',
      status: 'active',
      expiresAt: null,
      user: { id: 'u1', isActive: false },
    });
    await expect(service.resolve('abc1234')).resolves.toMatchObject({ ownerActive: false });
    service.clearResolveCache();
    await service.resolve('abc1234');
    expect(repo.findOne).toHaveBeenCalledTimes(2);
  });
});
