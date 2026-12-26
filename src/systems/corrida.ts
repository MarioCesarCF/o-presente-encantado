import ajustes from '../data/ajustes.json';

/** Tamanho de cada obstáculo, em pixels na base de 1280 × 720. */
export const OBSTACULOS = {
  balde: { largura: 76, altura: 72 },
  livros: { largura: 86, altura: 80 },
} as const;
export type TipoObstaculo = keyof typeof OBSTACULOS;

export interface Percurso {
  obstaculos: { tipo: TipoObstaculo; x: number }[];
  chegada: number;
}

export type EventoCorrida = { tipo: 'pulou' | 'ensinou' | 'chegou' } | { tipo: 'tropecou'; obstaculo: number };

/** Confere os dados do JSON e devolve com os tipos certos. */
export function lerPercurso(dados: { obstaculos: { tipo: string; x: number }[]; chegada: number }): Percurso {
  return {
    chegada: dados.chegada,
    obstaculos: dados.obstaculos.map(({ tipo, x }) => {
      if (!(tipo in OBSTACULOS)) throw new Error(`Obstáculo desconhecido: "${tipo}"`);
      return { tipo: tipo as TipoObstaculo, x };
    }),
  };
}

const A = ajustes.corrida;
const PASSO_MS = 1000 / 120;
const DURACAO_S = A.duracaoPuloMs / 1000;
const GRAVIDADE = (8 * A.alturaPulo) / DURACAO_S ** 2;
const IMPULSO = (GRAVIDADE * DURACAO_S) / 2;

/** Regras da corrida: ela corre sozinha, um toque pula e tropeçar só atrasa um pouco. */
export class Corrida {
  x = 0;
  /** Distância até o chão. */
  altura = 0;
  /** Parada no primeiro obstáculo, esperando o primeiro toque. */
  ensinando = false;
  private subida = 0;
  private tropecoMs = 0;
  private pedidoMs = 0;
  private proximo = 0;
  private aprendeu = false;
  private chegou = false;

  constructor(private readonly percurso: Percurso) {}

  get noAr(): boolean {
    return this.altura > 0;
  }

  get tropecando(): boolean {
    return this.tropecoMs > 0;
  }

  /** O toque vale por um instante, então tocar um pouco antes de cair também pula. */
  tocar(): void {
    this.pedidoMs = A.toqueAdiantadoMs;
  }

  atualizar(ms: number): EventoCorrida[] {
    const eventos: EventoCorrida[] = [];
    // Uma pausa longa do aparelho não pode virar um salto no percurso.
    for (let resta = Math.min(ms, 100); resta > 0; resta -= PASSO_MS) this.andar(Math.min(resta, PASSO_MS), eventos);
    return eventos;
  }

  private andar(ms: number, eventos: EventoCorrida[]): void {
    if (this.pedidoMs > 0) {
      if (!this.noAr) {
        this.subida = IMPULSO;
        this.pedidoMs = 0;
        // O pulo do ensino sempre passa, mesmo que ela tenha parado perto demais.
        if (this.ensinando) this.proximo++;
        this.ensinando = false;
        eventos.push({ tipo: 'pulou' });
      } else {
        this.pedidoMs -= ms;
      }
    }
    if (this.ensinando) return;

    const s = ms / 1000;
    this.x += (this.tropecando ? A.velocidadeTropeco : A.velocidade) * s;
    this.tropecoMs = Math.max(0, this.tropecoMs - ms);
    this.altura = Math.max(0, this.altura + this.subida * s);
    this.subida = this.altura > 0 ? this.subida - GRAVIDADE * s : 0;
    this.conferirObstaculo(eventos);
    if (!this.chegou && this.x >= this.percurso.chegada) {
      this.chegou = true;
      eventos.push({ tipo: 'chegou' });
    }
  }

  private conferirObstaculo(eventos: EventoCorrida[]): void {
    const obstaculo = this.percurso.obstaculos[this.proximo];
    if (!obstaculo) return;
    const { largura, altura } = OBSTACULOS[obstaculo.tipo];
    const alcance = largura / 2 + A.meiaLarguraHeroina;
    if (!this.aprendeu && !this.noAr && this.x >= obstaculo.x - alcance - A.distanciaEnsino) {
      this.aprendeu = true;
      this.ensinando = true;
      eventos.push({ tipo: 'ensinou' });
    } else if (this.x > obstaculo.x + alcance) {
      this.aprendeu = true; // pulou sozinha, não precisa da explicação
      this.proximo++;
    } else if (this.x >= obstaculo.x - alcance && this.altura < altura - A.folgaAltura) {
      eventos.push({ tipo: 'tropecou', obstaculo: this.proximo });
      this.tropecoMs = A.tropecoMs;
      this.proximo++;
    }
  }
}
