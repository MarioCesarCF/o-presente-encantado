import { describe, expect, it } from 'vitest';
import { type Abanada, ContadorAbanadas } from '../src/systems/spells/abanada';
import type { Ponto } from '../src/systems/spells/reconhecedor';
import { ligar, rabiscar, sortear, triangulo, vaivem as vaivemTorto } from './tracos';

const QUADRO = 16;

/** Passa os pontos pelo contador, um por quadro. */
function abanar(pontos: Ponto[], contador = new ContadorAbanadas(), inicio = 0): Abanada[] {
  return pontos.flatMap((p, i) => contador.mover(p, inicio + i * QUADRO) ?? []);
}

/** Vai e volta com esta largura, inclinação (em radianos) e pontos por passada. */
function vaivem(passadas: number, largura = 300, inclinacao = 0, porPassada = 12): Ponto[] {
  const pontas = Array.from({ length: passadas + 1 }, (_, i) => {
    const d = i % 2 ? largura : 0;
    return { x: 400 + d * Math.cos(inclinacao), y: 300 + d * Math.sin(inclinacao) };
  });
  return ligar(pontas, porPassada);
}

describe('abanadas do leque', () => {
  it.each([0, 0.6, 1.57, 2.5])('conta cada ida e volta com o dedo na tela, inclinação %s', (inclinacao) => {
    // A última passada ainda não voltou.
    expect(abanar(vaivem(5, 300, inclinacao)).map((a) => a.numero)).toEqual([1, 2, 3, 4]);
  });

  it('diz para onde o ar foi', () => {
    const [ida, volta] = abanar(vaivem(3));
    expect(ida!.direcao.x).toBeCloseTo(1);
    expect(volta!.direcao.x).toBeCloseTo(-1);
  });

  it('quanto mais rápido, mais forte', () => {
    const devagar = abanar(vaivem(3, 300, 0, 50))[0]!.forca;
    const rapido = abanar(vaivem(3, 300, 0, 8))[0]!.forca;
    expect(devagar).toBeLessThan(0.2);
    expect(rapido).toBeGreaterThan(0.8);
  });

  it('não conta reta tremida, vaivém miúdo nem círculo', () => {
    const r = sortear(1);
    const reta = ligar([{ x: 100, y: 300 }, { x: 1100, y: 300 }], 80).map((p) => ({ x: p.x + 8 * r(), y: p.y + 8 * r() }));
    expect(abanar(reta)).toEqual([]);
    expect(abanar(vaivem(8, 60))).toEqual([]);
    const circulo = Array.from({ length: 150 }, (_, i) => ({ x: 600 + 200 * Math.cos(i / 10), y: 350 + 200 * Math.sin(i / 10) }));
    expect(abanar(circulo)).toEqual([]);
  });

  it('percebe o leque torto e não confunde com o triângulo', () => {
    let leques = 0;
    let triangulos = 0;
    for (let i = 1; i <= 200; i++) {
      const r = sortear(i);
      if (abanar(rabiscar(r, vaivemTorto(r), 180)).length >= 2) leques++;
      if (abanar(rabiscar(r, triangulo(r), 180)).length >= 2) triangulos++;
    }
    expect(leques).toBeGreaterThanOrEqual(190);
    expect(triangulos).toBeLessThanOrEqual(4);
  });

  it('recomeça a conta depois de uma pausa ou de levantar o dedo', () => {
    const contador = new ContadorAbanadas();
    expect(abanar(vaivem(4), contador).at(-1)!.numero).toBe(3);
    expect(abanar(vaivem(3), contador, 5000)[0]!.numero).toBe(1);
    contador.recomecar();
    expect(abanar(vaivem(3), contador, 5600)[0]!.numero).toBe(1);
  });
});
