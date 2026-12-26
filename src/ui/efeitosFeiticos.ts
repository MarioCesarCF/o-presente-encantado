import Phaser from 'phaser';
import { tocarSom, tocarVento } from '../systems/audio';
import type { Abanada } from '../systems/spells/abanada';
import type { Ponto } from '../systems/spells/reconhecedor';
import { FAIXAS } from './rastro';
import { CORES } from './tema';

/** O que aparece na sala quando cada feitiço funciona ou falha. */
export class EfeitosFeiticos {
  constructor(
    private readonly cena: Phaser.Scene,
    private readonly heroina: Phaser.GameObjects.Image,
    private readonly planta: Phaser.GameObjects.Image,
  ) {}

  clarao({ x, y }: Ponto): void {
    tocarSom(this.cena.game, 'luz');
    for (const [raio, cor] of [
      [520, CORES.douradoClaro],
      [300, CORES.branco],
    ] as const) {
      const luz = this.cena.add.circle(x, y, raio, cor, 0.75).setScale(0.1).setDepth(6);
      this.cena.tweens.add({ targets: luz, scale: 1, alpha: 0, duration: 900, ease: 'Quad.out', onComplete: () => luz.destroy() });
    }
  }

  /** A bolha cobre a heroína, a planta espirra tinta e nada passa. */
  escudo(): void {
    const { cena } = this;
    tocarSom(cena.game, 'escudo');
    const { x } = this.heroina;
    const y = this.heroina.y - 105;
    const bolha = cena.add.circle(x, y, 140, 0x9fe3ff, 0.35).setStrokeStyle(8, CORES.branco, 0.9).setScale(0).setDepth(6);
    const brilho = cena.add.ellipse(x - 58, y - 72, 52, 28, CORES.branco, 0.85).setAngle(-38).setScale(0).setDepth(6);
    cena.tweens.add({ targets: [bolha, brilho], scale: 1, duration: 300, ease: 'Back.out' });
    cena.tweens.add({ targets: [bolha, brilho], alpha: 0, delay: 1400, duration: 250, onComplete: () => {
      bolha.destroy();
      brilho.destroy();
    } });
    this.espirrar();
    const boca = { x: this.planta.x - 20, y: this.planta.y - 40 };
    FAIXAS.forEach((cor, i) => {
      const angulo = -0.9 + i * 0.36;
      const alvo = { x: x + 140 * Math.cos(angulo), y: y + 140 * Math.sin(angulo) };
      const gota = cena.add.circle(boca.x, boca.y, 15, cor).setStrokeStyle(4, CORES.roxoEscuro).setDepth(6);
      cena.tweens.add({ targets: gota, x: alvo.x, duration: 480, delay: 250 + i * 60 });
      cena.tweens.add({
        targets: gota,
        y: alvo.y,
        duration: 480,
        delay: 250 + i * 60,
        ease: 'Sine.in',
        onComplete: () => {
          // A tinta se espalha na bolha e escorre.
          gota.setStrokeStyle();
          cena.tweens.add({ targets: gota, scaleX: 0.7, scaleY: 2.2, y: '+=70', alpha: 0, duration: 550, onComplete: () => gota.destroy() });
        },
      });
    });
  }

  espirrar(): void {
    const { cena, planta } = this;
    if (cena.tweens.isTweening(planta)) return;
    cena.time.delayedCall(150, () => tocarSom(cena.game, 'espirro'));
    cena.tweens.add({ targets: planta, scale: '*=1.18', duration: 220, yoyo: true, ease: 'Back.out' });
  }

  /** Fitas de vento coloridas que atravessam a sala na direção da abanada. */
  rajada({ numero, forca, direcao }: Abanada, { x, y }: Ponto): void {
    tocarVento(this.cena.game, forca, numero);
    const angulo = Math.atan2(direcao.y, direcao.x);
    const longe = 380 + 620 * forca;
    const quantas = Math.min(FAIXAS.length, 3 + numero);
    for (let i = 0; i < quantas; i++) {
      const lado = (i - (quantas - 1) / 2) * 30;
      const fita = this.cena.add
        .rectangle(x - Math.sin(angulo) * lado, y - 70 + Math.cos(angulo) * lado, 130 + 150 * forca, 9, FAIXAS[i], 0.85)
        .setRotation(angulo)
        .setDepth(4);
      this.cena.tweens.add({
        targets: fita,
        x: `+=${direcao.x * longe}`,
        y: `+=${direcao.y * longe + Phaser.Math.Between(-30, 30)}`,
        scaleX: 0.3,
        alpha: 0,
        duration: Phaser.Math.Between(420, 620),
        ease: 'Quad.out',
        onComplete: () => fita.destroy(),
      });
    }
  }

  /** O feitiço falhou: só uma fumacinha engraçada. */
  fumacinha({ x, y }: Ponto): void {
    tocarSom(this.cena.game, 'falha');
    for (let i = 0; i < 8; i++) {
      const angulo = (Math.PI * 2 * i) / 8;
      const nuvem = this.cena.add.circle(x, y, 34, i % 2 ? 0xe8cff2 : 0xffffff, 0.9).setScale(0.3).setDepth(6);
      this.cena.tweens.add({
        targets: nuvem,
        x: x + 75 * Math.cos(angulo),
        y: y - 30 + 55 * Math.sin(angulo),
        scale: 1.2,
        alpha: 0,
        duration: 800,
        ease: 'Quad.out',
        onComplete: () => nuvem.destroy(),
      });
    }
  }
}
