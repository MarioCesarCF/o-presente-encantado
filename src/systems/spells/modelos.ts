import type { Gesto, Ponto } from './reconhecedor';

/** O desenho certo de cada gesto, com raio 1: serve à demonstração, à linha-guia e aos símbolos. */
export function modeloDe(gesto: Gesto): Ponto[] {
  switch (gesto) {
    case 'circulo':
      return curva(60, (t) => ({ x: Math.sin(2 * Math.PI * t), y: -Math.cos(2 * Math.PI * t) }));
    case 'triangulo': {
      const cantos = [0, 1, 2, 3].map((i) => ({ x: Math.sin((2 * Math.PI * i) / 3), y: 0.2 - Math.cos((2 * Math.PI * i) / 3) }));
      return curva(60, (t) => {
        const i = Math.min(2, Math.floor(t * 3));
        const a = cantos[i]!;
        const b = cantos[i + 1]!;
        return { x: a.x + (b.x - a.x) * (t * 3 - i), y: a.y + (b.y - a.y) * (t * 3 - i) };
      });
    }
    case 'vaivem':
      // Quatro passadas em arco, descendo um pouquinho para dar para ver o caminho.
      return curva(80, (t) => {
        const x = -Math.cos(4 * Math.PI * t);
        return { x: 1.3 * x, y: 0.35 * x * x - 0.45 + 0.7 * t };
      });
  }
}

function curva(quantos: number, em: (t: number) => Ponto): Ponto[] {
  return Array.from({ length: quantos }, (_, i) => em(i / (quantos - 1)));
}
