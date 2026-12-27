import { describe, expect, it } from 'vitest';
import ajustes from '../src/data/ajustes.json';
import { type DadosPeixe, type FasePeixe, lerFasePeixe, Peixe, type Ponto } from '../src/systems/nado';

const A = ajustes.peixe;
const QUADRO = 1000 / 60;
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const CONTRA: Record<string, string> = { '1,0': '<', '-1,0': '>', '0,1': '^', '0,-1': 'v' };
const fases = Object.entries(
  import.meta.glob<DadosPeixe>('../src/data/fase-peixe-*.json', { eager: true, import: 'default' }),
);

/** Menor caminho em quadrados, sem nadar contra a correnteza. Devolve null se não há caminho. */
function caminho(fase: FasePeixe, de: Ponto, ate: Ponto, evitar: (p: Ponto) => boolean = () => false): Ponto[] | null {
  const { celula, mapa } = fase;
  const casa = ({ x, y }: Ponto) => [Math.floor(x / celula), Math.floor(y / celula)] as const;
  const [c0, l0] = casa(de);
  const [c1, l1] = casa(ate);
  const veioDe = new Map<string, string | null>([[`${c0},${l0}`, null]]);
  const fila = [[c0, l0]];
  const meio = (c: number, l: number) => ({ x: (c + 0.5) * celula, y: (l + 0.5) * celula });
  for (const [c, l] of fila as [number, number][]) {
    if (c === c1 && l === l1) {
      const pontos: Ponto[] = [];
      for (let k: string | null = `${c},${l}`; k; k = veioDe.get(k) ?? null) {
        const [a, b] = k.split(',').map(Number) as [number, number];
        pontos.unshift(meio(a, b));
      }
      return pontos;
    }
    for (const [dc, dl] of LADOS) {
      const letra = mapa[l + dl]![c + dc]!;
      const chave = `${c + dc},${l + dl}`;
      if (letra === '#' || letra === CONTRA[`${dc},${dl}`] || veioDe.has(chave) || evitar(meio(c + dc, l + dl))) continue;
      veioDe.set(chave, `${c},${l}`);
      fila.push([c + dc, l + dl]);
    }
  }
  return null;
}

/** Vai de anêmona em anêmona. Espera o baiacu murchar e passa ao lado das águas-vivas. */
function pilotar(fase: FasePeixe) {
  const peixe = new Peixe(fase);
  const trechosMs: number[] = [];
  let glubs = 0;
  let inicioMs = 0;
  let proxima = 1;
  const naAguaViva = ({ x, y }: Ponto) =>
    fase.perigos.some((p) => p.tipo === 'agua-viva' && p.x === x && y >= p.y - 1 && y <= p.ate + 1);
  let rota = caminho(fase, peixe, fase.anemonas[1]!, naAguaViva)!;
  for (let ms = 0; ms < 180_000; ms += QUADRO) {
    while (rota.length > 1 && Math.hypot(rota[0]!.x - peixe.x, rota[0]!.y - peixe.y) < 35) rota.shift();
    const alvo = rota[0]!;
    const falta = Math.hypot(alvo.x - peixe.x, alvo.y - peixe.y);
    const perto = A.baiacu.raioCheio + A.raio + 45;
    const espera = fase.perigos.some((p, i) => {
      if (p.tipo !== 'baiacu') return false;
      const agora = Math.hypot(p.x - peixe.x, p.y - peixe.y);
      const depois = Math.hypot(p.x - alvo.x, p.y - alvo.y);
      const { estado, faltaMs } = peixe.baiacu(i);
      return agora > perto && depois < perto + 60 && agora < perto + 60 && !(estado === 'murcho' && faltaMs > 1500);
    });
    peixe.direcao = espera ? { x: 0, y: 0 } : { x: (alvo.x - peixe.x) / falta, y: (alvo.y - peixe.y) / falta };
    for (const evento of peixe.atualizar(QUADRO)) {
      if (evento.tipo === 'glub') glubs++;
      if (evento.tipo === 'chegou') return { ms, glubs, trechosMs };
      if (evento.tipo === 'abrigou') {
        trechosMs.push(ms - inicioMs);
        inicioMs = ms;
        proxima = evento.indice + 1;
        if (fase.anemonas[proxima]) rota = caminho(fase, peixe, fase.anemonas[proxima]!, naAguaViva)!;
      }
    }
  }
  throw new Error(`o piloto parou em ${peixe.x}, ${peixe.y}, indo para a anêmona ${proxima + 1}`);
}

describe.each(fases)('%s', (_arquivo, dados) => {
  const fase = lerFasePeixe(dados);
  const [inicio] = fase.anemonas;
  const chegada = fase.anemonas.at(-1)!;

  it('dá para pegar todas as pérolas e ainda chegar ao fim', () => {
    fase.perolas.forEach((perola, i) => {
      expect(caminho(fase, inicio!, perola), `ida até a pérola ${i}`).not.toBeNull();
      expect(caminho(fase, perola, chegada), `saída da pérola ${i}`).not.toBeNull();
    });
  });

  it('as anêmonas ficam no chão e longe dos perigos', () => {
    for (const { x, y } of fase.anemonas) {
      expect(fase.mapa[Math.floor(y / fase.celula) + 1]![Math.floor(x / fase.celula)]).toBe('#');
      for (const p of fase.perigos) {
        const ate = p.tipo === 'agua-viva' ? p.ate : p.y;
        const perto = Math.hypot(p.x - x, y - Math.max(p.y, Math.min(ate, y)));
        expect(perto).toBeGreaterThan(A.baiacu.raioCheio + A.raio + 40);
      }
    }
  });

  it('não dá para seguir adiante sem guardar o ponto', () => {
    const { anemonas, celula, mapa } = fase;
    anemonas.slice(1, -1).forEach((anemona, i) => {
      // Fecha a coluna de água acima da anêmona: ninguém pode achar outro caminho.
      let alto = Math.floor(anemona.y / celula);
      const coluna = Math.floor(anemona.x / celula);
      while (mapa[alto - 1]![coluna] !== '#') alto--;
      const naColuna = ({ x, y }: Ponto) => x === anemona.x && y >= alto * celula && y <= anemona.y;
      expect(caminho(fase, anemonas[i]!, anemonas[i + 2]!, naColuna), `anêmona ${i + 2}`).toBeNull();
    });
  });

  it('o baiacu murcho dá tempo de sobra para passar', () => {
    const travessiaMs = ((A.baiacu.raioCheio + A.raio) * 2 * 1000) / A.velocidade;
    expect(A.baiacu.murchoMs + A.baiacu.avisoMs).toBeGreaterThan(travessiaMs * 2);
  });

  it('o piloto automático chega ao fim sem glub', () => {
    const { ms, glubs, trechosMs } = pilotar(fase);
    expect(glubs).toBe(0);
    // Sem parar nem errar. Uma criança leva mais ou menos o dobro.
    expect(ms).toBeGreaterThan(30_000);
    expect(ms).toBeLessThan(60_000);
    // O glub nunca faz repetir um trecho longo.
    expect(trechosMs).toHaveLength(fase.anemonas.length - 1);
    for (const trecho of trechosMs) expect(trecho).toBeLessThan(18_000);
  });
});

it('a torre sobe, e o desenho das pedras cabe no limite de imagem dos celulares', () => {
  const { anemonas, altura } = lerFasePeixe(fases.find(([arquivo]) => arquivo.includes('torre'))![1]);
  expect(anemonas.every(({ y }, i) => i === 0 || y < anemonas[i - 1]!.y)).toBe(true);
  expect(altura).toBeLessThanOrEqual(4096);
});
