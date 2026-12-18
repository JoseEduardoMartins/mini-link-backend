import { normalizeCountry, parseUserAgent, referrerHost } from './click-parser.helper';

describe('click-parser', () => {
  it('desktop, mobile e robô', () => {
    const desktop = parseUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    );
    expect(desktop).toMatchObject({
      device: 'desktop',
      browser: 'Chrome',
      os: 'Windows',
      isBot: false,
    });
    const mobile = parseUserAgent(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    );
    expect(mobile).toMatchObject({ device: 'mobile', os: 'iOS', isBot: false });
    expect(parseUserAgent('Googlebot/2.1 (+http://www.google.com/bot.html)').isBot).toBe(true);
    expect(parseUserAgent('curl/8.5.0').isBot).toBe(true);
    expect(parseUserAgent(undefined).isBot).toBe(true);
  });

  it('referrer só com o host', () => {
    expect(referrerHost('https://www.instagram.com/p/abc?x=1')).toBe('instagram.com');
    expect(referrerHost('lixo')).toBeNull();
    expect(referrerHost(undefined)).toBeNull();
  });

  it('país', () => {
    expect(normalizeCountry('br')).toBe('BR');
    expect(normalizeCountry('XX')).toBeNull();
    expect(normalizeCountry('BRA')).toBeNull();
  });
});
