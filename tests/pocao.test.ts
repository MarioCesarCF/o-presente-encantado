import { describe, expect, it } from 'vitest';
import { EstadoPocao, imagemDe, INGREDIENTES, RECEITA } from '../src/systems/pocao';

const imagens = Object.keys(import.meta.glob('../public/assets/imagens/*.svg'));
const total = RECEITA.reduce((soma, p) => soma + p.quantidade, 0);

describe('receita', () => {
  it('usa cada ingrediente da mesa uma vez, em outra ordem', () => {
    const naReceita = RECEITA.map((p) => p.ingrediente);
    const naMesa = INGREDIENTES.map((i) => i.id);
    expect([...naReceita].sort()).toEqual([...naMesa].sort());
    expect(naReceita).not.toEqual(naMesa);
  });

  it.each(INGREDIENTES)('$nome tem desenho', ({ id }) => {
    expect(imagens).toContain(`../public/assets/imagens/${imagemDe(id)}.svg`);
  });

  it.each(RECEITA)('$ingrediente tem quantidade inteira', ({ quantidade }) => {
    expect(Number.isInteger(quantidade) && quantidade > 0).toBe(true);
  });
});

describe('poção', () => {
  it('errar não tira o que já entrou, e a ajuda vem no segundo erro', () => {
    const pocao = new EstadoPocao();
    expect(pocao.colocar('petala')).toBe(true);
    expect([pocao.colocar('risada'), pocao.comAjuda]).toEqual([false, false]);
    expect([pocao.colocar('risada'), pocao.comAjuda]).toEqual([false, true]);
    expect([pocao.passo, pocao.postos]).toEqual([0, 1]);
    pocao.colocar('petala');
    expect([pocao.postos, pocao.comAjuda]).toEqual([2, false]);
  });

  it('com quantos erros for, a mesma quantidade de ingredientes certos termina a poção', () => {
    for (const errosAntes of [0, 1, 7]) {
      const pocao = new EstadoPocao();
      let certos = 0;
      while (!pocao.pronta) {
        for (let i = 0; i < errosAntes; i++) pocao.colocar('pedra');
        expect(pocao.colocar(pocao.esperado!)).toBe(true);
        certos++;
      }
      expect(certos).toBe(total);
    }
  });

  it('continua do passo guardado, e pronta não aceita mais nada', () => {
    expect(new EstadoPocao(3).esperado).toBe(RECEITA[3]!.ingrediente);
    const pronta = new EstadoPocao(RECEITA.length);
    expect([pronta.pronta, pronta.esperado, pronta.colocar('petala'), pronta.comAjuda]).toEqual([true, null, false, false]);
  });
});
