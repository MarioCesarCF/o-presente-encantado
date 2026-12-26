import type Phaser from 'phaser';

/** Algo que o teclado pode escolher e acionar. */
export interface Escolhivel {
  acionar(): void;
  destacar(ligado: boolean): void;
}

/** Setas ou Tab escolhem um botão; Enter ou espaço acionam. */
export class NavegacaoTeclado {
  private botoes: Escolhivel[] = [];
  private atual = -1;

  constructor(cena: Phaser.Scene) {
    cena.input.keyboard?.on('keydown', (evento: KeyboardEvent) => {
      switch (evento.key) {
        case 'ArrowDown':
        case 'ArrowRight':
          this.mover(1);
          break;
        case 'ArrowUp':
        case 'ArrowLeft':
          this.mover(-1);
          break;
        case 'Tab':
          this.mover(evento.shiftKey ? -1 : 1);
          break;
        case 'Enter':
        case ' ':
          if (!evento.repeat) this.botoes[this.atual]?.acionar();
          break;
        default:
          return;
      }
      evento.preventDefault();
    });
  }

  usar(botoes: Escolhivel[]): void {
    this.botoes[this.atual]?.destacar(false);
    this.botoes = botoes;
    this.atual = -1;
  }

  private mover(passo: number): void {
    if (this.botoes.length === 0) return;
    this.botoes[this.atual]?.destacar(false);
    const total = this.botoes.length;
    this.atual = this.atual === -1 ? (passo > 0 ? 0 : total - 1) : (this.atual + passo + total) % total;
    this.botoes[this.atual]?.destacar(true);
  }
}
