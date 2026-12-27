import ajustes from '../data/ajustes.json';

const A = ajustes.gata;
const PASSO_MS = 1000 / 120;
const PASSO_S = PASSO_MS / 1000;
const DURACAO_S = A.duracaoPuloMs / 1000;
const GRAVIDADE = (8 * A.alturaPulo) / DURACAO_S ** 2;
const IMPULSO = (GRAVIDADE * DURACAO_S) / 2;

export interface Plataforma {
  desenho: string;
  /** Borda esquerda. */
  x: number;
  /** Altura em que a gata pisa. O y cresce para baixo, como na tela. */
  y: number;
  largura: number;
  /** Ponto seguro: depois de uma queda, ela volta para o último em que pisou. */
  seguro?: boolean;
  chegada?: boolean;
}

/** Fase da gata. As plataformas ficam na ordem do caminho. */
export interface FaseGata {
  mundo: { largura: number; altura: number };
  /** Altura da espuma: encostar nela é cair. */
  espuma: number;
  plataformas: Plataforma[];
}

export type EventoGata =
  | { tipo: 'pulou' | 'pousou' | 'caiu' | 'voltou' | 'chegou' }
  | { tipo: 'seguro'; indice: number }
  | { tipo: 'ajudou'; bolha: Plataforma };

/** Confere os dados do JSON antes de usar. */
export function lerFaseGata(dados: FaseGata): FaseGata {
  const { mundo, espuma, plataformas } = dados;
  plataformas.forEach(({ desenho, x, y, largura }, i) => {
    const dentro = x >= 0 && x + largura <= mundo.largura && y > 0 && y < espuma;
    if (!dentro || largura <= 0) throw new Error(`Plataforma ${i} (${desenho}) fora do mundo`);
  });
  if (espuma > mundo.altura) throw new Error('A espuma está fora do mundo');
  if (!plataformas[0]?.seguro) throw new Error('A primeira plataforma precisa ser um ponto seguro');
  if (plataformas.findIndex((p) => p.chegada) !== plataformas.length - 1) {
    throw new Error('A chegada precisa ser a última plataforma, e só ela');
  }
  return dados;
}

/** Bolha firme que cobre o vão entre duas plataformas, a meia altura entre elas. */
export function bolhaDoVao(a: Plataforma, b: Plataforma): Plataforma {
  const [esquerda, direita] = a.x <= b.x ? [a, b] : [b, a];
  const inicio = esquerda.x + esquerda.largura;
  const largura = Math.max(A.larguraBolha, direita.x - inicio);
  return { desenho: 'bolha', x: (inicio + direita.x - largura) / 2, y: (a.y + b.y) / 2, largura };
}

/** Regras da gata: anda, pula e, quando cai, uma bolha a leva ao último ponto seguro. */
export class Gata {
  x = 0;
  /** Altura das patas. */
  y = 0;
  /** -1 esquerda, 0 parada, 1 direita. */
  direcao: -1 | 0 | 1 = 0;
  /** Lado para onde ela olha. */
  lado: -1 | 1 = 1;
  /** Bolhas firmes que apareceram para ajudar. */
  readonly bolhas: Plataforma[] = [];
  private readonly seguros: Plataforma[];
  private seguroAtual: number;
  private quedasNoTrecho = 0;
  private readonly vaosComBolha = new Set<number>();
  /** Última plataforma do caminho em que ela pisou. Diz em qual vão ela caiu. */
  private ultima: number;
  private velocidade = 0;
  private descida = 0;
  private pisando = true;
  private pedidoMs = 0;
  private foraDaBordaMs = 0;
  private quedaMs = 0;
  private queda = { x: 0, y: 0 };
  private anterior = { x: 0, y: 0 };
  private restoMs = 0;
  private chegou = false;

  constructor(
    private readonly fase: FaseGata,
    seguro = 0,
  ) {
    this.seguros = fase.plataformas.filter((p) => p.seguro);
    this.seguroAtual = this.seguros[seguro] ? seguro : 0;
    this.ultima = fase.plataformas.indexOf(this.pontoSeguro);
    this.irParaSeguro();
  }

  get noAr(): boolean {
    return !this.pisando;
  }

  get andando(): boolean {
    return this.pisando && Math.abs(this.velocidade) > 20;
  }

  /** `espuma`: acabou de cair. `bolha`: está sendo levada de volta. */
  get estado(): 'solta' | 'espuma' | 'bolha' {
    if (this.quedaMs <= 0) return 'solta';
    return this.quedaMs > A.bolhaMs ? 'espuma' : 'bolha';
  }

  /** Posição entre dois passos da regra, para o movimento ficar liso em qualquer tela. */
  get desenhada(): { x: number; y: number } {
    const parte = this.restoMs / PASSO_MS;
    return {
      x: this.anterior.x + (this.x - this.anterior.x) * parte,
      y: this.anterior.y + (this.y - this.anterior.y) * parte,
    };
  }

  /** O pedido vale por um instante, então tocar um pouco antes de pousar também pula. */
  pular(): void {
    if (this.estado === 'solta') this.pedidoMs = A.toqueAdiantadoMs;
  }

  atualizar(ms: number): EventoGata[] {
    const eventos: EventoGata[] = [];
    // Uma pausa longa do aparelho não pode virar um salto no percurso.
    this.restoMs += Math.min(ms, 100);
    // A folga evita que o arredondamento atrase um passo.
    while (this.restoMs >= PASSO_MS - 1e-6) {
      this.restoMs = Math.max(0, this.restoMs - PASSO_MS);
      this.anterior = { x: this.x, y: this.y };
      if (this.quedaMs > 0) this.voltarNaBolha(eventos);
      else this.andar(eventos);
    }
    return eventos;
  }

  private get pontoSeguro(): Plataforma {
    return this.seguros[this.seguroAtual]!;
  }

  private andar(eventos: EventoGata[]): void {
    const alvo = this.direcao * A.velocidade;
    const muda = A.aceleracao * PASSO_S;
    this.velocidade += Math.max(-muda, Math.min(muda, alvo - this.velocidade));
    if (this.direcao !== 0) this.lado = this.direcao;
    const { largura } = this.fase.mundo;
    this.x = Math.max(A.meiaLargura, Math.min(largura - A.meiaLargura, this.x + this.velocidade * PASSO_S));

    if (this.pisando) {
      const sob = this.apoio(this.y, this.y);
      // Entre móveis encostados ela passa andando, sem pousar.
      if (sob) this.registrar(sob, eventos);
      else {
        this.pisando = false;
        this.foraDaBordaMs = A.foraDaBordaMs;
      }
    }
    if (this.pedidoMs > 0) {
      if (this.pisando || this.foraDaBordaMs > 0) {
        this.pisando = false;
        this.pedidoMs = 0;
        this.foraDaBordaMs = 0;
        this.descida = -IMPULSO;
        eventos.push({ tipo: 'pulou' });
      } else {
        this.pedidoMs -= PASSO_MS;
      }
    }
    if (this.pisando) return;

    this.foraDaBordaMs -= PASSO_MS;
    const antes = this.y;
    this.y += this.descida * PASSO_S + (GRAVIDADE * PASSO_S ** 2) / 2;
    this.descida += GRAVIDADE * PASSO_S;
    // Só pousa descendo: por baixo, ela atravessa o móvel e não bate a cabeça.
    const apoio = this.y >= antes ? this.apoio(antes, this.y) : undefined;
    if (apoio) this.pousar(apoio, eventos);
    else if (this.y >= this.fase.espuma) this.cair(eventos);
  }

  /** Plataforma sob as patas entre duas alturas. A mais alta ganha. */
  private apoio(de: number, ate: number): Plataforma | undefined {
    return [...this.fase.plataformas, ...this.bolhas]
      .filter((p) => p.y >= de - 0.01 && p.y <= ate + 0.01)
      .filter((p) => this.x >= p.x - A.folgaBorda && this.x <= p.x + p.largura + A.folgaBorda)
      .sort((a, b) => a.y - b.y)[0];
  }

  private pousar(plataforma: Plataforma, eventos: EventoGata[]): void {
    this.y = plataforma.y;
    this.descida = 0;
    this.pisando = true;
    eventos.push({ tipo: 'pousou' });
    this.registrar(plataforma, eventos);
  }

  /** Guarda onde ela pisou e avisa quando é um ponto seguro novo ou a chegada. */
  private registrar(plataforma: Plataforma, eventos: EventoGata[]): void {
    const indice = this.fase.plataformas.indexOf(plataforma);
    if (indice !== -1) this.ultima = indice;
    const seguro = this.seguros.indexOf(plataforma);
    if (seguro > this.seguroAtual) {
      this.seguroAtual = seguro;
      this.quedasNoTrecho = 0;
      eventos.push({ tipo: 'seguro', indice: seguro });
    }
    if (plataforma.chegada && !this.chegou) {
      this.chegou = true;
      eventos.push({ tipo: 'chegou' });
    }
  }

  private cair(eventos: EventoGata[]): void {
    this.y = this.fase.espuma;
    this.velocidade = 0;
    this.pedidoMs = 0;
    this.foraDaBordaMs = 0;
    this.queda = { x: this.x, y: this.y };
    this.quedaMs = A.espumaMs + A.bolhaMs;
    this.quedasNoTrecho++;
    eventos.push({ tipo: 'caiu' });
    const de = this.fase.plataformas[this.ultima];
    const ate = this.fase.plataformas[this.ultima + 1];
    if (this.quedasNoTrecho < A.quedasParaAjudar || !de || !ate || this.vaosComBolha.has(this.ultima)) return;
    this.vaosComBolha.add(this.ultima);
    const bolha = bolhaDoVao(de, ate);
    this.bolhas.push(bolha);
    eventos.push({ tipo: 'ajudou', bolha });
  }

  private voltarNaBolha(eventos: EventoGata[]): void {
    this.quedaMs -= PASSO_MS;
    if (this.quedaMs <= 0) {
      this.quedaMs = 0;
      this.irParaSeguro();
      eventos.push({ tipo: 'voltou' });
      return;
    }
    if (this.estado === 'espuma') return;
    const t = 1 - this.quedaMs / A.bolhaMs;
    const suave = t * t * (3 - 2 * t);
    const { x, y, largura } = this.pontoSeguro;
    this.x = this.queda.x + (x + largura / 2 - this.queda.x) * suave;
    this.y = this.queda.y + (y - this.queda.y) * suave - Math.sin(Math.PI * t) * A.alturaBolha;
  }

  private irParaSeguro(): void {
    const { x, y, largura } = this.pontoSeguro;
    this.x = x + largura / 2;
    this.y = y;
    this.anterior = { x: this.x, y: this.y };
    this.ultima = this.fase.plataformas.indexOf(this.pontoSeguro);
    this.velocidade = 0;
    this.descida = 0;
    this.pisando = true;
    this.lado = 1;
  }
}
