import Phaser from 'phaser';
import { CORES } from './tema';

const PAPEIS = [CORES.dourado, CORES.rosa, CORES.verde, CORES.lilas, CORES.branco];

/** Papeizinhos que pulam deste ponto e caem girando. */
export function soltarConfete(cena: Phaser.Scene, x: number, y: number, quantidade: number): void {
  for (let i = 0; i < quantidade; i++) {
    const papel = cena.add
      .rectangle(x, y, Phaser.Math.Between(10, 18), Phaser.Math.Between(8, 14), Phaser.Math.RND.pick(PAPEIS))
      .setStrokeStyle(2, CORES.roxoEscuro)
      .setDepth(9);
    const subida = Phaser.Math.Between(90, 260);
    const duration = Phaser.Math.Between(1100, 1800);
    cena.tweens.add({ targets: papel, x: x + Phaser.Math.Between(-190, 190), angle: Phaser.Math.Between(-720, 720), duration });
    cena.tweens.chain({
      targets: papel,
      tweens: [
        { y: y - subida, duration: duration * 0.3, ease: 'Quad.out' },
        { y: y + 220, alpha: { value: 0, ease: 'Expo.in' }, duration: duration * 0.7, ease: 'Quad.in' },
      ],
      onComplete: () => papel.destroy(),
    });
  }
}
