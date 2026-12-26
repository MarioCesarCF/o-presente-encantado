import { describe, expect, it } from 'vitest';
import { Dificuldade } from '../src/systems/spells/dificuldade';
import { modeloDe } from '../src/systems/spells/modelos';
import { GESTOS, reconhecer } from '../src/systems/spells/reconhecedor';

/** Lê "e" como erro e "a" como acerto. */
function jogar(tentativas: string): Dificuldade {
  const d = new Dificuldade();
  for (const t of tentativas) t === 'a' ? d.acertar() : d.errar();
  return d;
}

describe('dificuldade que se ajusta', () => {
  it.each<[string, number | null]>([
    ['', 8000],
    ['e', 8000],
    ['ee', 12000],
    ['eee', 12000],
    ['eeee', null],
    ['eeeeeeee', null],
    ['eae', 8000],
    ['eea', 12000],
    ['eeaee', 12000],
    ['eeaaa', 8000],
    ['eeeeaaa', 12000],
    ['eeeeaaaaaa', 8000],
    ['eeeeaaea', null],
    ['aaaaaa', 8000],
  ])('depois de "%s", o tempo é %s', (tentativas, tempo) => {
    const d = jogar(tentativas);
    expect(d.tempoMs).toBe(tempo);
    expect(d.comGuia).toBe(tempo === null);
  });
});

it.each(GESTOS)('a demonstração de %s é um desenho que o jogo aceita', (gesto) => {
  const pontos = modeloDe(gesto).map(({ x, y }) => ({ x: 640 + 140 * x, y: 330 + 140 * y }));
  expect(reconhecer([pontos]).gesto).toBe(gesto);
});
