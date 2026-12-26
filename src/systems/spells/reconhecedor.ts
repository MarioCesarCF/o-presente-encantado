import ajustes from '../../data/ajustes.json';

export interface Ponto {
  x: number;
  y: number;
}
/** Caminho do dedo desde que encosta até que solta. */
export type Risco = Ponto[];

export const GESTOS = ['circulo', 'triangulo', 'vaivem'] as const;
export type Gesto = (typeof GESTOS)[number];
export type Motivo = 'reconhecido' | 'pequeno' | 'riscos-soltos' | 'aberto' | 'rabisco' | 'forma-estranha';

/** Medidas que levaram à resposta. Não dependem de tamanho, posição nem sentido. */
export interface Medidas {
  /** Distância entre o começo e o fim, em relação ao tamanho do desenho. É 0 se o traço deu a volta toda. */
  abertura: number;
  /** Perímetro² ÷ área do contorno: círculo perto de 12,6; triângulo, de 21 para cima. */
  perimetro: number;
  /** Quanto do contorno o maior triângulo de dentro ocupa: círculo perto de 0,41; triângulo, de 1. */
  triangulo: number;
  /** Quanto a distância até o centro varia. */
  raioVaria: number;
  /** Comprimento do traço em relação ao contorno. */
  voltas: number;
  /** 1 se o traço gira sempre para o mesmo lado em torno do centro. */
  voltaRegular: number;
  /** Quantas vezes o traço muda de sentido. */
  inversoes: number;
  /** 1 se as idas e voltas são todas na mesma direção. */
  capricho: number;
  /** 1 se as passadas são todas compridas; os rabiscos misturam compridas e curtas. */
  parelho: number;
}

export interface Resposta {
  gesto: Gesto | null;
  motivo: Motivo;
  medidas: Medidas | null;
}

const A = ajustes.feiticos;
const PONTOS = 72;
const DIRECOES = 12;

export function reconhecer(riscos: readonly Risco[]): Resposta {
  const nada = (motivo: Motivo, medidas: Medidas | null = null): Resposta => ({ gesto: null, motivo, medidas });
  const { traco, salto } = emendar(riscos);
  const comprimento = medirCaminho(traco);
  const tamanho = diagonal(traco);
  if (tamanho < A.tamanhoMinimo) return nada('pequeno');
  if (salto > A.saltoMaximo * comprimento) return nada('riscos-soltos');

  const pontos = suavizar(espalhar(traco, PONTOS));
  const m = medir(pontos);
  const sim = (gesto: Gesto): Resposta => ({ gesto, motivo: 'reconhecido', medidas: m });

  const fechado = m.abertura <= A.aberturaMaxima;
  const regular = m.voltaRegular >= A.voltaRegularMinima;
  if (fechado && regular) {
    const { circulo, triangulo } = A;
    if (
      m.triangulo >= triangulo.trianguloMinimo &&
      m.perimetro <= triangulo.perimetroMaximo &&
      m.voltas <= triangulo.voltasMaximas
    ) {
      return sim('triangulo');
    }
    if (
      m.triangulo <= circulo.trianguloMaximo &&
      m.perimetro <= circulo.perimetroMaximo &&
      m.raioVaria <= circulo.raioVariaMaximo &&
      m.voltas <= circulo.voltasMaximas
    ) {
      return sim('circulo');
    }
  }
  if (m.inversoes >= A.vaivem.inversoesMinimas && m.capricho >= A.vaivem.capricho && m.parelho >= A.vaivem.parelho) return sim('vaivem');
  if (!regular) return nada('rabisco', m);
  return nada(fechado ? 'forma-estranha' : 'aberto', m);
}

const distancia = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.y - b.y);

export function medirCaminho(pontos: readonly Ponto[]): number {
  let total = 0;
  for (let i = 1; i < pontos.length; i++) total += distancia(pontos[i - 1]!, pontos[i]!);
  return total;
}

function diagonal(pontos: readonly Ponto[]): number {
  if (pontos.length === 0) return 0;
  const xs = pontos.map((p) => p.x);
  const ys = pontos.map((p) => p.y);
  return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}

/** Liga os riscos pelas pontas mais próximas. Toques sem querer ficam de fora. */
function emendar(riscos: readonly Risco[]): { traco: Ponto[]; salto: number } {
  const maior = Math.max(0, ...riscos.map(diagonal));
  const restam = riscos.filter((r) => r.length > 1 && diagonal(r) > maior * 0.12);
  let traco: Ponto[] = [...(restam.shift() ?? [])];
  let salto = 0;
  while (restam.length > 0) {
    let melhor = { d: Infinity, i: 0, noComeco: false, virar: false };
    restam.forEach((risco, i) => {
      for (const noComeco of [false, true]) {
        for (const virar of [false, true]) {
          const ponta = noComeco ? traco[0]! : traco.at(-1)!;
          // No fim do traço entra o começo do risco; no começo do traço, o fim dele.
          const encaixe = noComeco === virar ? risco[0]! : risco.at(-1)!;
          const d = distancia(ponta, encaixe);
          if (d < melhor.d) melhor = { d, i, noComeco, virar };
        }
      }
    });
    const [risco] = restam.splice(melhor.i, 1);
    const pedaco = melhor.virar ? [...risco!].reverse() : risco!;
    traco = melhor.noComeco ? [...pedaco, ...traco] : [...traco, ...pedaco];
    salto += melhor.d;
  }
  return { traco, salto };
}

/** Troca os pontos por outros à mesma distância, porque o dedo rápido deixa menos pontos. */
function espalhar(pontos: readonly Ponto[], quantos: number): Ponto[] {
  const passo = medirCaminho(pontos) / (quantos - 1);
  const saida: Ponto[] = [pontos[0]!];
  let andou = 0;
  for (let i = 1; i < pontos.length; i++) {
    const a = pontos[i - 1]!;
    const b = pontos[i]!;
    const d = distancia(a, b);
    while (d > 0 && saida.length < quantos - 1 && andou + d >= passo * saida.length) {
      const t = (passo * saida.length - andou) / d;
      saida.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
    andou += d;
  }
  saida.push(pontos.at(-1)!);
  return saida;
}

/** Tira a tremida da mão. */
function suavizar(pontos: readonly Ponto[]): Ponto[] {
  return pontos.map((p, i) => {
    const antes = pontos[i - 1];
    const depois = pontos[i + 1];
    if (!antes || !depois) return p;
    return { x: (antes.x + 2 * p.x + depois.x) / 4, y: (antes.y + 2 * p.y + depois.y) / 4 };
  });
}

function medir(pontos: readonly Ponto[]): Medidas {
  const contorno = envolver(pontos);
  const area = Math.max(areaDe(contorno), 1);
  const borda = medirCaminho([...contorno, contorno[0]!]);
  const centro = centroDe(contorno);
  const raios = pontos.map((p) => distancia(p, centro));
  const { giro, regular } = girar(pontos, centro);
  const media = raios.reduce((s, r) => s + r, 0) / raios.length;
  const desvio = Math.sqrt(raios.reduce((s, r) => s + (r - media) ** 2, 0) / raios.length);
  return {
    // Quem passa do ponto de partida também fechou a forma.
    abertura: giro >= 2 * Math.PI ? 0 : distancia(pontos[0]!, pontos.at(-1)!) / diagonal(pontos),
    perimetro: borda ** 2 / area,
    triangulo: maiorTriangulo(contorno) / area,
    raioVaria: desvio / media,
    voltas: medirCaminho(pontos) / borda,
    voltaRegular: regular,
    ...contarInversoes(pontos),
  };
}

const cruz = (o: Ponto, a: Ponto, b: Ponto) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** O elástico em volta do desenho (fecho convexo). */
function envolver(pontos: readonly Ponto[]): Ponto[] {
  const ordem = [...pontos].sort((a, b) => a.x - b.x || a.y - b.y);
  const metade = (lista: Ponto[]) => {
    const pilha: Ponto[] = [];
    for (const p of lista) {
      while (pilha.length > 1 && cruz(pilha.at(-2)!, pilha.at(-1)!, p) <= 0) pilha.pop();
      pilha.push(p);
    }
    pilha.pop();
    return pilha;
  };
  return [...metade(ordem), ...metade(ordem.reverse())];
}

function areaDe(poligono: readonly Ponto[]): number {
  let soma = 0;
  poligono.forEach((a, i) => {
    const b = poligono[(i + 1) % poligono.length]!;
    soma += a.x * b.y - b.x * a.y;
  });
  return Math.abs(soma) / 2;
}

/** Centro do contorno. A média dos pontos puxaria para o lado em que o dedo passou mais vezes. */
function centroDe(poligono: readonly Ponto[]): Ponto {
  const base = poligono[0]!;
  let x = 0;
  let y = 0;
  let area = 0;
  for (let i = 2; i < poligono.length; i++) {
    const b = poligono[i - 1]!;
    const c = poligono[i]!;
    const parte = cruz(base, b, c);
    x += (parte * (base.x + b.x + c.x)) / 3;
    y += (parte * (base.y + b.y + c.y)) / 3;
    area += parte;
  }
  return area === 0 ? base : { x: x / area, y: y / area };
}

function maiorTriangulo(contorno: readonly Ponto[]): number {
  let maior = 0;
  for (let i = 0; i < contorno.length; i++) {
    for (let j = i + 1; j < contorno.length; j++) {
      for (let k = j + 1; k < contorno.length; k++) {
        maior = Math.max(maior, Math.abs(cruz(contorno[i]!, contorno[j]!, contorno[k]!)) / 2);
      }
    }
  }
  return maior;
}

/** Quanto o traço gira em torno do centro, e se é sempre para o mesmo lado. */
function girar(pontos: readonly Ponto[], centro: Ponto): { giro: number; regular: number } {
  let giro = 0;
  let total = 0;
  for (let i = 1; i < pontos.length; i++) {
    const a = pontos[i - 1]!;
    const b = pontos[i]!;
    const angulo = Math.atan2(
      cruz(centro, a, b),
      (a.x - centro.x) * (b.x - centro.x) + (a.y - centro.y) * (b.y - centro.y),
    );
    giro += angulo;
    total += Math.abs(angulo);
  }
  return { giro: Math.abs(giro), regular: total === 0 ? 0 : Math.abs(giro) / total };
}

/** Procura a direção em que o traço mais parece um vaivém. */
function contarInversoes(pontos: readonly Ponto[]): Pick<Medidas, 'inversoes' | 'capricho' | 'parelho'> {
  const comprimento = medirCaminho(pontos);
  let melhor = { inversoes: 0, capricho: 0, parelho: 0 };
  for (let d = 0; d < DIRECOES; d++) {
    const angulo = (Math.PI * d) / DIRECOES;
    const posicoes = pontos.map((p) => p.x * Math.cos(angulo) + p.y * Math.sin(angulo));
    const extensao = Math.max(...posicoes) - Math.min(...posicoes);
    let andou = 0;
    for (let i = 1; i < posicoes.length; i++) andou += Math.abs(posicoes[i]! - posicoes[i - 1]!);
    const capricho = andou / comprimento;
    if (capricho > melhor.capricho) {
      const inversoes = inverter(posicoes, A.vaivem.passadaMinima * extensao);
      const todas = inverter(posicoes, A.vaivem.passadaCurta * extensao);
      melhor = { inversoes, capricho, parelho: inversoes / Math.max(todas, 1) };
    }
  }
  return melhor;
}

/** Conta as mudanças de sentido entre passadas compridas. As tremidas não contam. */
function inverter(posicoes: readonly number[], minima: number): number {
  let baixo = posicoes[0]!;
  let alto = baixo;
  let sentido = 0;
  let inversoes = 0;
  for (const p of posicoes) {
    if (sentido >= 0) {
      alto = Math.max(alto, p);
      if (sentido === 0) baixo = Math.min(baixo, p);
    }
    if (sentido < 0) baixo = Math.min(baixo, p);
    if (sentido <= 0 && p - baixo >= minima) {
      if (sentido < 0) inversoes++;
      sentido = 1;
      alto = p;
    } else if (sentido >= 0 && alto - p >= minima) {
      if (sentido > 0) inversoes++;
      sentido = -1;
      baixo = p;
    }
  }
  return inversoes;
}
