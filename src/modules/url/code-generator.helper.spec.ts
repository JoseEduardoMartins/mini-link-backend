import {
  CODE_ALPHABET,
  CUSTOM_CODE_PATTERN,
  generateCode,
  GENERATED_CODE_LENGTH,
  isReservedCode,
} from './code-generator.helper';

describe('code-generator', () => {
  it('gera códigos base62 do tamanho padrão', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateCode();
      expect(code).toHaveLength(GENERATED_CODE_LENGTH);
      for (const ch of code) expect(CODE_ALPHABET).toContain(ch);
    }
  });

  it('praticamente não repete', () => {
    const codes = new Set(Array.from({ length: 5000 }, () => generateCode()));
    expect(codes.size).toBe(5000);
  });

  it('padrão de código personalizado', () => {
    expect(CUSTOM_CODE_PATTERN.test('promo-natal_2026')).toBe(true);
    expect(CUSTOM_CODE_PATTERN.test('ab')).toBe(false);
    expect(CUSTOM_CODE_PATTERN.test('com espaço')).toBe(false);
    expect(CUSTOM_CODE_PATTERN.test('ação')).toBe(false);
    expect(CUSTOM_CODE_PATTERN.test('x'.repeat(33))).toBe(false);
  });

  it('reservados ignoram maiúsculas', () => {
    expect(isReservedCode('API')).toBe(true);
    expect(isReservedCode('Dashboard')).toBe(true);
    expect(isReservedCode('minhapromo')).toBe(false);
  });
});
