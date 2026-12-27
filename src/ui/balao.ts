import Phaser from 'phaser';
import { CORES, FONTES } from './tema';

/** Palavra curta que sobe e some, como "Miau!" e "Ploft!". */
export function soltarBalao(mundo: Phaser.GameObjects.Container, x: number, y: number, texto: string): void {
  const cena = mundo.scene;
  const balao = cena.add
    .text(x, y, texto, {
      fontFamily: FONTES.forte,
      fontSize: 52,
      color: '#ffc93c',
      stroke: CORES.textoEscuro,
      strokeThickness: 12,
    })
    .setOrigin(0.5);
  mundo.add(balao);
  cena.tweens.add({
    targets: balao,
    y: y - 50,
    alpha: { from: 1, to: 0 },
    duration: 900,
    ease: 'Quad.in',
    onComplete: () => balao.destroy(),
  });
}
