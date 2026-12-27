import Phaser from 'phaser';
import type { Escolhivel } from './teclado';
import { CORES } from './tema';

/** Faz uma imagem da cena responder ao toque e ao teclado, com um contorno quando está escolhida. */
export function tornarTocavel(cena: Phaser.Scene, imagem: Phaser.GameObjects.Image, acionar: () => void): Escolhivel {
  const { x, y } = imagem.getCenter();
  const w = imagem.displayWidth + 20;
  const h = imagem.displayHeight + 20;
  const contorno = cena.add.graphics().lineStyle(7, CORES.branco).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 24);
  contorno.setVisible(false);
  // O retângulo inteiro vale, não só a parte desenhada.
  imagem.setInteractive({ useHandCursor: true }).on(Phaser.Input.Events.POINTER_DOWN, acionar);
  return { acionar, destacar: (ligado) => contorno.setVisible(ligado) };
}

/** Movimento do objeto tocado. A reação vem do JSON da cena. */
export function mexer(imagem: Phaser.GameObjects.Image, reacao: string): void {
  const { tweens } = imagem.scene;
  if (tweens.isTweening(imagem)) return;
  const movimento = {
    balanca: { angle: { from: -6, to: 6 }, duration: 110, yoyo: true, repeat: 3, onComplete: () => imagem.setAngle(0) },
    gira: { scaleX: 0, duration: 130, yoyo: true, repeat: 3 },
    pula: { y: '-=26', duration: 150, yoyo: true, repeat: 1, ease: 'Quad.out' },
  }[reacao];
  tweens.add({ targets: imagem, ...movimento });
}
