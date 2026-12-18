import { MAX_URL_LENGTH, validateDestinationUrl } from './url-validation.helper';

const opts = { ownHosts: ['mini-link.app'], blockedDomains: ['malware.test', 'bad.example'] };
const ok = (url: string) => validateDestinationUrl(url, opts).ok;

describe('validateDestinationUrl', () => {
  it('aceita http e https públicos e normaliza', () => {
    expect(validateDestinationUrl('  https://Exemplo.com/a?b=1  ', opts)).toEqual({
      ok: true,
      url: 'https://exemplo.com/a?b=1',
    });
    expect(ok('http://sub.exemplo.com.br/x')).toBe(true);
    expect(ok('https://8.8.8.8/')).toBe(true);
  });

  it('recusa outros protocolos', () => {
    for (const u of [
      'javascript:alert(1)',
      'ftp://x.com/a',
      'data:text/html,hi',
      'file:///etc/passwd',
    ]) {
      expect(ok(u)).toBe(false);
    }
  });

  it('recusa lixo, vazio e URL longa demais', () => {
    expect(ok('')).toBe(false);
    expect(ok('exemplo.com')).toBe(false);
    expect(ok('https://intranet/')).toBe(false);
    expect(ok(`https://x.com/${'a'.repeat(MAX_URL_LENGTH)}`)).toBe(false);
  });

  it('recusa hosts internos e IPs privados', () => {
    for (const u of [
      'http://localhost:3000',
      'http://app.localhost',
      'http://127.0.0.1',
      'http://10.0.0.5',
      'http://192.168.0.1',
      'http://172.16.3.4',
      'http://169.254.169.254/latest/meta-data',
      'http://[::1]/',
      'http://[::ffff:127.0.0.1]/',
      'http://[fd00::1]/',
      'http://0.0.0.0/',
    ]) {
      expect({ u, ok: ok(u) }).toEqual({ u, ok: false });
    }
  });

  it('recusa credenciais embutidas', () => {
    expect(ok('https://user:pass@exemplo.com')).toBe(false);
  });

  it('recusa loop para a própria plataforma e domínios bloqueados', () => {
    expect(ok('https://mini-link.app/abc')).toBe(false);
    expect(ok('https://www.mini-link.app/abc')).toBe(false);
    expect(ok('https://malware.test/x')).toBe(false);
    expect(ok('https://cdn.bad.example/x')).toBe(false);
    expect(ok('https://notbad.example.com/x')).toBe(true);
  });
});
