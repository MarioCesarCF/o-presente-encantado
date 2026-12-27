import { describe, expect, it } from 'vitest';
import falas from '../src/data/falas-quarto.json';
import dados from '../src/data/quarto.json';
import { buscarFalas } from '../src/systems/falas';
import { BOTAO_MINIMO } from '../src/ui/tema';

const falaDe = buscarFalas(falas);
const imagens = Object.keys(import.meta.glob('../public/assets/imagens/*.svg'));
const todos = [...dados.objetos, dados.diario];

describe('quarto secreto', () => {
  it.each(dados.objetos)('$imagem tem fala e reação', ({ fala, reacao }) => {
    expect(falaDe(fala).quem).toBe('heroina');
    expect(['balanca', 'gira', 'pula']).toContain(reacao);
  });

  it.each(todos)('$imagem tem desenho e tamanho para o dedo', ({ imagem, largura, altura }) => {
    expect(imagens).toContain(`../public/assets/imagens/${imagem}.svg`);
    expect(Math.min(largura, altura)).toBeGreaterThanOrEqual(BOTAO_MINIMO);
  });

  it('nenhum objeto fica em cima do outro', () => {
    todos.forEach((a, i) => {
      for (const b of todos.slice(i + 1)) {
        const longe = Math.abs(a.x - b.x) >= (a.largura + b.largura) / 2 || Math.abs(a.y - b.y) >= (a.altura + b.altura) / 2;
        expect(longe, `${a.imagem} e ${b.imagem}`).toBe(true);
      }
    });
  });

  it('o diário espera pela tinta e pelas xícaras', () => {
    expect(dados.objetos.filter((o) => o.necessario).map((o) => o.imagem).sort()).toEqual(['tinta', 'xicaras']);
  });
});
