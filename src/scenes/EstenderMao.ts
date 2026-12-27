import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { criarMao } from '../ui/mao';
import { Rastro } from '../ui/rastro';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';
import { mobiliar } from './quartoDaVioleta';

const P = ajustes.pazes;
/** Ombro da heroína, fora da tela, e onde a mão dela espera. */
const OMBRO = { x: -60, y: 690 };
const ESPERA = { x: 270, y: 500 };
/** Onde as duas mãos se encontram. */
const ENCONTRO = { x: 640, y: 440 };
const VIOLETA = { x: 960, y: 770, largura: 600, altura: 900 };
const OMBRO_VIOLETA = { x: 890, y: 505 };
/** O contorno e a manga, do mais grosso para o mais fino. */
const MANGA = [
  [106, 0x4a2f3a],
  [92, 0x5b3f9e],
] as const;

type Ponto = { x: number; y: number };

/** Bem de perto: ela leva a mão da heroína até a Violeta. Não há tempo nem erro. */
export class EstenderMao extends Phaser.Scene {
  private violeta!: Phaser.GameObjects.Image;
  private mao!: Phaser.GameObjects.Image;
  private braco!: Phaser.GameObjects.Graphics;
  private contorno!: Phaser.GameObjects.Graphics;
  private dica!: Phaser.GameObjects.Text;
  private caminho: Phaser.GameObjects.Container | null = null;
  private navegacao!: NavegacaoTeclado;
  private rastro!: Rastro;
  private juntou = false;

  constructor() {
    super(CENAS.estenderMao);
  }

  create(): void {
    this.juntou = false;
    this.caminho = null;
    salvamento.gravarProgresso({ cena: CENAS.estenderMao, fala: 0, objetivo: 'fazer-pazes' });
    // O quarto inteiro, aproximado.
    const quarto = [this.add.image(0, 0, 'quarto').setOrigin(0), ...mobiliar(this).values()];
    this.add.container(-576, -354, quarto).setScale(1.9);
    this.add.rectangle(0, 0, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.45).setOrigin(0);
    this.violeta = this.add
      .image(VIOLETA.x, VIOLETA.y, 'violeta-sentada-perto')
      .setOrigin(0.5, 1)
      .setDisplaySize(VIOLETA.largura, VIOLETA.altura)
      .setFlipX(true);
    this.braco = this.add.graphics().setDepth(2);
    this.contorno = this.add.graphics().setDepth(2).setVisible(false);
    this.contorno.lineStyle(10, CORES.branco).strokeCircle(0, 0, 130);
    this.mao = this.add.image(ESPERA.x, ESPERA.y, 'mao-heroina').setDisplaySize(240, 192).setDepth(3);
    this.rastro = new Rastro(this, 5);
    this.dica = this.add
      .text(TELA.largura / 2, 652, textos.estendaMao, {
        fontFamily: FONTES.forte,
        fontSize: 56,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5)
      .setDepth(4);
    const barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);
    this.navegacao.usar([
      { acionar: () => this.juntar(), destacar: (ligado) => this.contorno.setVisible(ligado) },
      ...barra.botoes,
    ]);
    this.ligarArrasto();
    this.mostrarCaminho();
    entrar(this);
  }

  override update(): void {
    this.braco.clear();
    const { x, y } = this.mao;
    desenharBraco(this.braco, OMBRO, { x: x - 88, y: y + 10 });
    this.contorno.setPosition(x, y);
    if (this.juntou) return;
    // Quando a mão chega perto, a Violeta levanta os olhos.
    const perto = Phaser.Math.Distance.BetweenPoints(this.mao, ENCONTRO) < P.olharDistancia;
    this.violeta.setTexture(perto ? 'violeta-olha-perto' : 'violeta-sentada-perto');
  }

  private ligarArrasto(): void {
    // O quadro inteiro da imagem vale, com folga para o dedo.
    const { width, height } = this.mao;
    const area = new Phaser.Geom.Rectangle(-width * 0.15, -height * 0.2, width * 1.3, height * 1.4);
    this.mao.setInteractive({ hitArea: area, hitAreaCallback: Phaser.Geom.Rectangle.Contains, draggable: true, useHandCursor: true });
    this.mao.on(Phaser.Input.Events.DRAG_START, () => {
      this.tweens.killTweensOf(this.mao);
      this.esconderCaminho();
      tocarSom(this.game, 'pulo');
    });
    this.mao.on(Phaser.Input.Events.DRAG, (_dedo: Phaser.Input.Pointer, x: number, y: number) => {
      if (this.juntou) return;
      this.mao.setPosition(x, y);
      // Encostar já vale: ela não precisa soltar no lugar certo.
      if (Phaser.Math.Distance.BetweenPoints(this.mao, ENCONTRO) < P.encontroDistancia) this.juntar();
    });
    this.mao.on(Phaser.Input.Events.DRAG_END, () => {
      if (!this.juntou) this.devolver();
    });
  }

  private mostrarCaminho(): void {
    this.esconderCaminho();
    this.caminho = criarMao(this, ESPERA.x + 40, ESPERA.y).setDepth(6);
    this.tweens.add({ targets: this.caminho, x: ENCONTRO.x + 40, y: ENCONTRO.y, duration: 1500, hold: 300, repeat: -1, repeatDelay: 400, ease: 'Sine.inOut' });
  }

  private esconderCaminho(): void {
    if (!this.caminho) return;
    this.tweens.killTweensOf(this.caminho);
    this.caminho.destroy();
    this.caminho = null;
  }

  private devolver(): void {
    this.tweens.add({ targets: this.mao, ...ESPERA, duration: 600, ease: 'Sine.inOut', onComplete: () => this.mostrarCaminho() });
  }

  /** A Violeta também estende a mão, e as duas se encontram. */
  private juntar(): void {
    if (this.juntou) return;
    this.juntou = true;
    this.navegacao.usar([]);
    this.mao.disableInteractive();
    this.esconderCaminho();
    this.dica.setVisible(false);
    this.violeta.setTexture('violeta-estende-perto');
    this.tweens.killTweensOf(this.mao);
    this.tweens.add({ targets: this.mao, ...ENCONTRO, duration: 500, ease: 'Sine.inOut' });

    const braco = this.add.graphics().setDepth(1);
    const dela = this.add.image(OMBRO_VIOLETA.x - 60, OMBRO_VIOLETA.y + 90, 'mao-violeta').setDisplaySize(230, 184).setFlipX(true).setDepth(1);
    this.tweens.add({
      targets: dela,
      x: ENCONTRO.x + 88,
      y: ENCONTRO.y + 14,
      delay: 350,
      duration: P.violetaEstendeMs,
      ease: 'Sine.inOut',
      onUpdate: () => pintar(),
      onComplete: () => this.comemorar(),
    });
    const pintar = () => {
      braco.clear();
      desenharBraco(braco, OMBRO_VIOLETA, { x: dela.x + 84, y: dela.y + 8 });
    };
    pintar();
  }

  private comemorar(): void {
    tocarSom(this.game, 'luz');
    for (let i = 0; i < 4; i++) this.time.delayedCall(i * 220, () => this.rastro.brilhar({ x: ENCONTRO.x + 45, y: ENCONTRO.y }, 14));
    this.time.delayedCall(P.maosJuntasMs, () => irPara(this, CENAS.reconciliacao));
  }
}

/** Manga que estica do ombro até o punho, com uma curva leve para baixo. */
function desenharBraco(tinta: Phaser.GameObjects.Graphics, ombro: Ponto, punho: Ponto): void {
  const curva = new Phaser.Curves.QuadraticBezier(
    new Phaser.Math.Vector2(ombro.x, ombro.y),
    new Phaser.Math.Vector2((ombro.x + punho.x) / 2, Math.max(ombro.y, punho.y) + 10),
    new Phaser.Math.Vector2(punho.x, punho.y),
  );
  const pontos = curva.getPoints(24);
  for (const [largura, cor] of MANGA) {
    // Círculos seguidos deixam a manga lisa, sem quinas entre os trechos.
    tinta.lineStyle(largura, cor).strokePoints(pontos, false);
    tinta.fillStyle(cor);
    for (const { x, y } of pontos) tinta.fillCircle(x, y, largura / 2);
  }
}
