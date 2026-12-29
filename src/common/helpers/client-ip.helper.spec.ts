import { clientIpHeader, ipFromHeader } from './client-ip.helper';

describe('clientIpHeader', () => {
  it('produção usa o header da Cloudflare por padrão', () => {
    expect(clientIpHeader({ NODE_ENV: 'production' })).toBe('cf-connecting-ip');
    expect(clientIpHeader({})).toBe('cf-connecting-ip');
    // .env copiado do exemplo: variável vazia vale o padrão.
    expect(clientIpHeader({ NODE_ENV: 'production', CLIENT_IP_HEADER: '' })).toBe(
      'cf-connecting-ip',
    );
  });

  it('desenvolvimento não confia em header nenhum', () => {
    expect(clientIpHeader({ NODE_ENV: 'development' })).toBeNull();
  });

  it('CLIENT_IP_HEADER escolhe outro header ou desliga', () => {
    expect(clientIpHeader({ NODE_ENV: 'production', CLIENT_IP_HEADER: 'True-Client-IP' })).toBe(
      'true-client-ip',
    );
    expect(clientIpHeader({ NODE_ENV: 'production', CLIENT_IP_HEADER: 'none' })).toBeNull();
    expect(clientIpHeader({ NODE_ENV: 'development', CLIENT_IP_HEADER: 'x-real-ip' })).toBe(
      'x-real-ip',
    );
  });
});

describe('ipFromHeader', () => {
  const h = 'cf-connecting-ip';

  it('IPv4 e IPv6 válidos', () => {
    expect(ipFromHeader({ [h]: '200.1.2.3' }, h)).toBe('200.1.2.3');
    expect(ipFromHeader({ [h]: ' 2804:14c::1 ' }, h)).toBe('2804:14c::1');
  });

  it('lista ou repetição: fica com o primeiro', () => {
    expect(ipFromHeader({ [h]: '200.1.2.3, 10.0.0.1' }, h)).toBe('200.1.2.3');
    expect(ipFromHeader({ [h]: ['200.1.2.3', '10.0.0.1'] }, h)).toBe('200.1.2.3');
  });

  it('ausente ou lixo: null (cai no req.ip)', () => {
    expect(ipFromHeader({}, h)).toBeNull();
    expect(ipFromHeader({ [h]: 'unknown' }, h)).toBeNull();
    expect(ipFromHeader({ [h]: '' }, h)).toBeNull();
  });
});
