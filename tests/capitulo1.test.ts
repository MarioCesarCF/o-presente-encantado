import { describe, expect, it } from 'vitest';
import falas from '../src/data/falas-capitulo1.json';
import sala from '../src/data/sala.json';
import { buscarFalas } from '../src/systems/falas';
import { BOTAO_MINIMO } from '../src/ui/tema';

describe('sala de aula', () => {
  const falaDe = buscarFalas(falas);

  it.each(sala.objetos)('$imagem tem fala, reação e tamanho para o dedo', ({ fala, reacao, largura, altura }) => {
    expect(falaDe(fala).quem).toBe('heroina');
    expect(['balanca', 'gira', 'pula']).toContain(reacao);
    expect(Math.min(largura, altura)).toBeGreaterThanOrEqual(BOTAO_MINIMO);
  });

  it('avisa quando a fala não existe', () => {
    expect(() => falaDe('sala-dragao')).toThrow(/dragao/);
  });
});
