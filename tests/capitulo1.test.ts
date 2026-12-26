import { describe, expect, it } from 'vitest';
import falas from '../src/data/falas-capitulo1.json';
import sala from '../src/data/sala.json';
import { buscarFalas, EXPRESSOES, heroinaDePe, retratoDe } from '../src/systems/falas';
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

describe('expressões da heroína', () => {
  const imagens = Object.keys(import.meta.glob('../public/assets/imagens/*.svg'));
  const falaDe = buscarFalas(falas);

  it.each(EXPRESSOES)('%s tem desenho de pé e retrato', (expressao) => {
    const retrato = retratoDe({ id: 'x', quem: 'heroina', texto: 'Oi', expressao });
    for (const imagem of [heroinaDePe(expressao), retrato]) {
      expect(imagens).toContain(`../public/assets/imagens/${imagem}.svg`);
    }
  });

  it('muda o retrato só quando é a heroína que fala', () => {
    expect(retratoDe(falaDe('diretoria-03'))).toBe('retrato-heroina-triste');
    expect(retratoDe(falaDe('diretoria-02'))).toBe('retrato-diretor');
    expect(retratoDe(falaDe('sala-chegada'))).toBe('retrato-heroina');
  });
});
