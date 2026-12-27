import ajustes from '../data/ajustes.json';

const A = ajustes.coruja;
const PASSO_MS = 1000 / 120;
const PASSO_S = PASSO_MS / 1000;

export interface Ponto {
  x: number;
  y: number;
}

/** Uma ponta da parede: até onde ela chega e com que desenho. */
export interface Ponta {
  y: number;
  desenho: string;
}

/** Parede com uma passagem: fechada do teto até `topo` e de `base` até o chão. */
export interface Parede {
  /** Borda esquerda. */
  x: number;
  largura: number;
  topo?: Ponta;
  base?: Ponta;
}

/** Fase da coruja. Tudo fica na ordem do caminho. */
export interface FaseCoruja {
  largura: number;
  /** Pontos seguros. O primeiro é a partida e o último, a chegada. */
  poleiros: Ponto[];
  paredes: Parede[];
  aneis: Ponto[];
}

export type EventoCoruja =
  | { tipo: 'decolou' | 'bateu' | 'voltou' | 'chegou' }
  | { tipo: 'pousou'; indice: number }
  | { tipo: 'anel'; indice: number; seguidos: number }
  | { tipo: 'ajudou'; parede: number };

/** Confere os dados do JSON antes de usar. */
export function lerFaseCoruja(dados: FaseCoruja): FaseCoruja {
  const { largura, poleiros, paredes, aneis } = dados;
  if (poleiros.length < 2) throw new Error('A fase precisa de um poleiro de partida e um de chegada');
  for (const [nome, lista] of Object.entries({ poleiros, paredes, aneis })) {
    lista.forEach(({ x }, i) => {
      if (x < 0 || x > largura) throw new Error(`${nome} ${i} fora do mundo`);
      if (i > 0 && x <= lista[i - 1]!.x) throw new Error(`${nome} ${i} fora de ordem`);
    });
  }
  paredes.forEach((parede, i) => {
    if (!parede.topo && !parede.base) throw new Error(`Parede ${i} vazia`);
    const naChegada = poleiros.some(
      ({ x }) => parede.x < x + A.raio && parede.x + parede.largura > x - A.distanciaPouso - A.raio,
    );
    if (naChegada) throw new Error(`Parede ${i} em cima de um pouso`);
  });
  return dados;
}

/** Regras da coruja: avança sozinha, sobe enquanto a jogadora segura e plana quando ela solta. */
export class Coruja {
  x = 0;
  /** Altura do meio do corpo. O y cresce para baixo, como na tela. */
  y = 0;
  /** A jogadora está segurando. */
  segurando = false;
  /** Velocidade vertical: positiva desce, negativa sobe. */
  descida = 0;
  estado: 'poleiro' | 'voando' | 'pousando' | 'tonta' | 'bolha' = 'poleiro';
  /** Anéis já pegos. Os do trecho voltam quando ela bate. */
  readonly pegos = new Set<number>();
  private readonly alargadas = new Set<number>();
  private poleiro: number;
  private batidasNoTrecho = 0;
  private seguidos = 0;
  /** Para decolar, é preciso um toque novo: o dedo que já estava na tela não vale. */
  private seguravaAntes = true;
  private tempoMs = 0;
  private saida: Ponto = { x: 0, y: 0 };
  private anterior: Ponto = { x: 0, y: 0 };
  private restoMs = 0;

  constructor(
    private readonly fase: FaseCoruja,
    poleiro = 0,
  ) {
    this.poleiro = fase.poleiros[poleiro] ? poleiro : 0;
    this.irParaPoleiro();
  }

  /** Posição entre dois passos da regra, para o movimento ficar liso em qualquer tela. */
  get desenhada(): Ponto {
    const parte = this.restoMs / PASSO_MS;
    return {
      x: this.anterior.x + (this.x - this.anterior.x) * parte,
      y: this.anterior.y + (this.y - this.anterior.y) * parte,
    };
  }

  get chegou(): boolean {
    return this.estado === 'poleiro' && this.poleiro === this.fase.poleiros.length - 1;
  }

  /** Limites da passagem de uma parede, já contando a ajuda. */
  passagem(indice: number): { topo: number; base: number } {
    const { topo, base } = this.fase.paredes[indice]!;
    const extra = this.alargadas.has(indice) ? A.aberturaExtra : 0;
    return { topo: topo ? topo.y - extra : -Infinity, base: base ? base.y + extra : Infinity };
  }

  atualizar(ms: number): EventoCoruja[] {
    const eventos: EventoCoruja[] = [];
    // Uma pausa longa do aparelho não pode virar um salto no percurso.
    this.restoMs += Math.min(ms, 100);
    // A folga evita que o arredondamento atrase um passo.
    while (this.restoMs >= PASSO_MS - 1e-6) {
      this.restoMs = Math.max(0, this.restoMs - PASSO_MS);
      this.anterior = { x: this.x, y: this.y };
      this.passo(eventos);
      this.seguravaAntes = this.segurando;
    }
    return eventos;
  }

  private passo(eventos: EventoCoruja[]): void {
    if (this.estado === 'poleiro') {
      if (this.chegou || !this.segurando || this.seguravaAntes) return;
      this.estado = 'voando';
      this.descida = -A.impulsoDecolar;
      eventos.push({ tipo: 'decolou' });
      return;
    }
    if (this.estado === 'voando') {
      this.voar(eventos);
      return;
    }
    this.tempoMs += PASSO_MS;
    if (this.estado === 'pousando') this.pousar(eventos);
    else if (this.estado === 'tonta') this.ficarTonta();
    else this.voltarNaBolha(eventos);
  }

  private voar(eventos: EventoCoruja[]): void {
    const muda = (this.segurando ? -A.forcaSubir : A.forcaDescer) * PASSO_S;
    this.descida = Math.max(-A.subidaMaxima, Math.min(A.descidaMaxima, this.descida + muda));
    this.y += this.descida * PASSO_S;
    if (this.y < A.teto || this.y > A.chao) {
      this.y = Math.max(A.teto, Math.min(A.chao, this.y));
      this.descida = 0;
    }
    const antes = this.x;
    this.x += A.velocidade * PASSO_S;

    this.fase.aneis.forEach((anel, indice) => {
      if (anel.x <= antes || anel.x > this.x) return;
      if (Math.abs(anel.y - this.y) > A.raioAnel) {
        this.seguidos = 0;
        return;
      }
      this.pegos.add(indice);
      this.seguidos++;
      eventos.push({ tipo: 'anel', indice, seguidos: this.seguidos });
    });

    const parede = this.fase.paredes.findIndex((_, i) => this.encosta(i));
    if (parede !== -1) {
      this.bater(parede, eventos);
      return;
    }
    if (this.proximo.x - this.x <= A.distanciaPouso) this.comecar('pousando');
  }

  /** O corpo é um círculo: raspar a quina de uma parede não conta como batida. */
  private encosta(indice: number): boolean {
    const { x, largura } = this.fase.paredes[indice]!;
    const { topo, base } = this.passagem(indice);
    const deLado = Math.max(x - this.x, 0, this.x - x - largura);
    const deCima = Math.max(0, Math.min(this.y - topo, base - this.y));
    return Math.hypot(deLado, deCima) < A.raio;
  }

  private bater(parede: number, eventos: EventoCoruja[]): void {
    this.comecar('tonta');
    this.seguidos = 0;
    this.batidasNoTrecho++;
    eventos.push({ tipo: 'bateu' });
    if (this.batidasNoTrecho < A.batidasParaAjudar || this.alargadas.has(parede)) return;
    this.alargadas.add(parede);
    eventos.push({ tipo: 'ajudou', parede });
  }

  private pousar(eventos: EventoCoruja[]): void {
    const t = Math.min(1, this.tempoMs / A.pousoMs);
    const { x, y } = this.proximo;
    // Começa na velocidade do voo e freia até parar.
    this.x = this.saida.x + (x - this.saida.x) * (1 - (1 - t) ** 2);
    this.y = this.saida.y + (y - this.saida.y) * suave(t);
    if (t < 1) return;
    this.poleiro++;
    this.batidasNoTrecho = 0;
    this.irParaPoleiro();
    eventos.push({ tipo: 'pousou', indice: this.poleiro });
    if (this.chegou) eventos.push({ tipo: 'chegou' });
  }

  /** Quica para trás e escorrega um pouco. */
  private ficarTonta(): void {
    const t = Math.min(1, this.tempoMs / A.tontaMs);
    this.x = this.saida.x - A.recuo * (1 - (1 - t) ** 2);
    this.y = Math.min(A.chao, this.saida.y + A.recuo * t * t);
    if (t >= 1) this.comecar('bolha');
  }

  private voltarNaBolha(eventos: EventoCoruja[]): void {
    const t = Math.min(1, this.tempoMs / A.bolhaMs);
    const { x, y } = this.fase.poleiros[this.poleiro]!;
    this.x = this.saida.x + (x - this.saida.x) * suave(t);
    this.y = this.saida.y + (y - this.saida.y) * suave(t);
    if (t < 1) return;
    this.irParaPoleiro();
    for (const indice of this.pegos) if (this.fase.aneis[indice]!.x > x) this.pegos.delete(indice);
    eventos.push({ tipo: 'voltou' });
  }

  private get proximo(): Ponto {
    return this.fase.poleiros[this.poleiro + 1]!;
  }

  private comecar(estado: Coruja['estado']): void {
    this.estado = estado;
    this.tempoMs = 0;
    this.saida = { x: this.x, y: this.y };
  }

  private irParaPoleiro(): void {
    const { x, y } = this.fase.poleiros[this.poleiro]!;
    this.x = x;
    this.y = y;
    this.anterior = { x, y };
    this.descida = 0;
    this.estado = 'poleiro';
  }
}

function suave(t: number): number {
  return t * t * (3 - 2 * t);
}
