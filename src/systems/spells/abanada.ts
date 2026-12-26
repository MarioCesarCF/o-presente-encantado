import ajustes from '../../data/ajustes.json';
import type { Ponto } from './reconhecedor';

export interface Abanada {
  /** 1 na primeira, 2 na seguinte... Volta a 1 depois de uma pausa ou de levantar o dedo. */
  numero: number;
  /** De 0 (devagarinho) a 1 (com toda a força). */
  forca: number;
  /** Para onde o leque empurrou o ar, com tamanho 1. */
  direcao: Ponto;
}

const A = ajustes.feiticos.abanada;

/** Percebe cada ida e volta enquanto o dedo ainda se move. */
export class ContadorAbanadas {
  private comeco: (Ponto & { ms: number }) | null = null;
  /** Ponto mais longe do começo nesta passada. */
  private longe = { x: 0, y: 0, ms: 0, distancia: 0, caminho: 0 };
  private ultimo: Ponto = { x: 0, y: 0 };
  private caminho = 0;
  private numero = 0;
  private ultimaMs = 0;

  /** O dedo encostou de novo. */
  recomecar(): void {
    this.comeco = null;
    this.numero = 0;
  }

  /** Devolve a abanada no instante em que o dedo começa a voltar. */
  mover({ x, y }: Ponto, ms: number): Abanada | null {
    if (!this.comeco) {
      this.passarDe({ x, y }, ms);
      return null;
    }
    this.caminho += Math.hypot(x - this.ultimo.x, y - this.ultimo.y);
    this.ultimo = { x, y };
    const { comeco, longe } = this;
    const distancia = Math.hypot(x - comeco.x, y - comeco.y);
    if (distancia >= longe.distancia) {
      this.longe = { x, y, ms, distancia, caminho: this.caminho };
      return null;
    }
    const volta = Math.hypot(x - longe.x, y - longe.y);
    if (volta < A.retorno) return null;

    // O dedo voltou: a passada foi do começo até o ponto mais longe.
    const duracao = Math.max(longe.ms - comeco.ms, 1);
    const reta = longe.caminho <= longe.distancia * A.curvaMaxima; // quem dá a volta em círculo não abana
    const direcao = { x: (longe.x - comeco.x) / longe.distancia, y: (longe.y - comeco.y) / longe.distancia };
    // O leque volta quase pelo mesmo caminho; na ponta do triângulo o dedo só vira.
    const oposto = -(direcao.x * (x - longe.x) + direcao.y * (y - longe.y)) / volta;
    const valeu = longe.distancia >= A.passadaMinima && reta && oposto >= A.voltaOposta;
    this.passarDe(longe, longe.ms);
    this.continuarAte({ x, y }, ms);
    if (!valeu) return null;

    if (ms - this.ultimaMs > A.pausaMaximaMs) this.numero = 0;
    this.ultimaMs = ms;
    this.numero++;
    const velocidade = longe.distancia / duracao;
    const forca = (velocidade - A.velocidadeFraca) / (A.velocidadeForte - A.velocidadeFraca);
    return { numero: this.numero, forca: Math.min(1, Math.max(0, forca)), direcao };
  }

  private passarDe({ x, y }: Ponto, ms: number): void {
    this.comeco = { x, y, ms };
    this.longe = { x, y, ms, distancia: 0, caminho: 0 };
    this.ultimo = { x, y };
    this.caminho = 0;
  }

  private continuarAte({ x, y }: Ponto, ms: number): void {
    const distancia = Math.hypot(x - this.ultimo.x, y - this.ultimo.y);
    this.ultimo = { x, y };
    this.caminho = distancia;
    this.longe = { x, y, ms, distancia, caminho: distancia };
  }
}
