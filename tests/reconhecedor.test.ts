import { describe, expect, it } from 'vitest';
import { GESTOS, type Ponto, reconhecer, type Risco } from '../src/systems/spells/reconhecedor';
import desenhos from './desenhos.json';
import { cantosTriangulo, circulo, ligar, rabiscar, rabisco, sortear, triangulo, vaivem } from './tracos';

const TOTAL = 500;

/** Quantos dos desenhos sorteados foram entendidos como cada coisa. */
function contar(desenhar: (r: () => number) => Risco[]): Record<string, number> {
  const conta: Record<string, number> = {};
  for (let i = 0; i < TOTAL; i++) {
    const { gesto } = reconhecer(desenhar(sortear(i + 1)));
    conta[gesto ?? 'nada'] = (conta[gesto ?? 'nada'] ?? 0) + 1;
  }
  return conta;
}

describe('desenhos tortos de criança', () => {
  it.each([
    { gesto: 'circulo', ideal: circulo },
    { gesto: 'triangulo', ideal: triangulo },
    { gesto: 'vaivem', ideal: vaivem },
  ])('entende $gesto quase sempre, sem confundir com outro feitiço', ({ gesto, ideal }) => {
    const conta = contar((r) => [rabiscar(r, ideal(r))]);
    expect(conta[gesto] ?? 0, JSON.stringify(conta)).toBeGreaterThanOrEqual(TOTAL * 0.95);
    for (const outro of GESTOS.filter((g) => g !== gesto)) {
      expect(conta[outro] ?? 0, JSON.stringify(conta)).toBeLessThanOrEqual(TOTAL * 0.01);
    }
  });

  it('entende o triângulo feito em três riscos, em qualquer ordem e sentido', () => {
    const conta = contar((r) => {
      const [a, b, c] = cantosTriangulo(r) as [Ponto, Ponto, Ponto];
      const inteiro = rabiscar(r, ligar([a, b, c, a]));
      const lados = [inteiro.slice(1, 18), inteiro.slice(19, 36), inteiro.slice(37, 54)];
      return lados.map((lado) => (r() < 0.5 ? lado : lado.reverse())).sort(() => r() - 0.5);
    });
    expect(conta.triangulo ?? 0, JSON.stringify(conta)).toBeGreaterThanOrEqual(TOTAL * 0.95);
  });

  it('entende o círculo com duas voltas', () => {
    const duas = Array.from({ length: 90 }, (_, i) => ({ x: Math.cos(i / 7), y: Math.sin(i / 7) }));
    expect(reconhecer([rabiscar(sortear(3), duas)]).gesto).toBe('circulo');
  });

  it('não liga para um toque sem querer junto com o desenho', () => {
    const r = sortear(5);
    const toque = [{ x: 50, y: 50 }, { x: 52, y: 51 }];
    expect(reconhecer([toque, rabiscar(r, circulo(r))]).gesto).toBe('circulo');
  });
});

describe('o que não é feitiço', () => {
  it('recusa pelo menos 95% dos rabiscos', () => {
    const conta = contar((r) => [rabiscar(r, rabisco(r))]);
    expect(conta.nada ?? 0, JSON.stringify(conta)).toBeGreaterThanOrEqual(TOTAL * 0.95);
  });

  const oito = Array.from({ length: 70 }, (_, i) => ({ x: Math.sin(i / 11), y: Math.sin(i / 5.5) / 1.5 }));
  const espiral = Array.from({ length: 90 }, (_, i) => ({ x: (i / 90) * Math.cos(i / 6), y: (i / 90) * Math.sin(i / 6) }));
  const meiaLua = Array.from({ length: 40 }, (_, i) => ({ x: Math.cos(i / 12.4), y: Math.sin(i / 12.4) }));
  const estrela = [0, 2, 4, 1, 3, 0].map((i) => ({ x: Math.sin(i * 1.2566), y: -Math.cos(i * 1.2566) }));
  it.each<[string, Ponto[]]>([
    ['reta', ligar([{ x: -1, y: 0 }, { x: 1, y: 0 }])],
    ['V', ligar([{ x: -1, y: -1 }, { x: 0, y: 1 }, { x: 1, y: -1 }])],
    ['meia-lua', meiaLua],
    ['oito', oito],
    ['espiral', espiral],
    ['estrela', ligar(estrela)],
  ])('recusa %s', (_nome, ideal) => {
    for (let i = 1; i <= 40; i++) {
      const resposta = reconhecer([rabiscar(sortear(i), ideal)]);
      expect(resposta.gesto, `semente ${i}: ${JSON.stringify(resposta)}`).toBeNull();
    }
  });

  it('recusa toques, desenho minúsculo e nada', () => {
    expect(reconhecer([]).motivo).toBe('pequeno');
    expect(reconhecer([[{ x: 5, y: 5 }]]).motivo).toBe('pequeno');
    const r = sortear(1);
    expect(reconhecer([rabiscar(r, circulo(r), 20)]).motivo).toBe('pequeno');
  });

  it('recusa riscos espalhados', () => {
    const riscos = [0, 400, 800].map((x) => ligar([{ x, y: 100 }, { x: x + 100, y: 100 }]));
    expect(reconhecer(riscos).motivo).toBe('riscos-soltos');
  });
});

// Traços copiados da tela de teste. O esperado "nada" é para rabiscos.
describe('desenhos feitos com o dedo', () => {
  const reais: { esperado: string; riscos: number[][][] }[] = desenhos;
  it('têm o formato certo', () => {
    for (const { esperado } of reais) expect([...GESTOS, 'nada']).toContain(esperado);
  });

  it('são todos entendidos', () => {
    const erros = reais.flatMap(({ esperado, riscos }, i) => {
      const { gesto, motivo } = reconhecer(riscos.map((risco) => risco.map(([x, y]) => ({ x: x!, y: y! }))));
      return (gesto ?? 'nada') === esperado ? [] : [`${i}: esperava ${esperado}, veio ${gesto ?? motivo}`];
    });
    expect(erros).toEqual([]);
  });
});
