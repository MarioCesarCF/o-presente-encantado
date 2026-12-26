import type Phaser from 'phaser';
import { CORES } from './tema';

const ALTURA = 92;

/** Vela que encurta com o tempo. */
export class VelaTempo {
  private readonly tudo: Phaser.GameObjects.Container;
  private readonly cera: Phaser.GameObjects.Graphics;
  private readonly chama: Phaser.GameObjects.Image;

  constructor(cena: Phaser.Scene, x: number, y: number) {
    const fundo = cena.add.graphics();
    fundo.fillStyle(CORES.creme).fillRoundedRect(-46, -80, 92, 172, 28);
    fundo.lineStyle(5, CORES.roxoEscuro).strokeRoundedRect(-46, -80, 92, 172, 28);
    fundo.fillStyle(0xc98a1b).fillRoundedRect(-28, 66, 56, 14, 7);
    this.cera = cena.add.graphics();
    this.chama = cena.add.image(0, 0, 'chama').setOrigin(0.5, 1).setDisplaySize(27, 36);
    cena.tweens.add({ targets: this.chama, angle: { from: -6, to: 6 }, duration: 220, yoyo: true, repeat: -1 });
    this.tudo = cena.add.container(x, y, [fundo, this.cera, this.chama]).setDepth(8).setVisible(false);
  }

  /** De 1 (inteira) a 0 (acabou). Sem valor, some. */
  mostrar(resta: number | null): void {
    this.tudo.setVisible(resta !== null);
    if (resta === null) return;
    const altura = 8 + ALTURA * Math.max(0, resta);
    this.cera.clear().fillStyle(CORES.rosa).fillRoundedRect(-13, 68 - altura, 26, altura, 4);
    this.cera.lineStyle(4, CORES.roxoEscuro).strokeRoundedRect(-13, 68 - altura, 26, altura, 4);
    this.chama.setY(70 - altura);
  }
}
