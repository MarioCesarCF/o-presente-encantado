import Phaser from 'phaser';
import { CORES, TELA } from './tema';

/** Pétalas de ipê caindo sem parar. */
export function soltarPetalas(cena: Phaser.Scene): void {
  for (let i = 0; i < 26; i++) {
    const petala = cena.add.ellipse(0, 0, 16, 10, CORES.dourado);
    const cair = () => {
      petala.setPosition(Phaser.Math.Between(0, TELA.largura), -20);
      cena.tweens.add({
        targets: petala,
        x: petala.x + Phaser.Math.Between(-240, 60),
        y: TELA.altura + 20,
        angle: 720,
        delay: Phaser.Math.Between(0, 3500),
        duration: Phaser.Math.Between(3500, 6000),
        onComplete: cair,
      });
    };
    cair();
  }
}
