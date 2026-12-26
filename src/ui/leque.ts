import Phaser from 'phaser';
import type { Ponto } from '../systems/spells/reconhecedor';

const LARGURA = 330;
const ALTURA = 227;

/** O leque dourado na ponta do dedo: fechado até a primeira abanada, depois inclina com o movimento. */
export class Leque {
  private readonly imagem: Phaser.GameObjects.Image;
  private alvo = 0;
  private aberto = false;
  private antesX = 0;

  constructor(private readonly cena: Phaser.Scene) {
    this.imagem = cena.add.image(0, 0, 'leque-fechado').setOrigin(0.5, 0.86).setDepth(7).setVisible(false);
    const atualizar = (_agora: number, ms: number) => {
      // Vai até a inclinação aos poucos, como uma mão de verdade.
      this.imagem.angle += (this.alvo - this.imagem.angle) * Math.min(1, ms / 70);
    };
    cena.events.on(Phaser.Scenes.Events.UPDATE, atualizar);
    cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => cena.events.off(Phaser.Scenes.Events.UPDATE, atualizar));
  }

  pegar({ x, y }: Ponto): void {
    this.cena.tweens.killTweensOf(this.imagem);
    this.aberto = false;
    this.alvo = 0;
    this.antesX = x;
    this.imagem.setTexture('leque-fechado').setDisplaySize(LARGURA, ALTURA).setAlpha(1).setAngle(0).setPosition(x, y).setVisible(true);
  }

  mover({ x, y }: Ponto): void {
    if (!this.imagem.visible) return;
    this.alvo = Phaser.Math.Clamp(this.alvo + (x - this.antesX) * 0.55, -48, 48);
    this.antesX = x;
    this.imagem.setPosition(x, y);
  }

  abrir(): void {
    if (this.aberto || !this.imagem.visible) return;
    this.aberto = true;
    this.imagem.setTexture('leque').setDisplaySize(LARGURA, ALTURA);
    const escala = this.imagem.scaleX;
    this.imagem.scaleX = escala * 0.15;
    this.cena.tweens.add({ targets: this.imagem, scaleX: escala, duration: 260, ease: 'Back.out' });
  }

  guardar(): void {
    if (!this.imagem.visible) return;
    this.cena.tweens.killTweensOf(this.imagem);
    this.cena.tweens.add({
      targets: this.imagem,
      alpha: 0,
      y: '+=40',
      duration: 250,
      onComplete: () => this.imagem.setVisible(false),
    });
  }
}
