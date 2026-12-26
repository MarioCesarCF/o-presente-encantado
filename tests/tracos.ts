// Desenhos tortos feitos por sorteio com semente fixa: o teste vê sempre os mesmos.
import type { Ponto, Risco } from '../src/systems/spells/reconhecedor';

export type Sorteio = () => number;

export function sortear(semente: number): Sorteio {
  let s = semente;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const entre = (r: Sorteio, a: number, b: number) => a + (b - a) * r();

/** Curva que passa pelos pontos, com a tremida e o lugar de uma mão de criança. Unidade: raio 1. */
export function rabiscar(r: Sorteio, ideal: Ponto[], raio = entre(r, 60, 260)): Risco {
  const giro = entre(r, -0.35, 0.35);
  const x0 = entre(r, 300, 900);
  const y0 = entre(r, 250, 450);
  const [fx, fy, a, b] = [entre(r, 1, 4), entre(r, 1, 4), entre(r, 0, 6), entre(r, 0, 6)];
  return ideal.map((p, i) => {
    const t = i / ideal.length;
    // Balanço lento da mão e tremida pequena.
    const x = p.x + 0.06 * Math.sin(fx * 6.28 * t + a) + entre(r, -0.015, 0.015);
    const y = p.y + 0.06 * Math.sin(fy * 6.28 * t + b) + entre(r, -0.015, 0.015);
    return {
      x: x0 + raio * (x * Math.cos(giro) - y * Math.sin(giro)),
      y: y0 + raio * (x * Math.sin(giro) + y * Math.cos(giro)),
    };
  });
}

export function ligar(cantos: Ponto[], porLado = 18): Ponto[] {
  return cantos.slice(1).flatMap((b, i) => {
    const a = cantos[i]!;
    return Array.from({ length: porLado }, (_, k) => ({
      x: a.x + ((b.x - a.x) * k) / (porLado - 1),
      y: a.y + ((b.y - a.y) * k) / (porLado - 1),
    }));
  });
}

/** Achatado, começando em qualquer ponto, sem fechar direito ou passando do começo. */
export function circulo(r: Sorteio): Ponto[] {
  const comeco = entre(r, 0, 6.28);
  const volta = entre(r, 5.6, 7.4) * (r() < 0.5 ? -1 : 1);
  const achatado = entre(r, 0.68, 1);
  return Array.from({ length: 60 }, (_, i) => {
    const angulo = comeco + (volta * i) / 59;
    return { x: Math.cos(angulo), y: achatado * Math.sin(angulo) };
  });
}

export function cantosTriangulo(r: Sorteio): Ponto[] {
  const torto = () => entre(r, -0.18, 0.18);
  const cantos = [-1.57, 0.52, 2.62].map((a) => ({ x: Math.cos(a) + torto(), y: Math.sin(a) + torto() }));
  const primeiro = Math.floor(r() * 3);
  const ordem = [0, 1, 2].map((i) => cantos[(primeiro + i) % 3]!);
  return r() < 0.5 ? ordem : ordem.reverse();
}

export function triangulo(r: Sorteio): Ponto[] {
  const [a, b, c] = cantosTriangulo(r) as [Ponto, Ponto, Ponto];
  const falta = entre(r, -0.05, 0.2);
  return ligar([a, b, c, { x: a.x + (c.x - a.x) * falta, y: a.y + (c.y - a.y) * falta }]);
}

/** Abanada em arco, cada passada um pouco mais para baixo. */
export function vaivem(r: Sorteio): Ponto[] {
  const passadas = 3 + Math.floor(r() * 5);
  const desce = entre(r, 0, 0.35);
  const arco = entre(r, 0, 0.35);
  const lado = r() < 0.5 ? 1 : -1;
  const pontos: Ponto[] = [];
  for (let n = 0; n < passadas; n++) {
    const tamanho = entre(r, 0.8, 1);
    for (let k = 0; k < 16; k++) {
      const x = -1 + (2 * k) / 15;
      pontos.push({ x: x * tamanho * lado * (n % 2 ? -1 : 1), y: desce * (n + k / 15) - arco * (1 - x * x) });
    }
  }
  return pontos;
}

/** Dedo andando sem rumo. */
export function rabisco(r: Sorteio): Ponto[] {
  const cantos = Array.from({ length: 7 + Math.floor(r() * 8) }, () => ({ x: entre(r, -1, 1), y: entre(r, -1, 1) }));
  return ligar(cantos, 10);
}
