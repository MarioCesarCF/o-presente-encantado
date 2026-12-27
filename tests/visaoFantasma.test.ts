import { describe, expect, it } from 'vitest';
import falas from '../src/data/falas-encontro.json';
import visoes from '../src/data/visoes-fantasma.json';
import { CORREDOR } from '../src/scenes/corredor';
import { CENAS_SALVAS } from '../src/systems/salvamento';
import { lerVisao, MOMENTOS } from '../src/systems/visaoFantasma';
import { TELA } from '../src/ui/tema';

const ids = new Set(falas.map((f) => f.id));

describe('cena do fantasma', () => {
  it.each(Object.entries(visoes))('a visão "%s" conta todos os momentos, na ordem', (_nome, dados) => {
    const visao = lerVisao(dados, ids, CENAS_SALVAS);
    expect(visao.passos.flatMap((p) => p.momento ?? [])).toEqual([...MOMENTOS]);
  });

  it('a Violeta aparece inteira em todos os enquadramentos do diário, acima da caixa de fala', () => {
    const { enquadramento, passos } = lerVisao(visoes.violeta, ids, CENAS_SALVAS);
    const [largura, altura] = CORREDOR.tamanhoFundo;
    let camera = enquadramento;
    for (const passo of passos) {
      camera = passo.enquadramento ?? camera;
      const { x, y, zoom } = camera;
      const naTela = (px: number, py: number) => ({ x: (px - x) * zoom + TELA.largura / 2, y: (py - y) * zoom + TELA.altura / 2 });
      for (const lugar of Object.values(CORREDOR.violeta)) {
        const topo = naTela(lugar - largura / 2, CORREDOR.chaoFundo - altura);
        const pe = naTela(lugar + largura / 2, CORREDOR.chaoFundo);
        expect(topo.x).toBeGreaterThanOrEqual(0);
        expect(topo.y).toBeGreaterThanOrEqual(0);
        expect(pe.x).toBeLessThanOrEqual(TELA.largura);
        expect(pe.y).toBeLessThanOrEqual(passo.fala ? 494 : TELA.altura);
      }
    }
  });

  it('quando a heroína atravessa o fantasma, o diário mostra o mesmo quadro do prólogo', () => {
    const atravessa = visoes.violeta.passos.find((p) => p.momento === 'atravessa');
    expect(atravessa?.enquadramento).toEqual(visoes.heroina.enquadramento);
  });

  it('toda fala é usada por alguma visão', () => {
    const usadas = Object.values(visoes).flatMap((v) => v.passos.flatMap((p) => ('fala' in p ? [p.fala] : [])));
    expect(new Set(usadas)).toEqual(ids);
  });

  it('recusa dados errados', () => {
    const { heroina } = visoes;
    const ler = (mudanca: object) => () => lerVisao({ ...heroina, ...mudanca }, ids, CENAS_SALVAS);
    expect(ler({ passos: [{ momento: 'voa' }] })).toThrow(/voa/);
    expect(ler({ passos: [{ fala: 'x-1' }] })).toThrow(/x-1/);
    expect(ler({ passos: [{}] })).toThrow();
    expect(ler({ passos: [{ fala: 'encontro-01', violeta: 'brava' }] })).toThrow(/brava/);
    expect(ler({ proxima: 'lua' })).toThrow(/lua/);
  });
});
