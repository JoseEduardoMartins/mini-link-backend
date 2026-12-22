/** Tamanho máximo da campanha guardada para o filtro (o destino em si não é cortado). */
export const UTM_CAMPAIGN_MAX = 200;

/**
 * `utm_campaign` do destino, para filtrar a lista por campanha. O destino é a
 * fonte da verdade: a coluna só espelha o que está na URL.
 */
export function utmCampaignOf(url: string): string | null {
  let value: string | null;
  try {
    value = new URL(url).searchParams.get('utm_campaign');
  } catch {
    return null;
  }
  const campaign = value?.trim().slice(0, UTM_CAMPAIGN_MAX);
  return campaign || null;
}
