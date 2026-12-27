import { describe, expect, it } from 'vitest';
import falas from '../src/data/falas-duelo.json';
import { EstadoDuelo, lerRodadas, RODADAS } from '../src/systems/duelo';
import { buscarFalas } from '../src/systems/falas';

const falaDe = buscarFalas(falas);

describe('rodadas do duelo', () => {
  it('são Escudo, Luz e, por último, Vento', () => {
    expect(RODADAS.map((r) => [r.ataque, r.feitico])).toEqual([
      ['tinta', 'escudo'],
      ['sombra', 'luz'],
      ['fumaca', 'vento'],
    ]);
  });

  it.each(RODADAS)('$ataque: as falas existem e a última é da heroína', ({ falas: ids }) => {
    expect(ids.map(falaDe).at(-1)?.quem).toBe('heroina');
  });

  it.each([
    ['ataque desconhecido', { ataque: 'raio', feitico: 'luz', acertos: 1, falas: [] }],
    ['feitiço trocado', { ataque: 'tinta', feitico: 'luz', acertos: 1, falas: [] }],
    ['sem acertos', { ataque: 'tinta', feitico: 'escudo', acertos: 0, falas: [] }],
  ])('recusa rodada errada: %s', (_nome, rodada) => {
    expect(() => lerRodadas([rodada])).toThrow();
  });
});

describe('duelo', () => {
  it('errar não tira acerto nem volta rodada, e a ajuda aparece', () => {
    const duelo = new EstadoDuelo(1);
    duelo.acertar();
    for (let i = 0; i < 50; i++) duelo.errar();
    expect([duelo.numero, duelo.feitos]).toEqual([1, 1]);
    expect(duelo.dificuldade.tempoMs).toBeNull();
    expect(duelo.dificuldade.comGuia).toBe(true);
  });

  it('com quantos erros for, a mesma quantidade de acertos termina o duelo', () => {
    const acertosAteOFim = (errosAntes: number) => {
      const duelo = new EstadoDuelo();
      let acertos = 0;
      do {
        while (!duelo.rodadaCompleta) {
          for (let i = 0; i < errosAntes; i++) duelo.errar();
          duelo.acertar();
          acertos++;
        }
      } while (duelo.avancar());
      return acertos;
    };
    const total = RODADAS.reduce((soma, r) => soma + r.acertos, 0);
    expect([0, 1, 7].map(acertosAteOFim)).toEqual([total, total, total]);
  });

  it('continua da rodada guardada, com os acertos dela zerados', () => {
    const duelo = new EstadoDuelo(2);
    expect([duelo.rodada.ataque, duelo.feitos, duelo.rodadaCompleta]).toEqual(['fumaca', 0, false]);
  });
});
