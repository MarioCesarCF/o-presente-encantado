import { describe, expect, it } from 'vitest';
import dados from '../src/data/busca.json';
import falas from '../src/data/falas-busca.json';
import metricas from '../src/data/metricas-fonte.json';
import {
  CHARADAS,
  EstadoCharada,
  LUGARES,
  linhasDaCharada,
  lugarDe,
  lugarDeSaida,
  MEDIDAS_CHARADA,
  momentoDe,
  PARTES_BUSCA,
  parteDaVisita,
  parteDoMapa,
} from '../src/systems/busca';
import { buscarFalas } from '../src/systems/falas';

const falaDe = buscarFalas(falas);
const imagens = Object.keys(import.meta.glob('../public/assets/imagens/*.svg'));
const temDesenho = (nome: string) => imagens.includes(`../public/assets/imagens/${nome}.svg`);

describe('charadas', () => {
  it.each(CHARADAS)('$texto leva a um lugar do mapa, tem desenho e cabe no cartão', (charada) => {
    expect(() => lugarDe(charada.lugar)).not.toThrow();
    expect(temDesenho(charada.desenho)).toBe(true);
    expect(linhasDaCharada(charada).length).toBeLessThanOrEqual(MEDIDAS_CHARADA.maximoLinhas);
    expect([...charada.texto].filter((letra) => !(letra in metricas.normal))).toEqual([]);
  });

  it('nenhum lugar se repete, e a última é a biblioteca, onde está o fantasma', () => {
    const lugares = CHARADAS.map((c) => c.lugar);
    expect(new Set(lugares).size).toBe(lugares.length);
    expect(lugares.at(-1)).toBe('biblioteca');
    expect(CHARADAS.map((c) => c.visita === null)).toEqual([false, false, false, true]);
  });

  it('cada visita tem os desenhos e a fala do rastro', () => {
    for (const { lugar, visita } of CHARADAS) {
      if (!visita) continue;
      expect([...visita.fundo, ...visita.enfeites.map((e) => e.imagem)].filter((i) => !temDesenho(i))).toEqual([]);
      expect(() => falaDe(`rastro-${lugar}`)).not.toThrow();
    }
  });
});

describe('mapa', () => {
  it.each(LUGARES)('$nome tem desenho e uma fala para quando não é ali', ({ id, imagem }) => {
    expect(temDesenho(imagem)).toBe(true);
    expect(() => falaDe(`busca-errou-${id}`)).not.toThrow();
  });

  it('as duas saem de onde acharam o último rastro', () => {
    expect(lugarDeSaida(0).id).toBe(dados.partida);
    expect(lugarDeSaida(2).id).toBe(CHARADAS[1]!.lugar);
  });
});

describe('busca', () => {
  it('a ajuda vem no segundo erro, e o lugar certo continua valendo', () => {
    const estado = new EstadoCharada(CHARADAS[0]!);
    expect([estado.tentar('torre'), estado.comAjuda]).toEqual([false, false]);
    expect([estado.tentar('torre'), estado.comAjuda]).toEqual([false, true]);
    for (let i = 0; i < 50; i++) estado.tentar('diretoria');
    expect(estado.tentar('salao')).toBe(true);
  });

  it('o número guardado volta ao mesmo mapa ou à mesma visita', () => {
    CHARADAS.forEach((_charada, numero) => {
      expect(momentoDe(parteDoMapa(numero))).toEqual({ numero, visitando: false });
      if (CHARADAS[numero]!.visita) expect(momentoDe(parteDaVisita(numero))).toEqual({ numero, visitando: true });
    });
  });

  it('um número que não existe volta ao começo', () => {
    expect(momentoDe(PARTES_BUSCA)).toEqual({ numero: 0, visitando: false });
  });
});
