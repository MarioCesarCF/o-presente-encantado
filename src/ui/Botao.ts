import Phaser from 'phaser';
import { tocarSom } from '../systems/audio';
import { BOTAO_MINIMO, CORES, FONTES } from './tema';

export interface OpcoesBotao {
  x: number;
  y: number;
  icone: string;
  /** Sem texto, o botão fica quadrado, só com o desenho. */
  texto?: string;
  largura?: number;
  /** Tamanho do botão quadrado. O desenho cresce junto. */
  lado?: number;
  /** Tamanho do desenho no botão quadrado, quando a imagem tem muita folga em volta. */
  tamanhoIcone?: number;
  cor?: number;
  aoTocar: () => void;
}

export class Botao extends Phaser.GameObjects.Container {
  private readonly contorno: Phaser.GameObjects.Graphics;
  private readonly desenho: Phaser.GameObjects.Image;
  private readonly aoTocar: () => void;

  constructor(cena: Phaser.Scene, { x, y, icone, texto, largura, lado = BOTAO_MINIMO, tamanhoIcone = lado * 0.6, cor = CORES.dourado, aoTocar }: OpcoesBotao) {
    super(cena, x, y);
    this.aoTocar = aoTocar;
    const altura = texto ? 100 : lado;
    const w = largura ?? altura;
    const raio = texto ? altura / 2 : 28;

    const fundo = cena.add.graphics();
    fundo.fillStyle(CORES.roxoEscuro, 0.45).fillRoundedRect(-w / 2, -altura / 2 + 8, w, altura, raio);
    fundo.fillStyle(cor).fillRoundedRect(-w / 2, -altura / 2, w, altura, raio);
    fundo.lineStyle(5, CORES.roxoEscuro).strokeRoundedRect(-w / 2, -altura / 2, w, altura, raio);
    this.contorno = cena.add.graphics();
    this.contorno.lineStyle(6, CORES.branco).strokeRoundedRect(-w / 2 - 9, -altura / 2 - 9, w + 18, altura + 18, raio + 9);
    this.contorno.setVisible(false);
    this.desenho = cena.add.image(texto ? -w / 2 + 62 : 0, 0, icone);
    this.caber(texto ? 52 : tamanhoIcone);
    this.add([fundo, this.contorno, this.desenho]);
    if (texto) {
      const rotulo = cena.add
        .text(30, 2, texto, { fontFamily: FONTES.forte, fontSize: 44, color: CORES.textoEscuro })
        .setOrigin(0.5);
      this.add(rotulo);
    }

    this.setSize(w, altura);
    this.setInteractive({ useHandCursor: true });
    this.on(Phaser.Input.Events.POINTER_OVER, () => this.setScale(1.04));
    this.on(Phaser.Input.Events.POINTER_OUT, () => this.setScale(1));
    this.on(Phaser.Input.Events.POINTER_DOWN, () => this.setScale(0.95));
    this.on(Phaser.Input.Events.POINTER_UP, () => {
      this.setScale(1);
      this.acionar();
    });
    cena.add.existing(this);
  }

  acionar(): void {
    const jogo = this.scene.game; // a ação pode destruir o botão
    this.aoTocar();
    tocarSom(jogo, 'plim');
  }

  destacar(ligado: boolean): void {
    this.contorno.setVisible(ligado);
  }

  trocarIcone(icone: string): void {
    const lado = this.desenho.displayWidth;
    this.desenho.setTexture(icone);
    this.caber(lado);
  }

  /** Ajusta o desenho sem esticar os que não são quadrados. */
  private caber(lado: number): void {
    this.desenho.setScale(lado / Math.max(this.desenho.width, this.desenho.height));
  }
}
