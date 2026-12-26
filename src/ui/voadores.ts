import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import type { Ponto } from '../systems/spells/reconhecedor';

const V = ajustes.feiticos.voo;
const AREA = { esquerda: 50, direita: 1230, alto: 60, chao: 450 };

interface Voador {
  imagem: Phaser.GameObjects.Image;
  casa: { x: number; y: number; angle: number };
  /** Preso, o vento só balança. */
  solto: boolean;
  noAr: boolean;
  vx: number;
  vy: number;
  giro: number;
  calmoMs: number;
}

/** Papéis, chapéus e peruca que o vento leva. */
export class Voadores {
  private readonly todos: Voador[] = [];

  /** Com `voltam`, cada coisa retorna ao lugar quando o vento para. */
  constructor(
    private readonly cena: Phaser.Scene,
    private readonly voltam: boolean,
  ) {
    const atualizar = (_agora: number, ms: number) => this.atualizar(ms);
    cena.events.on(Phaser.Scenes.Events.UPDATE, atualizar);
    cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => cena.events.off(Phaser.Scenes.Events.UPDATE, atualizar));
  }

  juntar(imagem: Phaser.GameObjects.Image, solto: boolean): void {
    const { x, y, angle } = imagem;
    this.todos.push({ imagem, casa: { x, y, angle }, solto, noAr: false, vx: 0, vy: 0, giro: 0, calmoMs: 0 });
  }

  soltar(imagens: Phaser.GameObjects.Image[]): void {
    for (const v of this.todos) if (imagens.includes(v.imagem)) v.solto = true;
  }

  empurrar(direcao: Ponto, forca: number): void {
    const potencia = 0.45 + 0.55 * forca;
    for (const v of this.todos) {
      if (!v.solto) {
        if (!this.cena.tweens.isTweening(v.imagem)) {
          this.cena.tweens.add({ targets: v.imagem, angle: v.casa.angle + 9 * Math.sign(direcao.x || 1), duration: 110, yoyo: true });
        }
        continue;
      }
      this.cena.tweens.killTweensOf(v.imagem);
      const sorte = Phaser.Math.FloatBetween(0.55, 1.1) * potencia;
      v.noAr = true;
      v.calmoMs = 0;
      v.vx += direcao.x * V.impulso * sorte;
      v.vy += direcao.y * V.impulso * 0.4 * sorte - V.subida * sorte;
      v.giro = Phaser.Math.FloatBetween(-420, 420) * potencia;
    }
  }

  private atualizar(ms: number): void {
    const s = Math.min(ms, 50) / 1000;
    for (const v of this.todos) {
      if (!v.noAr) continue;
      const freio = Math.exp(-V.arrasto * s);
      v.vx *= freio;
      v.vy = v.vy * freio + V.gravidade * s;
      let x = v.imagem.x + v.vx * s;
      let y = v.imagem.y + v.vy * s;
      // Bate nas beiradas e volta, para nada sumir da tela.
      if (x < AREA.esquerda || x > AREA.direita) v.vx *= -0.6;
      if (y < AREA.alto) v.vy = Math.abs(v.vy) * 0.4;
      x = Phaser.Math.Clamp(x, AREA.esquerda, AREA.direita);
      y = Math.max(y, AREA.alto);
      if (y >= AREA.chao) {
        y = AREA.chao;
        v.vy = 0;
        v.vx *= 0.8;
        v.giro *= 0.7;
      }
      v.imagem.setPosition(x, y);
      v.imagem.angle += v.giro * s;
      v.calmoMs += ms;
      if (this.voltam && v.calmoMs > V.voltarMs) {
        v.noAr = false;
        v.vx = 0;
        v.vy = 0;
        this.cena.tweens.add({ targets: v.imagem, ...v.casa, duration: 700, ease: 'Sine.inOut' });
      }
    }
  }
}
