import { describe, expect, it } from 'vitest';
import dadosFalas from '../src/data/falas-salao.json';
import falasParede from '../src/data/falas-parede.json';
import textos from '../src/data/textos.json';
import { ANIMAIS } from '../src/systems/animais';
import { buscarFalas, retratoDe } from '../src/systems/falas';
import { combina, FANTASMAS, MARCAS, PISTAS_SALAO, quemFica } from '../src/systems/fantasmas';

const ids = (pistas = PISTAS_SALAO) => quemFica(pistas).map((f) => f.id);

describe('pistas do salão', () => {
  it('são três, uma para cada marca', () => {
    expect(PISTAS_SALAO.map((p) => p.marca).sort()).toEqual([...MARCAS].sort());
  });

  it('juntas deixam só a Dona Filó', () => {
    expect(ids()).toEqual(['filo']);
  });

  it('são todas necessárias: sem uma delas sobra mais alguém', () => {
    for (const fora of PISTAS_SALAO) expect(ids(PISTAS_SALAO.filter((p) => p !== fora))).toHaveLength(2);
  });

  it.each(PISTAS_SALAO.map((pista, i) => ({ ...pista, i })))('$marca elimina alguém, e quem conta ainda está em jogo', ({ quemConta, i }) => {
    const antes = ids(PISTAS_SALAO.slice(0, i));
    expect(antes).toContain(quemConta);
    expect(ids(PISTAS_SALAO.slice(0, i + 1)).length).toBeLessThan(antes.length);
  });
});

describe('falas e desenhos do salão', () => {
  const falaDe = buscarFalas(dadosFalas);
  const imagens = Object.keys(import.meta.glob('../public/assets/imagens/*.svg'));
  const existe = (imagem: string) => expect(imagens).toContain(`../public/assets/imagens/${imagem}.svg`);

  it.each(FANTASMAS)('$id tem desenho, retrato e resposta para cada toque possível', (fantasma) => {
    existe(fantasma.id);
    existe(retratoDe({ id: 'x', quem: fantasma.id, texto: '' }));
    expect(falaDe(`${fantasma.id}-conversa`).quem).toBe(fantasma.id);
    for (const [i, pista] of PISTAS_SALAO.entries()) {
      if (!quemFica(PISTAS_SALAO.slice(0, i)).includes(fantasma)) break;
      const resposta = combina(fantasma, pista) ? `${fantasma.id}-fica-${pista.marca}` : `${fantasma.id}-sai`;
      expect(falaDe(resposta).quem).toBe(fantasma.id);
    }
  });

  it.each(ANIMAIS)('na parede, %s tem o seu caminho', (animal) => {
    expect(buscarFalas(falasParede)(`parede-${animal}`).quem).toBe('heroina');
  });

  it.each(PISTAS_SALAO)('a pista $marca tem fala, cartão e pergunta', ({ marca, quemConta }) => {
    expect(falaDe(`pista-${marca}`).quem).toBe(quemConta);
    existe(`pista-${marca}`);
    expect(textos.quemNao[marca]).toBeTruthy();
  });
});
