import { describe, expect, it } from 'vitest';
import ajustes from '../src/data/ajustes.json';
import { Coruja, type FaseCoruja, lerFaseCoruja, type Parede, type Ponto } from '../src/systems/voo';

const A = ajustes.coruja;
const desenhos = Object.keys(import.meta.glob('../public/assets/imagens/{movel,teto}-*.svg'));
const QUADRO = 1000 / 60;
const fases = Object.entries(
  import.meta.glob<FaseCoruja>('../src/data/fase-coruja-*.json', { eager: true, import: 'default' }),
);

function meioDaPassagem({ topo, base }: Parede): number {
  if (topo && base) return (topo.y + base.y) / 2;
  return topo ? topo.y + 130 : base!.y - 130;
}

function altura({ topo, base }: Pick<Parede, 'topo' | 'base'>): number {
  return Math.min(base?.y ?? Infinity, A.chao + A.raio) - Math.max(topo?.y ?? 0, A.teto - A.raio);
}

/** Segue de anel em anel, decidindo só de tempos em tempos, como quem demora a reagir. */
function pilotar(fase: FaseCoruja, reacaoMs: number) {
  const coruja = new Coruja(fase);
  const trechosMs: number[] = [];
  const alvos: Ponto[] = [...fase.aneis, ...fase.poleiros].sort((a, b) => a.x - b.x);
  let batidas = 0;
  let inicioMs = 0;
  let decidirEm = 0;
  for (let ms = 0; ms < 180_000; ms += QUADRO) {
    if (coruja.estado === 'poleiro') coruja.segurando = !coruja.segurando;
    else if (coruja.estado === 'voando' && ms >= decidirEm) {
      decidirEm = ms + reacaoMs;
      // Dentro de uma passagem, fica no meio até sair do outro lado.
      const dentro = fase.paredes.find((p) => coruja.x > p.x - 60 && coruja.x < p.x + p.largura + A.raio);
      const alvo = dentro ? { y: meioDaPassagem(dentro) } : alvos.find(({ x }) => x > coruja.x)!;
      coruja.segurando = coruja.y + coruja.descida * 0.25 > alvo.y;
    }
    for (const evento of coruja.atualizar(QUADRO)) {
      if (evento.tipo === 'bateu') batidas++;
      if (evento.tipo === 'pousou') {
        trechosMs.push(ms - inicioMs);
        inicioMs = ms;
      }
      if (evento.tipo === 'chegou') return { ms, batidas, trechosMs, aneis: coruja.pegos.size };
    }
  }
  throw new Error(`o piloto parou em ${coruja.x}`);
}

describe.each(fases)('%s', (_arquivo, dados) => {
  const fase = lerFaseCoruja(dados);

  it('tem desenho para todas as paredes, e ele cobre até a borda da tela', () => {
    for (const { topo, base } of fase.paredes) {
      for (const ponta of [topo, base]) {
        if (ponta) expect(desenhos).toContain(`../public/assets/imagens/${ponta.desenho}.svg`);
      }
      // Os desenhos têm 400 de altura.
      if (topo) expect(topo.y).toBeLessThanOrEqual(400);
      if (base) expect(base.y).toBeGreaterThanOrEqual(320);
    }
  });

  it('toda passagem tem bastante folga', () => {
    fase.paredes.forEach((parede, i) => {
      expect(altura(parede), `parede ${i}`).toBeGreaterThanOrEqual(A.raio * 2 + 180);
    });
  });

  it('seguir os anéis leva até o fim sem bater', () => {
    const { ms, batidas, trechosMs, aneis } = pilotar(fase, QUADRO);
    expect(batidas).toBe(0);
    expect(aneis).toBe(fase.aneis.length);
    // Sem parar nem errar. Uma criança leva mais ou menos o dobro.
    expect(ms).toBeGreaterThan(30_000);
    expect(ms).toBeLessThan(60_000);
    // Bater nunca faz repetir um trecho longo.
    expect(trechosMs).toHaveLength(fase.poleiros.length - 1);
    for (const trecho of trechosMs) expect(trecho).toBeLessThan(15_000);
  });

  it.each([100, 200, 300])('quem demora %i ms para reagir também passa', (reacaoMs) => {
    expect(pilotar(fase, reacaoMs).batidas).toBe(0);
  });
});

it('a torre tem passagens um pouco menores que as da aula', () => {
  const [aula, torre] = ['aula', 'torre'].map((nome) => {
    const { paredes } = fases.find(([arquivo]) => arquivo.includes(nome))![1];
    return paredes.reduce((soma, parede) => soma + altura(parede), 0) / paredes.length;
  });
  expect(torre).toBeLessThan(aula!);
});
