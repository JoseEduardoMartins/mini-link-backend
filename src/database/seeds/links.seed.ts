import { DataSource } from 'typeorm';
import { Click } from '../../modules/click/click.entity';
import { Url } from '../../modules/url/url.entity';
import { User } from '../../modules/user/user.entity';

const DEMO_LINKS = [
  {
    code: 'blackfriday',
    title: 'Black Friday — loja',
    originalUrl: 'https://example.com/loja/black-friday?utm_source=instagram',
    weight: 9,
  },
  {
    code: 'webinar-dez',
    title: 'Webinar de dezembro',
    originalUrl: 'https://example.com/eventos/webinar-dezembro',
    weight: 5,
  },
  {
    code: 'cardapio',
    title: 'Cardápio digital',
    originalUrl: 'https://example.org/restaurante/cardapio.pdf',
    weight: 7,
  },
  {
    code: 'portfolio',
    title: 'Portfólio',
    originalUrl: 'https://example.net/portfolio',
    weight: 2,
  },
  {
    code: 'vagas2026',
    title: 'Vagas abertas',
    originalUrl: 'https://example.com/carreiras/vagas',
    weight: 3,
  },
];
const COUNTRIES = ['BR', 'BR', 'BR', 'BR', 'BR', 'PT', 'US', 'AR', 'ES', 'DE'];
const REGIONS: Record<string, string[]> = {
  BR: ['SP', 'RJ', 'MG', 'PR', 'SC', 'RS', 'BA'],
  PT: ['11'],
  US: ['CA', 'NY'],
  AR: ['C'],
  ES: ['MD'],
  DE: ['BE'],
};
const DEVICES = ['mobile', 'mobile', 'mobile', 'desktop', 'desktop', 'tablet'];
const BROWSERS = [
  'Chrome',
  'Chrome',
  'Mobile Safari',
  'Safari',
  'Firefox',
  'Edge',
  'Samsung Browser',
];
const OS = ['Android', 'iOS', 'Windows', 'Mac OS', 'Linux'];
const REFERRERS = [
  'instagram.com',
  'instagram.com',
  'l.facebook.com',
  'whatsapp.com',
  't.co',
  'linkedin.com',
  'google.com',
  null,
  null,
];
const VISITORS = Array.from({ length: 400 }, (_, i) => i.toString(16).padStart(64, '0'));
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Links do usuário demo com ~30 dias de cliques falsos (para os gráficos). Idempotente. */
export async function seedLinks(ds: DataSource, owner: User): Promise<number> {
  const urls = ds.getRepository(Url);
  const clicks = ds.getRepository(Click);
  let created = 0;
  for (const link of DEMO_LINKS) {
    if (await urls.exists({ where: { code: link.code }, withDeleted: true })) continue;
    const url = await urls.save(
      urls.create({
        userId: owner.id,
        code: link.code,
        title: link.title,
        originalUrl: link.originalUrl,
        isCustom: true,
        createdAt: new Date(Date.now() - 35 * 86_400_000),
      }),
    );
    const rows: Partial<Click>[] = [];
    for (let day = 30; day >= 0; day--) {
      const perDay = Math.round(link.weight * (0.4 + Math.random()) * (day < 7 ? 1.6 : 1));
      for (let i = 0; i < perDay; i++) {
        const country = pick(COUNTRIES);
        rows.push({
          urlId: url.id,
          clickedAt: new Date(Date.now() - day * 86_400_000 - Math.random() * 86_400_000),
          ipHash: pick(VISITORS),
          country,
          region: pick(REGIONS[country]),
          device: pick(DEVICES),
          browser: pick(BROWSERS),
          os: pick(OS),
          referrerHost: pick(REFERRERS),
          isBot: Math.random() < 0.05,
        });
      }
    }
    await clicks.insert(rows);
    const human = rows.filter((r) => !r.isBot);
    const last = human.reduce((max, r) => (r.clickedAt > max ? r.clickedAt : max), new Date(0));
    await urls.update(url.id, { clickCount: human.length, lastClickedAt: last });
    created++;
  }
  return created;
}
