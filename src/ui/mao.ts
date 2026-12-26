import type Phaser from 'phaser';
import { CORES } from './tema';

/** Mãozinha tocando sem parar no ponto indicado. */
export function criarMao(cena: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
  const onda = cena.add.circle(0, 0, 44).setStrokeStyle(10, CORES.dourado);
  const mao = cena.add.image(0, 5, 'mao').setOrigin(0.45, 0.05).setDisplaySize(150, 180);
  cena.tweens.add({ targets: mao, y: 45, scale: '*=0.92', duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  cena.tweens.add({ targets: onda, scale: { from: 0.4, to: 1.7 }, alpha: { from: 1, to: 0 }, duration: 840, repeat: -1 });
  return cena.add.container(x, y, [onda, mao]);
}
