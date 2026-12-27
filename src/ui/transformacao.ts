import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import { tocarSom } from '../systems/audio';
import { FAIXAS } from './rastro';
import { CORES } from './tema';

const VOLTAS = 2.5;

/** Estrelas de arco-íris giram em volta, uma imagem encolhe e a outra aparece no lugar. As duas dividem o mesmo pai. */
export function transformar(
  cena: Phaser.Scene,
  de: Phaser.GameObjects.Image,
  para: Phaser.GameObjects.Image,
  aoTerminar: () => void,
): void {
  const duracao = ajustes.gata.transformacaoMs;
  const pai = de.parentContainer;
  const meio = { x: de.x, y: de.y - de.displayHeight / 2 };
  const estrelas = Array.from({ length: FAIXAS.length * 3 }, (_, i) =>
    cena.add.star(meio.x, meio.y, 5, 8, 18, FAIXAS[i % FAIXAS.length]).setStrokeStyle(3, CORES.branco),
  );
  const clarao = cena.add.circle(meio.x, meio.y, 150, CORES.branco, 0.85).setScale(0);
  pai.add([clarao, ...estrelas]);
  tocarSom(cena.game, 'luz');

  // Primeiro as estrelas fecham o círculo, depois se espalham.
  cena.tweens.addCounter({
    from: 0,
    to: 1,
    duration: duracao,
    onUpdate: (animacao) => {
      const t = animacao.getValue() ?? 0;
      const raio = t < 0.6 ? 190 - 130 * (t / 0.6) : 60 + 260 * ((t - 0.6) / 0.4);
      estrelas.forEach((estrela, i) => {
        const angulo = (i / estrelas.length + t * VOLTAS) * Math.PI * 2;
        estrela.setPosition(meio.x + Math.cos(angulo) * raio, meio.y + Math.sin(angulo) * raio * 0.8);
        estrela.setAngle(t * 720).setAlpha(t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4);
      });
    },
    onComplete: () => {
      for (const peca of [clarao, ...estrelas]) peca.destroy();
      aoTerminar();
    },
  });
  const antes = { x: de.scaleX, y: de.scaleY };
  const depois = { x: para.scaleX, y: para.scaleY };
  cena.tweens.add({ targets: clarao, scale: 1, delay: duracao * 0.35, duration: duracao * 0.22, yoyo: true });
  cena.tweens.add({
    targets: de,
    scaleX: 0,
    scaleY: 0,
    delay: duracao * 0.3,
    duration: duracao * 0.25,
    ease: 'Back.in',
    onComplete: () => {
      de.setVisible(false).setScale(antes.x, antes.y);
      para.setVisible(true).setScale(0);
      tocarSom(cena.game, 'puf');
      cena.tweens.add({ targets: para, scaleX: depois.x, scaleY: depois.y, duration: duracao * 0.35, ease: 'Back.out' });
    },
  });
}
