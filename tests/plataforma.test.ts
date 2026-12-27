import { describe, expect, it } from 'vitest';
import ajustes from '../src/data/ajustes.json';
import { type EventoGata, type FaseGata, Gata, lerFaseGata } from '../src/systems/plataforma';

const A = ajustes.gata;
const QUADRO = 1000 / 60;

/** Dois trechos com vãos largos demais para o pulo, menos o que leva ao segundo ponto seguro. */
const fase: FaseGata = {
  mundo: { largura: 3000, altura: 720 },
  espuma: 610,
  plataformas: [
    { desenho: 'a', x: 0, y: 500, largura: 400, seguro: true },
    { desenho: 'b', x: 500, y: 500, largura: 300, seguro: true },
    { desenho: 'c', x: 1400, y: 500, largura: 300 },
    { desenho: 'd', x: 2400, y: 500, largura: 300, chegada: true },
  ],
};

function esperar(gata: Gata, tipo: EventoGata['tipo'], quadro = QUADRO): EventoGata[] {
  const vistos: EventoGata[] = [];
  for (let i = 0; i < 2000; i++) {
    const eventos = gata.atualizar(quadro);
    vistos.push(...eventos);
    if (eventos.some((e) => e.tipo === tipo)) return vistos;
  }
  throw new Error(`não aconteceu: ${tipo}`);
}

/** Anda para a direita até cair na espuma e espera a bolha trazer de volta. */
function cair(gata: Gata): EventoGata[] {
  gata.direcao = 1;
  const eventos = esperar(gata, 'caiu');
  gata.direcao = 0;
  return [...eventos, ...esperar(gata, 'voltou')];
}

const ajudas = (eventos: EventoGata[]) => eventos.filter((e) => e.tipo === 'ajudou').length;

describe('gata', () => {
  it('pula sempre na mesma altura e pousa no mesmo lugar', () => {
    const gata = new Gata(fase);
    gata.pular();
    let topo = gata.y;
    for (let ms = 0; ms < A.duracaoPuloMs + 50; ms += QUADRO) {
      gata.atualizar(QUADRO);
      topo = Math.min(topo, gata.y);
    }
    expect(500 - topo).toBeCloseTo(A.alturaPulo, 0);
    expect(gata.y).toBe(500);
    expect(gata.noAr).toBe(false);
  });

  it('aceita o pulo pedido um pouco antes de pousar', () => {
    const gata = new Gata(fase);
    gata.pular();
    for (let ms = 0; ms < A.duracaoPuloMs - 120; ms += QUADRO) gata.atualizar(QUADRO);
    expect(gata.noAr).toBe(true);
    gata.pular();
    expect(esperar(gata, 'pulou').map((e) => e.tipo)).toEqual(['pousou', 'pulou']);
  });

  it('aceita o pulo um pouco depois da borda, mas não muito depois', () => {
    for (const [atraso, pula] of [[A.foraDaBordaMs - 40, true], [A.foraDaBordaMs + 60, false]] as const) {
      const gata = new Gata(fase);
      gata.direcao = 1;
      while (!gata.noAr) gata.atualizar(QUADRO);
      for (let ms = 0; ms < atraso; ms += QUADRO) gata.atualizar(QUADRO);
      gata.pular();
      expect(gata.atualizar(QUADRO).some((e) => e.tipo === 'pulou')).toBe(pula);
    }
  });

  it('sobe em um móvel por baixo, sem bater a cabeça', () => {
    const gata = new Gata({
      ...fase,
      plataformas: [fase.plataformas[0]!, { desenho: 'alto', x: 0, y: 380, largura: 400 }, fase.plataformas[3]!],
    });
    gata.pular();
    esperar(gata, 'pousou');
    expect(gata.y).toBe(380);
  });

  it('volta ao último ponto seguro depois de cair', () => {
    const gata = new Gata(fase, 1);
    cair(gata);
    expect(gata).toMatchObject({ x: 650, y: 500, noAr: false, estado: 'solta' });
  });

  it('a terceira queda no trecho cria a bolha no vão, a segunda não', () => {
    const gata = new Gata(fase, 1);
    expect([cair(gata), cair(gata), cair(gata)].map(ajudas)).toEqual([0, 0, 1]);
    expect(gata.bolhas).toMatchObject([{ x: 800, largura: 600, y: 500 }]);
    // Com a bolha ela atravessa, e o vão seguinte do mesmo trecho ganha a dele.
    expect(ajudas(cair(gata))).toBe(1);
    expect(gata.bolhas[1]).toMatchObject({ x: 1700, largura: 700 });
    expect(ajudas(cair(gata))).toBe(0);
  });

  it('passar andando para um móvel encostado conta como pisar nele', () => {
    const [a, b, , d] = fase.plataformas as [FaseGata['plataformas'][0], FaseGata['plataformas'][0], never, never];
    const encostados = { ...fase, plataformas: [a, { desenho: 'mesa', x: 400, y: 500, largura: 200 }, { ...b, x: 1500 }, d] };
    const gata = new Gata(encostados);
    cair(gata);
    cair(gata);
    cair(gata);
    expect(gata.bolhas).toMatchObject([{ x: 600, largura: 900 }]);

    const seguroEncostado = new Gata({ ...fase, plataformas: [a, { ...b, x: 400 }, d] });
    seguroEncostado.direcao = 1;
    expect(esperar(seguroEncostado, 'seguro').at(-1)).toEqual({ tipo: 'seguro', indice: 1 });
  });

  it('quedas em trechos diferentes não somam', () => {
    const gata = new Gata(fase);
    expect(ajudas([...cair(gata), ...cair(gata)])).toBe(0);
    gata.direcao = 1;
    while (gata.x < 390) gata.atualizar(QUADRO);
    gata.pular();
    esperar(gata, 'seguro');
    expect(ajudas([...cair(gata), ...cair(gata)])).toBe(0);
    expect(ajudas(cair(gata))).toBe(1);
  });

  it('dá o mesmo resultado em 30, 60 e 120 quadros por segundo', () => {
    const jogar = (fps: number) => {
      const gata = new Gata(fase);
      const posicoes: number[][] = [];
      for (let quadro = 0; quadro < fps * 6; quadro++) {
        const s = quadro / fps;
        gata.direcao = s < 4 ? 1 : -1;
        if (s === 0.5) gata.pular();
        gata.atualizar(1000 / fps);
        if ((quadro + 1) % (fps / 2) === 0) posicoes.push([gata.x, gata.y]);
      }
      return posicoes;
    };
    expect(jogar(60)).toEqual(jogar(30));
    expect(jogar(120)).toEqual(jogar(30));
  });

  it('não dá um salto depois de uma pausa longa', () => {
    const gata = new Gata(fase);
    gata.direcao = 1;
    gata.atualizar(60_000);
    expect(gata.x).toBeLessThan(240);
  });

  it('ponto seguro que não existe volta ao começo', () => {
    expect(new Gata(fase, 99).x).toBe(200);
  });

  it('recusa fase sem ponto seguro no começo, sem chegada no fim ou fora do mundo', () => {
    const [a, b, c, d] = fase.plataformas as [never, never, never, never];
    expect(() => lerFaseGata({ ...fase, plataformas: [c, d] })).toThrow(/seguro/);
    expect(() => lerFaseGata({ ...fase, plataformas: [a, b] })).toThrow(/chegada/);
    expect(() => lerFaseGata({ ...fase, espuma: 480 })).toThrow(/fora do mundo/);
  });
});
