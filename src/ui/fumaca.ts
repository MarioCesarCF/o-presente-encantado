import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import { TELA } from './tema';

const TINTAS = [0xff5d8f, 0xffc93c, 0x37c6b4, 0x5aa9ff, 0xff8a3c, 0x9be15d];
const PASSO = 160;
const FRENTE = 50;

function nuvens(cena: Phaser.Scene, escala: number): Phaser.GameObjects.Arc[] {
  const todas: Phaser.GameObjects.Arc[] = [];
  for (let y = 0; y <= TELA.altura; y += PASSO) {
    for (let x = 0; x <= TELA.largura; x += PASSO) {
      const cor = TINTAS[todas.length % TINTAS.length];
      todas.push(cena.add.circle(x, y, 150, cor).setScale(escala).setDepth(FRENTE));
    }
  }
  return todas;
}

/** Nuvens coloridas crescem a partir do ponto indicado até esconder a tela. */
export function cobrirDeFumaca(cena: Phaser.Scene, x: number, y: number, aoCobrir: () => void): void {
  let maisLonge = 0;
  for (const nuvem of nuvens(cena, 0)) {
    const espera = Phaser.Math.Distance.Between(x, y, nuvem.x, nuvem.y) * 0.7;
    maisLonge = Math.max(maisLonge, espera);
    cena.tweens.add({ targets: nuvem, scale: 1, delay: espera, duration: ajustes.fumacaMs, ease: 'Back.out' });
  }
  cena.time.delayedCall(maisLonge + ajustes.fumacaMs, aoCobrir);
}

/** Começa com a tela escondida pela mesma fumaça e a desfaz. */
export function dissiparFumaca(cena: Phaser.Scene, aoSumir: () => void): void {
  const todas = nuvens(cena, 1);
  for (const nuvem of todas) {
    cena.tweens.add({
      targets: nuvem,
      scale: 0,
      alpha: 0.4,
      delay: 300 + Phaser.Math.Between(0, 700),
      duration: ajustes.fumacaMs,
      ease: 'Sine.in',
      onComplete: () => nuvem.destroy(),
    });
  }
  cena.time.delayedCall(1000 + ajustes.fumacaMs, aoSumir);
}
