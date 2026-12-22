import { UTM_CAMPAIGN_MAX, utmCampaignOf } from './utm.helper';

describe('utmCampaignOf', () => {
  it('lê a campanha do destino', () => {
    expect(utmCampaignOf('https://loja.com/p?utm_source=ig&utm_campaign=natal-2026')).toBe(
      'natal-2026',
    );
  });

  it('decodifica espaços e acentos', () => {
    expect(utmCampaignOf('https://loja.com/?utm_campaign=Promo%C3%A7%C3%A3o+de+Natal')).toBe(
      'Promoção de Natal',
    );
  });

  it('sem campanha, vazia ou URL inválida dá null', () => {
    expect(utmCampaignOf('https://loja.com/?utm_source=ig')).toBeNull();
    expect(utmCampaignOf('https://loja.com/?utm_campaign=%20')).toBeNull();
    expect(utmCampaignOf('não é url')).toBeNull();
  });

  it('não confunde com parâmetro parecido nem com o fragmento', () => {
    expect(utmCampaignOf('https://loja.com/?x_utm_campaign=a')).toBeNull();
    expect(utmCampaignOf('https://loja.com/#utm_campaign=a')).toBeNull();
  });

  it('corta campanhas longas demais', () => {
    const long = 'a'.repeat(UTM_CAMPAIGN_MAX + 50);
    expect(utmCampaignOf(`https://loja.com/?utm_campaign=${long}`)).toHaveLength(UTM_CAMPAIGN_MAX);
  });
});
