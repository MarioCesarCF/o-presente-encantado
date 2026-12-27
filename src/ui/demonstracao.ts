import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import { modeloDe } from '../systems/spells/modelos';
import type { Gesto, Ponto } from '../systems/spells/reconhecedor';
import { Rastro } from './rastro';
import { CORES } from './tema';

const CENTRO = { x: 640, y: 335 };
const RAIO = 140;
const A = ajustes.feiticos.aula;

/** O gesto no lugar e no tamanho em que aparece na tela. */
export function caminhoDe(gesto: Gesto, centro: Ponto = CENTRO, raio = RAIO): Ponto[] {
  return modeloDe(gesto).map(({ x, y }) => ({ x: centro.x + raio * x, y: centro.y + raio * y }));
}

/** O gesto pequeno, como lembrete. O vaivém abre as passadas para não virar um borrão. */
export function simboloDe(gesto: Gesto, { x, y }: Ponto, raio: number): Phaser.Math.Vector2[] {
  const abre = gesto === 'vaivem' ? 2.3 : 1;
  return caminhoDe(gesto, { x, y: 0 }, raio).map((p) => new Phaser.Math.Vector2(p.x, y + abre * p.y));
}

/** Mãozinha que desenha o gesto com o rastro. Também mostra a linha-guia. */
export class Demonstracao {
  private readonly rastro: Rastro;
  private readonly mao: Phaser.GameObjects.Image;
  private readonly guia: Phaser.GameObjects.Graphics;
  private movimento: Phaser.Tweens.Tween | null = null;

  constructor(private readonly cena: Phaser.Scene) {
    this.guia = cena.add.graphics().setDepth(4);
    this.rastro = new Rastro(cena, 5);
    this.mao = cena.add.image(0, 0, 'mao').setOrigin(0.45, 0.05).setDisplaySize(125, 150).setDepth(6).setVisible(false);
    const atualizar = (_agora: number, ms: number) => this.rastro.atualizar(ms);
    cena.events.on(Phaser.Scenes.Events.UPDATE, atualizar);
    cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => cena.events.off(Phaser.Scenes.Events.UPDATE, atualizar));
  }

  mostrar(gesto: Gesto, aoTerminar: () => void): void {
    this.parar();
    const caminho = caminhoDe(gesto);
    const comeco = caminho[0]!;
    this.rastro.limpar();
    this.rastro.iniciar(comeco);
    this.mao.setPosition(comeco.x, comeco.y).setVisible(true).setAlpha(1);
    let feito = 0;
    this.movimento = this.cena.tweens.addCounter({
      from: 0,
      to: caminho.length - 1,
      delay: 250,
      duration: A.demonstracaoMs,
      ease: 'Sine.inOut',
      onUpdate: (contagem) => {
        // Passa por todos os pontos, mesmo que o aparelho pule quadros.
        for (const ate = Math.floor(contagem.getValue() ?? 0); feito < ate; ) this.rastro.mover(caminho[++feito]!);
        const { x, y } = caminho[feito]!;
        this.mao.setPosition(x, y);
      },
      onComplete: () => {
        this.movimento = null;
        this.parar();
        aoTerminar();
      },
    });
  }

  /** Interrompe a demonstração, por exemplo quando ela já começou a desenhar. */
  parar(): void {
    this.movimento?.destroy();
    this.movimento = null;
    this.rastro.sumir();
    this.mao.setVisible(false);
  }

  mostrarGuia(gesto: Gesto): void {
    this.esconderGuia();
    const caminho = caminhoDe(gesto);
    this.guia.fillStyle(CORES.roxoEscuro, 0.7);
    for (const { x, y } of caminho) this.guia.fillCircle(x, y, 12);
    this.guia.fillStyle(CORES.branco);
    for (const { x, y } of caminho) this.guia.fillCircle(x, y, 7);
  }

  esconderGuia(): void {
    this.guia.clear();
  }
}
