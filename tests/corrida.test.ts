import { describe, expect, it } from 'vitest';
import ajustes from '../src/data/ajustes.json';
import dados from '../src/data/corrida.json';
import { Corrida, type EventoCorrida, lerPercurso, OBSTACULOS } from '../src/systems/corrida';

const percurso = lerPercurso(dados);
const QUADRO = 1000 / 60;

/** Corre até o fim. `pular` decide se toca neste quadro, sabendo a distância até a borda do próximo obstáculo. */
function correr(pular: (distancia: number) => boolean) {
  const corrida = new Corrida(percurso);
  const eventos: EventoCorrida[] = [];
  let ms = 0;
  while (!eventos.some((e) => e.tipo === 'chegou')) {
    const proximo = percurso.obstaculos.find((o) => o.x > corrida.x);
    const borda = proximo ? proximo.x - OBSTACULOS[proximo.tipo].largura / 2 : Infinity;
    if (corrida.ensinando || (!corrida.noAr && pular(borda - corrida.x))) corrida.tocar();
    eventos.push(...corrida.atualizar(QUADRO));
    ms += QUADRO;
    if (ms > 120_000) throw new Error('a corrida não terminou');
  }
  return { ms, tropecos: eventos.filter((e) => e.tipo === 'tropecou').length };
}

describe('corrida', () => {
  // De 70 a 190 px antes do obstáculo são quase 0,3 segundo de folga para o toque.
  it.each([70, 100, 130, 160, 190])('passa por tudo pulando a %i px de cada obstáculo', (d) => {
    expect(correr((distancia) => distancia <= d).tropecos).toBe(0);
  });

  it('chega ao fim sem pular mais depois do ensino, tropeçando em todos os outros', () => {
    expect(correr(() => false).tropecos).toBe(percurso.obstaculos.length - 1);
  });

  it('dura perto de meio minuto, com ou sem tropeços', () => {
    for (const { ms } of [correr((d) => d <= 130), correr(() => false)]) {
      expect(ms).toBeGreaterThan(25_000);
      expect(ms).toBeLessThan(45_000);
    }
  });

  it('cada tropeço atrasa menos de um segundo', () => {
    const limpa = correr((d) => d <= 130);
    const tropecando = correr(() => false);
    expect((tropecando.ms - limpa.ms) / tropecando.tropecos).toBeLessThan(1000);
  });

  it('espera o primeiro toque pelo tempo que for preciso', () => {
    const corrida = new Corrida(percurso);
    for (let i = 0; i < 3000; i++) corrida.atualizar(QUADRO);
    expect(corrida.ensinando).toBe(true);
    corrida.tocar();
    corrida.atualizar(QUADRO);
    expect(corrida.ensinando).toBe(false);
    expect(corrida.noAr).toBe(true);
  });

  it('aceita o toque um pouco antes de cair no chão', () => {
    const corrida = new Corrida({ obstaculos: [], chegada: Infinity });
    corrida.tocar();
    corrida.atualizar(QUADRO);
    for (let ms = 0; ms < ajustes.corrida.duracaoPuloMs - 120; ms += QUADRO) corrida.atualizar(QUADRO);
    expect(corrida.noAr).toBe(true);
    corrida.tocar();
    const depois: EventoCorrida[] = [];
    for (let i = 0; i < 12; i++) depois.push(...corrida.atualizar(QUADRO));
    expect(depois).toEqual([{ tipo: 'pulou' }]);
  });

  it('não dá um salto depois de uma pausa longa', () => {
    const corrida = new Corrida(percurso);
    corrida.atualizar(60_000);
    expect(corrida.x).toBeLessThan(60);
  });

  it('recusa obstáculo desconhecido', () => {
    expect(() => lerPercurso({ obstaculos: [{ tipo: 'dragao', x: 1 }], chegada: 2 })).toThrow(/dragao/);
  });
});
