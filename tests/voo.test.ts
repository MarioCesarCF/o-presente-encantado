import { describe, expect, it } from 'vitest';
import ajustes from '../src/data/ajustes.json';
import { Coruja, type EventoCoruja, type FaseCoruja, lerFaseCoruja } from '../src/systems/voo';

const A = ajustes.coruja;
const QUADRO = 1000 / 60;

/** A primeira parede fecha o caminho de quem não sobe. A segunda fica no outro trecho. */
const fase: FaseCoruja = {
  largura: 4000,
  poleiros: [
    { x: 200, y: 400 },
    { x: 1800, y: 400 },
    { x: 3600, y: 400 },
  ],
  paredes: [
    { x: 900, largura: 200, base: { y: 300, desenho: 'a' } },
    { x: 2600, largura: 200, base: { y: 300, desenho: 'a' } },
  ],
  aneis: [{ x: 320, y: 400 }],
};

function esperar(coruja: Coruja, tipo: EventoCoruja['tipo'], quadro = QUADRO): EventoCoruja[] {
  const vistos: EventoCoruja[] = [];
  for (let i = 0; i < 3000; i++) {
    const eventos = coruja.atualizar(quadro);
    vistos.push(...eventos);
    if (eventos.some((e) => e.tipo === tipo)) return vistos;
  }
  throw new Error(`não aconteceu: ${tipo}`);
}

function decolar(coruja: Coruja, quadro = QUADRO): EventoCoruja[] {
  coruja.segurando = false;
  coruja.atualizar(quadro);
  coruja.segurando = true;
  return esperar(coruja, 'decolou', quadro);
}

/** Decola, solta e bate na primeira parede. */
function bater(coruja: Coruja): EventoCoruja[] {
  const eventos = decolar(coruja);
  coruja.segurando = false;
  return [...eventos, ...esperar(coruja, 'voltou')];
}

/** Segura até o poleiro seguinte: passa por cima da parede, rente ao teto. */
function passar(coruja: Coruja): void {
  decolar(coruja);
  esperar(coruja, 'pousou');
}

const ajudas = (eventos: EventoCoruja[]) => eventos.filter((e) => e.tipo === 'ajudou').length;

describe('coruja', () => {
  it('espera no poleiro até um toque novo', () => {
    const coruja = new Coruja(fase);
    coruja.segurando = true; // o dedo já estava na tela
    for (let i = 0; i < 60; i++) expect(coruja.atualizar(QUADRO)).toEqual([]);
    expect(coruja.x).toBe(200);
    expect(decolar(coruja).map((e) => e.tipo)).toContain('decolou');
  });

  it('sobe segurando e desce ao soltar', () => {
    const coruja = new Coruja(fase);
    decolar(coruja);
    for (let i = 0; i < 30; i++) coruja.atualizar(QUADRO);
    expect(coruja.y).toBeLessThan(330);
    const alto = coruja.y;
    coruja.segurando = false;
    for (let i = 0; i < 60; i++) coruja.atualizar(QUADRO);
    expect(coruja.y).toBeGreaterThan(alto);
  });

  it('encostar no teto não é erro', () => {
    const coruja = new Coruja(fase);
    decolar(coruja);
    const eventos = esperar(coruja, 'pousou');
    expect(eventos.some((e) => e.tipo === 'bateu')).toBe(false);
  });

  it('bater leva de volta ao último poleiro', () => {
    const coruja = new Coruja(fase);
    passar(coruja);
    bater(coruja);
    expect(coruja).toMatchObject({ x: 1800, y: 400, estado: 'poleiro' });
  });

  it('a terceira batida no trecho alarga a passagem, a segunda não', () => {
    const coruja = new Coruja(fase);
    expect(ajudas([...bater(coruja), ...bater(coruja)])).toBe(0);
    expect(coruja.passagem(0).base).toBe(300);
    expect(bater(coruja)).toContainEqual({ tipo: 'ajudou', parede: 0 });
    expect(coruja.passagem(0).base).toBe(300 + A.aberturaExtra);
    expect(ajudas(bater(coruja))).toBe(0);
  });

  it('batidas em trechos diferentes não somam', () => {
    const coruja = new Coruja(fase);
    bater(coruja);
    bater(coruja);
    passar(coruja);
    expect(ajudas(bater(coruja))).toBe(0);
  });

  it('os anéis do trecho voltam depois de uma batida', () => {
    const coruja = new Coruja(fase);
    expect(bater(coruja)).toContainEqual({ tipo: 'anel', indice: 0, seguidos: 1 });
    expect(coruja.pegos.size).toBe(0);
  });

  it('chega uma vez só e não decola mais', () => {
    const coruja = new Coruja(fase, 1);
    decolar(coruja);
    esperar(coruja, 'chegou');
    expect(coruja.chegou).toBe(true);
    expect(() => decolar(coruja)).toThrow();
  });

  it('voa igual em 30, 60 e 120 quadros por segundo', () => {
    const alturas = [30, 60, 120].map((qps) => {
      const coruja = new Coruja(fase);
      coruja.atualizar(1000 / 30);
      coruja.segurando = true;
      for (let i = 0; i < qps / 2; i++) coruja.atualizar(1000 / qps);
      coruja.segurando = false;
      for (let i = 0; i < qps / 2; i++) coruja.atualizar(1000 / qps);
      return [coruja.x, coruja.y];
    });
    for (const [x, y] of alturas) {
      expect(x).toBeCloseTo(alturas[0]![0]!, 5);
      expect(y).toBeCloseTo(alturas[0]![1]!, 5);
    }
  });

  it('recusa dados errados', () => {
    expect(() => lerFaseCoruja({ ...fase, poleiros: [fase.poleiros[0]!] })).toThrow('partida');
    expect(() => lerFaseCoruja({ ...fase, paredes: [{ x: 900, largura: 200 }] })).toThrow('vazia');
    expect(() => lerFaseCoruja({ ...fase, paredes: [{ ...fase.paredes[0]!, x: 1500 }] })).toThrow('pouso');
    expect(() => lerFaseCoruja({ ...fase, aneis: [{ x: 9000, y: 1 }] })).toThrow('fora do mundo');
  });
});
