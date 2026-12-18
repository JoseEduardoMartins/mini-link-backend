import { BadRequestException, ValidationError } from '@nestjs/common';

/**
 * Nome de cada campo dos DTOs como o usuário o vê na tela. Campo ausente aqui
 * aparece com o nome técnico — acrescente ao criar um DTO novo.
 */
const FIELD_LABELS: Record<string, string> = {
  apiAccess: 'Acesso à API',
  bgColor: 'Cor de fundo',
  blockLink: 'Bloquear link',
  code: 'Código',
  currentPassword: 'Senha atual',
  details: 'Detalhes',
  email: 'E-mail',
  expiresAt: 'Expiração',
  fgColor: 'Cor do QR Code',
  format: 'Formato',
  from: 'Data inicial',
  isActive: 'Ativo',
  limit: 'Itens por página',
  margin: 'Margem',
  name: 'Nome',
  newPassword: 'Nova senha',
  note: 'Observação',
  order: 'Ordem',
  originalUrl: 'URL original',
  page: 'Página',
  password: 'Senha',
  planCode: 'Plano',
  reason: 'Motivo',
  reporterEmail: 'Seu e-mail',
  role: 'Perfil',
  search: 'Busca',
  size: 'Tamanho',
  sort: 'Ordenação',
  status: 'Status',
  title: 'Título',
  to: 'Data final',
  token: 'Token',
  tz: 'Fuso horário',
  download: 'Download',
};

export function fieldLabel(property: string): string {
  return FIELD_LABELS[property] ?? property;
}

type Translator = (label: string, n?: string) => string;

/**
 * Tradução de cada regra do class-validator. A regex reconhece a mensagem
 * PADRÃO (em inglês) da regra; se a mensagem não casar, é porque o DTO trouxe
 * uma mensagem própria — e ela é mantida como está.
 */
const RULES: Record<string, { en: RegExp; pt: Translator }> = {
  isNotEmpty: { en: /should not be empty$/, pt: (l) => `${l}: campo obrigatório.` },
  isDefined: { en: /should not be null or undefined$/, pt: (l) => `${l}: campo obrigatório.` },
  isString: { en: /must be a string$/, pt: (l) => `${l}: deve ser um texto.` },
  maxLength: {
    en: /must be shorter than or equal to (\d+) characters$/,
    pt: (l, n) => `${l}: no máximo ${n} caracteres.`,
  },
  minLength: {
    en: /must be longer than or equal to (\d+) characters$/,
    pt: (l, n) => `${l}: no mínimo ${n} caracteres.`,
  },
  isEnum: { en: /must be one of the following values/, pt: (l) => `${l}: opção inválida.` },
  isIn: { en: /must be one of the following values/, pt: (l) => `${l}: opção inválida.` },
  isUuid: { en: /must be a UUID$/, pt: (l) => `${l}: identificador inválido.` },
  isEmail: { en: /must be an email$/, pt: (l) => `${l}: e-mail inválido.` },
  isBoolean: { en: /must be a boolean value$/, pt: (l) => `${l}: deve ser sim ou não.` },
  isInt: { en: /must be an integer number$/, pt: (l) => `${l}: deve ser um número inteiro.` },
  isNumber: {
    en: /must be a number conforming to the specified constraints$/,
    pt: (l) => `${l}: deve ser um número.`,
  },
  min: { en: /must not be less than (-?[\d.]+)$/, pt: (l, n) => `${l}: o mínimo é ${n}.` },
  max: { en: /must not be greater than (-?[\d.]+)$/, pt: (l, n) => `${l}: o máximo é ${n}.` },
  isArray: { en: /must be an array$/, pt: (l) => `${l}: deve ser uma lista.` },
  isUrl: { en: /must be a URL address$/, pt: (l) => `${l}: endereço (URL) inválido.` },
  isHexColor: {
    en: /must be a hexadecimal color$/,
    pt: (l) => `${l}: cor inválida (use o formato #RRGGBB).`,
  },
  isDateString: {
    en: /must be a valid ISO 8601 date string$/,
    pt: (l) => `${l}: data inválida.`,
  },
  isIso8601: { en: /must be a valid ISO 8601 date string$/, pt: (l) => `${l}: data inválida.` },
  matches: { en: /must match .+ regular expression$/, pt: (l) => `${l}: formato inválido.` },
  arrayMaxSize: {
    en: /must contain no more than (\d+) elements$/,
    pt: (l, n) => `${l}: no máximo ${n} itens.`,
  },
  nestedValidation: {
    en: /must be either object or array$/,
    pt: (l) => `${l}: formato inválido.`,
  },
  passwordStrength: {
    en: /must contain letters and numbers$/,
    pt: (l) => `${l}: use letras e números.`,
  },
  whitelistValidation: { en: /should not exist$/, pt: (l) => `Campo não permitido: ${l}.` },
};

function translate(key: string, message: string, label: string): string {
  const rule = RULES[key];
  const match = rule?.en.exec(message);
  if (!rule || !match) return message;
  return rule.pt(label, match[1]);
}

/** Mensagens pt-BR de um erro (e dos filhos, em DTOs aninhados). */
export function validationMessages(errors: ValidationError[], parent?: string): string[] {
  return errors.flatMap((error) => {
    // Índices de lista ("0", "1") viram "item 1" e herdam o rótulo do pai.
    const isIndex = /^\d+$/.test(error.property);
    let label: string;
    if (isIndex) label = `${parent ?? 'Lista'}, item ${Number(error.property) + 1}`;
    else label = parent ? `${parent} › ${fieldLabel(error.property)}` : fieldLabel(error.property);
    // Campo ausente falha em várias regras ("deve ser texto", "no máximo…");
    // basta dizer que é obrigatório.
    const all = Object.entries(error.constraints ?? {});
    const required = all.filter(([key]) => key === 'isNotEmpty' || key === 'isDefined');
    const messages = (required.length ? required : all).map(([key, message]) =>
      translate(key, message, label),
    );
    return [...messages, ...validationMessages(error.children ?? [], label)];
  });
}

/** `exceptionFactory` do ValidationPipe global: mesmo formato, em português. */
export function validationExceptionFactory(errors: ValidationError[]): BadRequestException {
  return new BadRequestException(validationMessages(errors));
}
