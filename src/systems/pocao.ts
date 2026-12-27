import dados from '../data/pocao.json';

export interface PassoReceita {
  ingrediente: string;
  quantidade: number;
}

export const RECEITA: readonly PassoReceita[] = dados.receita;
/** Na ordem em que ficam na mesa, que não é a da receita. */
export const INGREDIENTES: readonly { id: string; nome: string }[] = dados.mesa;

export const imagemDe = (ingrediente: string): string => `ingrediente-${ingrediente}`;

/** Em que ponto a poção está. Só anda para a frente: o ingrediente errado volta para a mesa e nada se perde. */
export class EstadoPocao {
  /** Quantos ingredientes deste passo já entraram. */
  postos = 0;
  private erros = 0;

  constructor(
    public passo = 0,
    private readonly receita: readonly PassoReceita[] = RECEITA,
  ) {}

  get pronta(): boolean {
    return this.passo >= this.receita.length;
  }

  /** O ingrediente de agora, ou null se a poção está pronta. */
  get esperado(): string | null {
    return this.receita[this.passo]?.ingrediente ?? null;
  }

  get comAjuda(): boolean {
    return !this.pronta && this.erros >= dados.errosParaAjudar;
  }

  /** Devolve se o caldeirão aceitou. Ao completar a quantidade, vai para o próximo passo. */
  colocar(ingrediente: string): boolean {
    if (ingrediente !== this.esperado) {
      this.erros++;
      return false;
    }
    this.erros = 0;
    this.postos++;
    if (this.postos >= this.receita[this.passo]!.quantidade) {
      this.passo++;
      this.postos = 0;
    }
    return true;
  }
}
