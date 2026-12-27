import ajustes from '../data/ajustes.json';

const A = ajustes.peixe;
const CICLO_MS = A.baiacu.murchoMs + A.baiacu.avisoMs + A.baiacu.cheioMs;
const PASSO_MS = 1000 / 120;
const PASSO_S = PASSO_MS / 1000;

export interface Ponto {
  x: number;
  y: number;
}

/**
 * Fase do peixinho, desenhada com letras. Cada letra é um quadrado:
 * `#` pedra · `.` água · `o` pérola · `1` a `9` anêmonas na ordem do caminho (a última é a chegada) ·
 * `>` `<` `^` `v` correnteza · `B` canto de cima de um baiacu, que fica no meio de 2 × 2 quadrados ·
 * `J` e `j` começo e fim do passeio de uma água-viva, na mesma coluna.
 */
export interface DadosPeixe {
  celula: number;
  mapa: string[];
}

export type Perigo = { tipo: 'baiacu' } & Ponto | ({ tipo: 'agua-viva'; ate: number } & Ponto);

export interface FasePeixe {
  celula: number;
  mapa: string[];
  largura: number;
  altura: number;
  anemonas: Ponto[];
  perolas: Ponto[];
  perigos: Perigo[];
}

export type EventoPeixe =
  | { tipo: 'glub' | 'voltou' | 'chegou' }
  | { tipo: 'abrigou'; indice: number }
  | { tipo: 'perola'; indice: number; seguidas: number }
  | { tipo: 'ajudou'; perigo: number };

const CORRENTEZAS: Record<string, Ponto> = {
  '>': { x: 1, y: 0 },
  '<': { x: -1, y: 0 },
  '^': { x: 0, y: -1 },
  v: { x: 0, y: 1 },
};

/** Confere o mapa e separa o que há nele. */
export function lerFasePeixe({ celula, mapa }: DadosPeixe): FasePeixe {
  const colunas = mapa[0]?.length ?? 0;
  const anemonas: Ponto[] = [];
  const perolas: Ponto[] = [];
  const perigos: Perigo[] = [];
  mapa.forEach((linha, l) => {
    if (linha.length !== colunas) throw new Error(`Linha ${l} com tamanho diferente`);
    [...linha].forEach((letra, c) => {
      const onde = `linha ${l}, coluna ${c}`;
      const borda = l === 0 || c === 0 || l === mapa.length - 1 || c === colunas - 1;
      if (borda && letra !== '#') throw new Error(`Borda aberta: ${onde}`);
      const meio = { x: (c + 0.5) * celula, y: (l + 0.5) * celula };
      if (/[1-9]/.test(letra)) anemonas[Number(letra) - 1] = meio;
      else if (letra === 'o') perolas.push(meio);
      else if (letra === 'B') perigos.push({ tipo: 'baiacu', x: (c + 1) * celula, y: (l + 1) * celula });
      else if (letra === 'J') {
        const fim = mapa.findIndex((outra, i) => i > l && outra[c] === 'j');
        if (fim === -1) throw new Error(`Água-viva sem fim: ${onde}`);
        perigos.push({ tipo: 'agua-viva', ...meio, ate: (fim + 0.5) * celula });
      } else if (!'#.j'.includes(letra) && !CORRENTEZAS[letra]) throw new Error(`Letra desconhecida: ${onde}`);
    });
  });
  if (anemonas.length < 2 || anemonas.includes(undefined as never)) throw new Error('Faltam anêmonas');
  return { celula, mapa, largura: colunas * celula, altura: mapa.length * celula, anemonas, perolas, perigos };
}

/** Regras do peixinho: nada para onde a jogadora aponta. Pedra só segura; baiacu cheio e água-viva fazem glub. */
export class Peixe {
  x = 0;
  y = 0;
  /** Para onde ela aponta, com força de 0 a 1. */
  direcao: Ponto = { x: 0, y: 0 };
  estado: 'nadando' | 'glub' | 'bolha' = 'nadando';
  chegou = false;
  readonly pegas = new Set<number>();
  readonly dormindo = new Set<number>();
  private anemona: number;
  private toquesNoTrecho = 0;
  private seguidas = 0;
  private velocidade: Ponto = { x: 0, y: 0 };
  private corrente: Ponto = { x: 0, y: 0 };
  /** Relógio dos baiacus e das águas-vivas. */
  private agoraMs = 0;
  private tempoMs = 0;
  private saida: Ponto = { x: 0, y: 0 };
  private anterior: Ponto = { x: 0, y: 0 };
  private restoMs = 0;

  constructor(
    private readonly fase: FasePeixe,
    anemona = 0,
  ) {
    this.anemona = fase.anemonas[anemona] ? anemona : 0;
    this.irParaAnemona();
  }

  /** Posição entre dois passos da regra, para o movimento ficar liso em qualquer tela. */
  get desenhado(): Ponto {
    const parte = this.restoMs / PASSO_MS;
    return {
      x: this.anterior.x + (this.x - this.anterior.x) * parte,
      y: this.anterior.y + (this.y - this.anterior.y) * parte,
    };
  }

  /** Como está um baiacu agora. `faltaMs` é o tempo até ele mudar. */
  baiacu(indice: number): { estado: 'murcho' | 'aviso' | 'cheio' | 'dorme'; raio: number; faltaMs: number } {
    const { murchoMs, avisoMs, incharMs, raioMurcho, raioCheio } = A.baiacu;
    if (this.dormindo.has(indice)) return { estado: 'dorme', raio: raioMurcho, faltaMs: Infinity };
    // Cada um começa em um momento, para não incharem todos juntos.
    const t = (this.agoraMs + indice * 1300) % CICLO_MS;
    if (t < murchoMs) return { estado: 'murcho', raio: raioMurcho, faltaMs: murchoMs - t };
    if (t < murchoMs + avisoMs) return { estado: 'aviso', raio: raioMurcho, faltaMs: murchoMs + avisoMs - t };
    const inchado = Math.min(1, (t - murchoMs - avisoMs) / incharMs);
    return { estado: 'cheio', raio: raioMurcho + (raioCheio - raioMurcho) * inchado, faltaMs: CICLO_MS - t };
  }

  /** Onde está um perigo agora. A água-viva sobe e desce; dormindo, fica encostada no alto. */
  lugarDe(indice: number): Ponto {
    const perigo = this.fase.perigos[indice]!;
    if (perigo.tipo === 'baiacu' || this.dormindo.has(indice)) return perigo;
    const meiaVoltaMs = ((perigo.ate - perigo.y) / A.aguaViva.velocidade) * 1000;
    const t = (1 - Math.cos((this.agoraMs / meiaVoltaMs) * Math.PI)) / 2;
    return { x: perigo.x, y: perigo.y + (perigo.ate - perigo.y) * t };
  }

  atualizar(ms: number): EventoPeixe[] {
    const eventos: EventoPeixe[] = [];
    // Uma pausa longa do aparelho não pode virar um salto no percurso.
    this.restoMs += Math.min(ms, 100);
    // A folga evita que o arredondamento atrase um passo.
    while (this.restoMs >= PASSO_MS - 1e-6) {
      this.restoMs = Math.max(0, this.restoMs - PASSO_MS);
      this.anterior = { x: this.x, y: this.y };
      this.agoraMs += PASSO_MS;
      if (this.estado === 'nadando') this.nadar(eventos);
      else this.voltar(eventos);
    }
    return eventos;
  }

  private nadar(eventos: EventoPeixe[]): void {
    const alvo = this.chegou ? { x: 0, y: 0 } : this.direcao;
    aproximar(this.velocidade, { x: alvo.x * A.velocidade, y: alvo.y * A.velocidade }, A.respostaMs);
    const { celula, mapa } = this.fase;
    const agua = CORRENTEZAS[mapa[Math.floor(this.y / celula)]?.[Math.floor(this.x / celula)] ?? ''] ?? { x: 0, y: 0 };
    aproximar(this.corrente, { x: agua.x * A.correnteza, y: agua.y * A.correnteza }, A.correntezaMs);
    this.x += (this.velocidade.x + this.corrente.x) * PASSO_S;
    this.y += (this.velocidade.y + this.corrente.y) * PASSO_S;
    this.sairDasPedras();
    if (this.chegou) return;

    this.fase.perolas.forEach((perola, indice) => {
      if (this.pegas.has(indice) || this.distancia(perola) > A.raioPerola) return;
      this.pegas.add(indice);
      this.seguidas++;
      eventos.push({ tipo: 'perola', indice, seguidas: this.seguidas });
    });
    const perigo = this.fase.perigos.findIndex((_, i) => this.encosta(i));
    if (perigo !== -1) this.engolirAgua(perigo, eventos);
    else this.procurarAbrigo(eventos);
  }

  /** Empurra o círculo do corpo para fora dos quadrados de pedra em volta. */
  private sairDasPedras(): void {
    const { celula, mapa } = this.fase;
    const coluna = Math.floor(this.x / celula);
    const linha = Math.floor(this.y / celula);
    // Primeiro os quatro lados: assim ele desliza pela parede sem enroscar nas quinas.
    for (const [c, l] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      if (mapa[linha + l]?.[coluna + c] !== '#') continue;
      const esquerda = (coluna + c) * celula;
      const alto = (linha + l) * celula;
      const dx = this.x - Math.max(esquerda, Math.min(this.x, esquerda + celula));
      const dy = this.y - Math.max(alto, Math.min(this.y, alto + celula));
      const distancia = Math.hypot(dx, dy);
      if (distancia >= A.raio || distancia === 0) continue;
      this.x += (dx / distancia) * (A.raio - distancia);
      this.y += (dy / distancia) * (A.raio - distancia);
    }
  }

  private encosta(indice: number): boolean {
    if (this.dormindo.has(indice)) return false;
    if (this.fase.perigos[indice]!.tipo === 'agua-viva') {
      return this.distancia(this.lugarDe(indice)) < A.aguaViva.raio + A.raio;
    }
    // Murcho, ele é manso: dá para passar encostando.
    const { estado, raio } = this.baiacu(indice);
    return estado === 'cheio' && this.distancia(this.lugarDe(indice)) < raio + A.raio;
  }

  private engolirAgua(perigo: number, eventos: EventoPeixe[]): void {
    this.comecar('glub');
    this.seguidas = 0;
    this.toquesNoTrecho++;
    eventos.push({ tipo: 'glub' });
    if (this.toquesNoTrecho < A.toquesParaAjudar) return;
    this.dormindo.add(perigo);
    eventos.push({ tipo: 'ajudou', perigo });
  }

  private procurarAbrigo(eventos: EventoPeixe[]): void {
    const nova = this.fase.anemonas.findIndex((a, i) => i > this.anemona && this.passaPor(a));
    if (nova === -1) return;
    this.anemona = nova;
    this.toquesNoTrecho = 0;
    eventos.push({ tipo: 'abrigou', indice: nova });
    if (nova < this.fase.anemonas.length - 1) return;
    this.chegou = true;
    eventos.push({ tipo: 'chegou' });
  }

  /** Basta passar por cima, em qualquer altura, desde que não haja pedra entre os dois. */
  private passaPor({ x, y }: Ponto): boolean {
    if (Math.abs(x - this.x) > A.raioAnemona) return false;
    const { celula, mapa } = this.fase;
    const partes = Math.ceil(this.distancia({ x, y }) / (celula / 4));
    for (let i = 1; i < partes; i++) {
      const [px, py] = [this.x + ((x - this.x) * i) / partes, this.y + ((y - this.y) * i) / partes];
      if (mapa[Math.floor(py / celula)]?.[Math.floor(px / celula)] === '#') return false;
    }
    return true;
  }

  private voltar(eventos: EventoPeixe[]): void {
    this.tempoMs += PASSO_MS;
    if (this.estado === 'glub') {
      if (this.tempoMs >= A.glubMs) this.comecar('bolha');
      return;
    }
    const t = Math.min(1, this.tempoMs / A.bolhaMs);
    const suave = t * t * (3 - 2 * t);
    const { x, y } = this.fase.anemonas[this.anemona]!;
    this.x = this.saida.x + (x - this.saida.x) * suave;
    this.y = this.saida.y + (y - this.saida.y) * suave;
    if (t < 1) return;
    this.irParaAnemona();
    eventos.push({ tipo: 'voltou' });
  }

  private distancia({ x, y }: Ponto): number {
    return Math.hypot(x - this.x, y - this.y);
  }

  private comecar(estado: Peixe['estado']): void {
    this.estado = estado;
    this.tempoMs = 0;
    this.saida = { x: this.x, y: this.y };
  }

  private irParaAnemona(): void {
    const { x, y } = this.fase.anemonas[this.anemona]!;
    this.x = x;
    this.y = y;
    this.anterior = { x, y };
    this.velocidade = { x: 0, y: 0 };
    this.corrente = { x: 0, y: 0 };
    this.estado = 'nadando';
  }
}

/** Leva um valor até o outro aos poucos, sempre no mesmo ritmo. */
function aproximar(valor: Ponto, alvo: Ponto, ms: number): void {
  const parte = 1 - Math.exp(-PASSO_MS / ms);
  valor.x += (alvo.x - valor.x) * parte;
  valor.y += (alvo.y - valor.y) * parte;
}
