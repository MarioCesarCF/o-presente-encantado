import { describe, expect, it } from 'vitest';
import ajustes from '../src/data/ajustes.json';
import { type EventoPeixe, lerFasePeixe, Peixe } from '../src/systems/nado';

const A = ajustes.peixe;
const QUADRO = 1000 / 60;
const mapa = (...linhas: string[]) => ({ celula: 100, mapa: linhas });

/** Corredor reto com um baiacu em cada trecho. */
const fase = lerFasePeixe(
  mapa(
    '####################',
    '#1o....B....2..B..3#',
    '#..................#',
    '####################',
  ),
);
const rio = lerFasePeixe(mapa('#########', '#1.>>..2#', '#########'));

function esperar(peixe: Peixe, tipo: EventoPeixe['tipo']): EventoPeixe[] {
  const vistos: EventoPeixe[] = [];
  for (let i = 0; i < 3000; i++) {
    const eventos = peixe.atualizar(QUADRO);
    vistos.push(...eventos);
    if (eventos.some((e) => e.tipo === tipo)) return vistos;
  }
  throw new Error(`não aconteceu: ${tipo}`);
}

/** Vai até o baiacu e fica parado em cima até ele inchar. */
function tocar(peixe: Peixe, baiacu: number): EventoPeixe[] {
  const { x } = fase.perigos[baiacu]!;
  for (let i = 0; i < 3000; i++) {
    peixe.direcao = { x: Math.max(-1, Math.min(1, (x - peixe.x) / 60)), y: 0 };
    const eventos = peixe.atualizar(QUADRO);
    if (!eventos.some((e) => e.tipo === 'glub')) continue;
    peixe.direcao = { x: 0, y: 0 };
    return [...eventos, ...esperar(peixe, 'voltou')];
  }
  throw new Error('o baiacu não inchou');
}

const ajudas = (eventos: EventoPeixe[]) => eventos.filter((e) => e.tipo === 'ajudou').length;

describe('peixe', () => {
  it('fica parado quando ninguém aponta', () => {
    const peixe = new Peixe(fase);
    for (let i = 0; i < 120; i++) peixe.atualizar(QUADRO);
    expect(peixe).toMatchObject({ x: 150, y: 150 });
  });

  it('nada para onde ela aponta e a pedra só segura', () => {
    const peixe = new Peixe(fase);
    peixe.direcao = { x: 0, y: 1 };
    const eventos = Array.from({ length: 240 }, () => peixe.atualizar(QUADRO)).flat();
    expect(peixe.y).toBeCloseTo(300 - A.raio, 0);
    expect(eventos.some((e) => e.tipo === 'glub')).toBe(false);
  });

  it('desliza pela parede sem enroscar', () => {
    const peixe = new Peixe(fase);
    peixe.direcao = { x: 0.7, y: 0.7 };
    for (let i = 0; i < 90; i++) peixe.atualizar(QUADRO);
    expect(peixe.x).toBeGreaterThan(350);
  });

  it('o baiacu avisa antes de inchar e só faz glub quando está cheio', () => {
    const peixe = new Peixe(fase);
    const vistos: string[] = [];
    for (let ms = 0; ms < 4800; ms += QUADRO) {
      const { estado } = peixe.baiacu(0);
      if (vistos.at(-1) !== estado) vistos.push(estado);
      peixe.atualizar(QUADRO);
    }
    expect(vistos).toEqual(['murcho', 'aviso', 'cheio', 'murcho']);
  });

  it('o glub leva de volta à última anêmona', () => {
    const peixe = new Peixe(fase, 1);
    tocar(peixe, 1);
    expect(peixe).toMatchObject({ x: 1250, y: 150, estado: 'nadando' });
  });

  it('no terceiro glub do trecho o baiacu dorme, no segundo não', () => {
    const peixe = new Peixe(fase);
    expect(ajudas([...tocar(peixe, 0), ...tocar(peixe, 0)])).toBe(0);
    expect(tocar(peixe, 0)).toContainEqual({ tipo: 'ajudou', perigo: 0 });
    expect(peixe.baiacu(0).estado).toBe('dorme');
    peixe.direcao = { x: 1, y: 0 };
    expect(esperar(peixe, 'abrigou').some((e) => e.tipo === 'glub')).toBe(false);
    // O trecho seguinte começa a contar do zero.
    expect(ajudas(tocar(peixe, 1))).toBe(0);
  });

  it('as pérolas continuam pegas depois do glub', () => {
    const peixe = new Peixe(fase);
    expect(tocar(peixe, 0)).not.toContainEqual({ tipo: 'ajudou', perigo: 0 });
    expect(peixe.pegas.size).toBe(1);
  });

  it('a correnteza leva sozinha e não deixa voltar', () => {
    const peixe = new Peixe(rio);
    peixe.direcao = { x: 1, y: 0 };
    while (peixe.x < 320) peixe.atualizar(QUADRO);
    peixe.direcao = { x: 0, y: 0 };
    for (let i = 0; i < 120; i++) peixe.atualizar(QUADRO);
    expect(peixe.x).toBeGreaterThan(500);
    peixe.direcao = { x: -1, y: 0 };
    for (let i = 0; i < 300; i++) peixe.atualizar(QUADRO);
    expect(peixe.x).toBeGreaterThan(400);
  });

  it('passar por cima da anêmona já guarda o ponto, mas não através da pedra', () => {
    const alto = lerFasePeixe(mapa('#######', '#1....#', '#.....#', '#.....#', '#..2.3#', '#######'));
    const peixe = new Peixe(alto);
    peixe.direcao = { x: 1, y: 0 };
    expect(esperar(peixe, 'abrigou')).toContainEqual({ tipo: 'abrigou', indice: 1 });
    expect(peixe.y).toBe(150);

    const fechado = lerFasePeixe(mapa('#######', '#1....#', '#.###.#', '#..2.3#', '#######'));
    const outro = new Peixe(fechado);
    outro.direcao = { x: 1, y: 0 };
    const eventos = Array.from({ length: 300 }, () => outro.atualizar(QUADRO)).flat();
    expect(eventos.filter((e) => e.tipo === 'abrigou')).not.toContainEqual({ tipo: 'abrigou', indice: 1 });
  });

  it('chega uma vez só', () => {
    const peixe = new Peixe(rio);
    peixe.direcao = { x: 1, y: 0 };
    const eventos = Array.from({ length: 600 }, () => peixe.atualizar(QUADRO)).flat();
    expect(eventos.filter((e) => e.tipo === 'chegou')).toHaveLength(1);
  });

  it('nada igual em 30, 60 e 120 quadros por segundo', () => {
    const lugares = [30, 60, 120].map((qps) => {
      const peixe = new Peixe(fase);
      peixe.direcao = { x: 1, y: 0.5 };
      for (let i = 0; i < qps; i++) peixe.atualizar(1000 / qps);
      return peixe;
    });
    for (const { x, y } of lugares) {
      expect(x).toBeCloseTo(lugares[0]!.x, 5);
      expect(y).toBeCloseTo(lugares[0]!.y, 5);
    }
  });

  it('recusa mapas errados', () => {
    expect(() => lerFasePeixe(mapa('####', '#12.', '####'))).toThrow('Borda');
    expect(() => lerFasePeixe(mapa('####', '#12#', '###'))).toThrow('tamanho');
    expect(() => lerFasePeixe(mapa('####', '#1x#', '####'))).toThrow('desconhecida');
    expect(() => lerFasePeixe(mapa('#####', '#1.3#', '#####'))).toThrow('anêmonas');
    expect(() => lerFasePeixe(mapa('#####', '#1J2#', '#####'))).toThrow('sem fim');
  });
});
