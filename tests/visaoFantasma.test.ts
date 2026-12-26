import { describe, expect, it } from 'vitest';
import falas from '../src/data/falas-encontro.json';
import visoes from '../src/data/visoes-fantasma.json';
import { CENAS_SALVAS } from '../src/systems/salvamento';
import { lerVisao, MOMENTOS } from '../src/systems/visaoFantasma';

const ids = new Set(falas.map((f) => f.id));

describe('cena do fantasma', () => {
  it.each(Object.entries(visoes))('a visão "%s" conta todos os momentos, na ordem', (_nome, dados) => {
    const visao = lerVisao(dados, ids, CENAS_SALVAS);
    expect(visao.passos.flatMap((p) => p.momento ?? [])).toEqual([...MOMENTOS]);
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
    expect(ler({ proxima: 'lua' })).toThrow(/lua/);
  });
});
