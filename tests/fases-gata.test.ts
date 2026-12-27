import { describe, expect, it } from 'vitest';
import ajustes from '../src/data/ajustes.json';
import { bolhaDoVao, type FaseGata, Gata, lerFaseGata, type Plataforma } from '../src/systems/plataforma';

const A = ajustes.gata;
const desenhos = Object.keys(import.meta.glob('../public/assets/imagens/movel-*.svg'));
const QUADRO = 1000 / 60;
const fases = Object.entries(
  import.meta.glob<FaseGata>('../src/data/fase-gata-*.json', { eager: true, import: 'default' }),
);

const vao = (a: Plataforma, b: Plataforma) => Math.max(0, b.x - (a.x + a.largura), a.x - (b.x + b.largura));

/** Distância que o pulo alcança até descer na altura de `b`. */
function alcance(a: Plataforma, b: Plataforma): number {
  const subida = Math.max(0, a.y - b.y);
  return ((A.velocidade * A.duracaoPuloMs) / 2000) * (1 + Math.sqrt(1 - subida / A.alturaPulo));
}

/** Segue o caminho plataforma por plataforma, pulando perto da borda. Devolve o tempo de cada trecho. */
function pilotar(fase: FaseGata) {
  const gata = new Gata(fase);
  const trechosMs: number[] = [];
  let quedas = 0;
  let inicioMs = 0;
  let atual = 0;
  for (let ms = 0; ms < 180_000; ms += QUADRO) {
    const de = fase.plataformas[atual]!;
    const ate = fase.plataformas[atual + 1]!;
    const meio = ate.x + ate.largura / 2;
    const falta = meio - gata.x;
    gata.direcao = Math.abs(falta) < 12 ? 0 : falta > 0 ? 1 : -1;
    const borda = gata.direcao >= 0 ? de.x + de.largura - gata.x : gata.x - de.x;
    if (!gata.noAr && (borda < 20 || gata.direcao === 0)) gata.pular();
    for (const evento of gata.atualizar(QUADRO)) {
      if (evento.tipo === 'caiu') quedas++;
      if (evento.tipo === 'pousou') {
        const onde = fase.plataformas.findIndex((p) => p.y === gata.y && gata.x >= p.x - 20 && gata.x <= p.x + p.largura + 20);
        if (onde !== -1) atual = onde;
      }
      if (evento.tipo === 'seguro' || evento.tipo === 'chegou') {
        trechosMs.push(ms - inicioMs);
        inicioMs = ms;
      }
      if (evento.tipo === 'chegou') return { ms, quedas, trechosMs };
    }
  }
  throw new Error(`o piloto parou na plataforma ${atual}`);
}

describe.each(fases)('%s', (_arquivo, dados) => {
  const fase = lerFaseGata(dados);
  const pares = fase.plataformas.slice(1).map((b, i) => [fase.plataformas[i]!, b] as const);

  it('tem desenho para todas as plataformas', () => {
    for (const { desenho } of fase.plataformas) {
      expect(desenhos).toContain(`../public/assets/imagens/movel-${desenho}.svg`);
    }
  });

  it('todo vão cabe no pulo com sobra', () => {
    pares.forEach(([a, b], i) => {
      expect(a.y - b.y, `subida ${i}`).toBeLessThanOrEqual(A.alturaPulo * 0.8);
      expect(vao(a, b), `vão ${i}`).toBeLessThanOrEqual(alcance(a, b) * 0.7);
    });
  });

  it('a bolha firme encurta qualquer vão', () => {
    pares.forEach(([a, b], i) => {
      const bolha = bolhaDoVao(a, b);
      expect(vao(a, bolha) + vao(bolha, b), `vão ${i}`).toBe(0);
      expect(Math.max(a.y - bolha.y, bolha.y - b.y), `subida ${i}`).toBeLessThanOrEqual(A.alturaPulo * 0.4);
    });
  });

  it('o piloto automático chega ao fim sem cair', () => {
    const { quedas, trechosMs } = pilotar(fase);
    expect(quedas).toBe(0);
    // Cair nunca faz repetir um trecho longo.
    expect(trechosMs).toHaveLength(fase.plataformas.filter((p) => p.seguro).length);
    for (const trecho of trechosMs) expect(trecho).toBeLessThan(15_000);
  });
});

/** A torre tem três corredores, jogados um depois do outro. */
const percursos = Object.entries(
  Object.groupBy(fases, ([arquivo]) => arquivo.replace(/^.*fase-gata-([a-z]+).*$/, '$1')),
).map(([nome, partes]) => [nome, partes!.map(([, dados]) => lerFaseGata(dados))] as const);

it.each(percursos)('o percurso "%s" inteiro tem o tamanho certo', (_nome, partes) => {
  const ms = partes.reduce((soma, fase) => soma + pilotar(fase).ms, 0);
  // Sem parar nem errar. Uma criança leva mais ou menos o dobro.
  expect(ms).toBeGreaterThan(30_000);
  expect(ms).toBeLessThan(60_000);
});

it('a torre pede pulos um pouco mais certeiros que a aula', () => {
  const [aula, torre] = ['aula', 'torre'].map((nome) => {
    const partes = percursos.find(([n]) => n === nome)![1];
    const usos = partes.flatMap(({ plataformas: p }) => p.slice(1).map((b, i) => vao(p[i]!, b) / alcance(p[i]!, b)));
    return usos.reduce((a, b) => a + b, 0) / usos.length;
  });
  expect(torre).toBeGreaterThan(aula!);
});
