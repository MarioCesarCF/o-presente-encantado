import ajustes from '../../data/ajustes.json';

const A = ajustes.feiticos.dificuldade;

/** Dá mais tempo a quem erra e volta aos poucos. Vale para a aula e para o duelo. */
export class Dificuldade {
  /** 0: normal. 1: mais tempo. 2: sem limite e com linha-guia. */
  nivel = 0;
  private erros = 0;
  private acertos = 0;

  /** Tempo para desenhar, ou null quando não há limite. */
  get tempoMs(): number | null {
    return A.temposMs[this.nivel] ?? null;
  }

  get comGuia(): boolean {
    return this.nivel === A.temposMs.length;
  }

  acertar(): void {
    this.erros = 0;
    this.acertos++;
    if (this.acertos < A.acertosParaVoltar) return;
    this.acertos = 0;
    this.nivel = Math.max(0, this.nivel - 1);
  }

  errar(): void {
    this.acertos = 0;
    this.erros++;
    const alcancado = A.errosParaAjudar.filter((n) => this.erros >= n).length;
    this.nivel = Math.max(this.nivel, alcancado);
  }
}
