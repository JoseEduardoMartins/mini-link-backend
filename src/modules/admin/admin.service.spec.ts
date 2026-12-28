import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UrlStatus } from '@/modules/url/url.entity';
import { User, UserRole } from '@/modules/user/user.entity';
import { AbuseStatus } from '@/modules/abuse-report/abuse-report.entity';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  const admin = { id: 'a1', role: UserRole.ADMIN } as User;
  const users = { findOne: jest.fn(), save: jest.fn((x) => x), exists: jest.fn() };
  const reports = { findOne: jest.fn(), save: jest.fn((x) => x) };
  const urlService = { setStatus: jest.fn(), clearResolveCache: jest.fn() };
  const plans = { setPlan: jest.fn() };
  const service = new AdminService(
    {} as any,
    users as any,
    {} as any,
    reports as any,
    urlService as any,
    plans as any,
  );

  beforeEach(() => jest.clearAllMocks());

  it('admin não desativa nem rebaixa a si mesmo', async () => {
    users.findOne.mockResolvedValue({ ...admin });
    await expect(service.updateUser(admin, 'a1', { isActive: false })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.updateUser(admin, 'a1', { role: UserRole.USER })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('desativa outro usuário', async () => {
    users.findOne.mockResolvedValue({ id: 'u2', isActive: true });
    await expect(service.updateUser(admin, 'u2', { isActive: false })).resolves.toMatchObject({
      isActive: false,
    });
    // Os links dele saem do ar na hora.
    expect(urlService.clearResolveCache).toHaveBeenCalledTimes(1);
  });

  it('mudar só o perfil não mexe no cache dos links', async () => {
    users.findOne.mockResolvedValue({ id: 'u2', isActive: true, role: UserRole.USER });
    await service.updateUser(admin, 'u2', { isActive: true, role: UserRole.ADMIN });
    expect(urlService.clearResolveCache).not.toHaveBeenCalled();
  });

  it('trocar plano de usuário inexistente dá 404', async () => {
    users.exists.mockResolvedValue(false);
    await expect(service.setPlan('u9', 'pro')).rejects.toBeInstanceOf(NotFoundException);
    expect(plans.setPlan).not.toHaveBeenCalled();
  });

  it('resolver denúncia com bloqueio bloqueia o link e registra quem resolveu', async () => {
    reports.findOne.mockResolvedValue({ id: 'r1', urlId: 'l1', status: AbuseStatus.OPEN });
    const result = await service.resolveReport(admin, 'r1', {
      status: AbuseStatus.RESOLVED,
      blockLink: true,
      note: 'Phishing',
    });
    expect(urlService.setStatus).toHaveBeenCalledWith('l1', UrlStatus.BLOCKED, 'Phishing');
    expect(result).toMatchObject({
      status: 'resolved',
      resolvedBy: 'a1',
      resolutionNote: 'Phishing',
    });
  });
});
