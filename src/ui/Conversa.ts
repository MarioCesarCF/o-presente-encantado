import type Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import type { Fala } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { CaixaFala } from './CaixaFala';
import { aoTocarNaTela } from './toqueNaTela';

/** Caixa de fala que avança com toque ou teclado. Enquanto está escondida, os toques não valem. */
export class Conversa {
  private readonly caixa: CaixaFala;
  private liberadaEm = 0;

  constructor(
    private readonly cena: Phaser.Scene,
    aoAvancar: () => void,
  ) {
    aoTocarNaTela(cena, [' ', 'Enter', 'ArrowRight'], () => {
      // A espera evita que um toque duplo sem querer pule uma fala.
      if (this.caixa.visible && cena.time.now >= this.liberadaEm) aoAvancar();
    });
    this.caixa = new CaixaFala(cena, salvamento.lerNome()).setVisible(false);
  }

  mostrar(fala: Fala): void {
    this.liberadaEm = this.cena.time.now + ajustes.esperaEntreFalasMs;
    this.caixa.mostrar(fala);
    this.caixa.setVisible(true);
  }

  esconder(): void {
    this.caixa.setVisible(false);
  }
}
