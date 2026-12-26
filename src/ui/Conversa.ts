import type Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import type { Fala } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { CaixaFala } from './CaixaFala';
import { aoTocarNaTela } from './toqueNaTela';

/** Caixa de fala que avança com toque ou teclado. Escondida, deixa os toques passarem para a cena. */
export class Conversa {
  private readonly caixa: CaixaFala;
  private readonly zona: Phaser.GameObjects.Zone;
  private liberadaEm = 0;
  private fila: Fala[] = [];
  private aoTerminar: (() => void) | null = null;
  /** Chamado a cada fala mostrada, para a cena acompanhar a conversa. */
  aoMostrar: ((fala: Fala) => void) | null = null;

  /** Com `aoAvancar`, a cena decide o que vem depois de cada fala. Sem ele, use `dizer`. */
  constructor(
    private readonly cena: Phaser.Scene,
    aoAvancar?: () => void,
  ) {
    this.zona = aoTocarNaTela(cena, [' ', 'Enter', 'ArrowRight'], () => {
      // A espera evita que um toque duplo sem querer pule uma fala.
      if (!this.caixa.visible || cena.time.now < this.liberadaEm) return;
      if (aoAvancar) aoAvancar();
      else this.proxima();
    });
    this.caixa = new CaixaFala(cena, salvamento.lerPartida().nome).setDepth(10);
    this.esconder();
  }

  /** Mostra as falas em ordem, esconde a caixa e chama `aoTerminar`. */
  dizer(falas: Fala[], aoTerminar?: () => void): void {
    this.fila = [...falas];
    this.aoTerminar = aoTerminar ?? null;
    this.proxima();
  }

  mostrar(fala: Fala): void {
    this.liberadaEm = this.cena.time.now + ajustes.esperaEntreFalasMs;
    this.caixa.mostrar(fala);
    this.caixa.setVisible(true);
    this.zona.setInteractive();
    this.aoMostrar?.(fala);
  }

  esconder(): void {
    this.caixa.setVisible(false);
    this.zona.disableInteractive();
  }

  private proxima(): void {
    const fala = this.fila.shift();
    if (fala) {
      this.mostrar(fala);
      return;
    }
    this.esconder();
    const terminar = this.aoTerminar;
    this.aoTerminar = null;
    terminar?.();
  }
}
