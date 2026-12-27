import Phaser from 'phaser';
import dadosFalas from '../data/falas-quarto.json';
import textos from '../data/textos.json';
import { tocarNotaDaEscala, tocarSom } from '../systems/audio';
import { juntar } from '../systems/aventura';
import { buscarFalas } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { criarCartaoItem, criarMarcas, type LugarDasMarcas, MARCAS } from '../ui/cartaoItem';
import { Conversa } from '../ui/Conversa';
import { criarMao } from '../ui/mao';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const falaDe = buscarFalas(dadosFalas);
const DIARIO = { x: 920, y: 310, largura: 600, altura: 375 } as const;
/** O bilhete espera embaixo e, na hora de comparar, fica ao lado do diário. */
const ESPERA = { x: 310, y: 500, escala: 0.62 } as const;
const COMPARANDO = { x: 312, y: 310, escala: 0.74 } as const;
/** A partir do meio do diário. */
const MARCAS_DIARIO: LugarDasMarcas = {
  coracao: { x: -220, y: -100 },
  caracol: { x: 216, y: -92 },
  estrela: { x: 216, y: 92 },
};
const ENTRE_PARES_MS = 750;

/** Ela arrasta o bilhete até o diário, e as marcas iguais brilham aos pares. */
export class CompararLetras extends Phaser.Scene {
  private bilhete!: Phaser.GameObjects.Container;
  private diario!: Phaser.GameObjects.Container;
  private contorno!: Phaser.GameObjects.Graphics;
  private dica!: Phaser.GameObjects.Text;
  private mao: Phaser.GameObjects.Container | null = null;
  private conversa!: Conversa;
  private navegacao!: NavegacaoTeclado;
  private levou = false;

  constructor() {
    super(CENAS.compararLetras);
  }

  create(): void {
    this.levou = false;
    this.add.image(0, 0, 'quarto').setOrigin(0);
    this.add.rectangle(TELA.largura / 2, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.72);
    this.diario = this.criarDiario();
    this.bilhete = criarCartaoItem(this, ESPERA.x, ESPERA.y, 'bilhete').setScale(ESPERA.escala);
    this.contorno = this.add.graphics().lineStyle(10, CORES.branco).strokeRoundedRect(-394, -174, 788, 348, 24);
    this.bilhete.add(this.contorno.setVisible(false));
    this.dica = this.add
      .text(TELA.largura / 2, 640, textos.leveBilhete, {
        fontFamily: FONTES.forte,
        fontSize: 56,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5);
    this.conversa = new Conversa(this);
    const barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);
    this.navegacao.usar([
      { acionar: () => this.comparar(), destacar: (ligado) => this.contorno.setVisible(ligado) },
      ...barra.botoes,
    ]);
    this.ligarArrasto();
    this.mostrarCaminho();
    entrar(this);
  }

  private criarDiario(): Phaser.GameObjects.Container {
    const livro = this.add.image(0, 0, 'diario-aberto').setDisplaySize(DIARIO.largura, DIARIO.altura);
    const capa = this.add
      .text(-140, 10, textos.capaDiario, {
        fontFamily: FONTES.normal,
        fontSize: 42,
        color: CORES.tintaRoxa,
        align: 'center',
      })
      .setOrigin(0.5);
    return this.add.container(DIARIO.x, DIARIO.y, [livro, capa, ...criarMarcas(this, MARCAS_DIARIO)]);
  }

  private ligarArrasto(): void {
    this.bilhete.setSize(760, 320).setInteractive({ draggable: true, useHandCursor: true });
    this.bilhete.on(Phaser.Input.Events.DRAG_START, () => {
      this.tweens.killTweensOf(this.bilhete);
      this.esconderCaminho();
      tocarSom(this.game, 'pulo');
    });
    this.bilhete.on(Phaser.Input.Events.DRAG, (_dedo: Phaser.Input.Pointer, x: number, y: number) => {
      if (!this.levou) this.bilhete.setPosition(x, y);
    });
    this.bilhete.on(Phaser.Input.Events.DRAG_END, () => {
      if (this.levou) return;
      // Basta encostar no diário.
      if (Phaser.Geom.Rectangle.Overlaps(this.bilhete.getBounds(), this.diario.getBounds())) this.comparar();
      else this.devolver();
    });
  }

  /** A mãozinha vai do bilhete até o diário, sem parar. */
  private mostrarCaminho(): void {
    this.esconderCaminho();
    this.mao = criarMao(this, ESPERA.x + 60, ESPERA.y).setDepth(5);
    this.tweens.add({ targets: this.mao, x: DIARIO.x, y: DIARIO.y, duration: 1500, hold: 300, repeat: -1, repeatDelay: 400, ease: 'Sine.inOut' });
  }

  private esconderCaminho(): void {
    if (!this.mao) return;
    this.tweens.killTweensOf(this.mao);
    this.mao.destroy();
    this.mao = null;
  }

  private devolver(): void {
    this.tweens.add({
      targets: this.bilhete,
      x: ESPERA.x,
      y: ESPERA.y,
      duration: 450,
      ease: 'Back.out',
      onComplete: () => this.mostrarCaminho(),
    });
  }

  private comparar(): void {
    if (this.levou) return;
    this.levou = true;
    this.navegacao.usar([]);
    this.bilhete.disableInteractive();
    this.esconderCaminho();
    this.dica.setVisible(false);
    tocarSom(this.game, 'plim');
    const { x, y, escala } = COMPARANDO;
    this.tweens.add({ targets: this.bilhete, x, y, scale: escala, angle: 0, duration: 500, ease: 'Back.out' });
    MARCAS.forEach((nome, i) => {
      this.time.delayedCall(700 + i * ENTRE_PARES_MS, () => {
        tocarNotaDaEscala(this.game, i * 2 + 1);
        for (const papel of [this.bilhete, this.diario]) this.brilhar(papel, papel.getByName(nome) as Phaser.GameObjects.Image);
      });
    });
    this.time.delayedCall(700 + MARCAS.length * ENTRE_PARES_MS, () => this.concluir());
  }

  /** O círculo fica, para ela conferir os pares com calma. */
  private brilhar(papel: Phaser.GameObjects.Container, marca: Phaser.GameObjects.Image): void {
    const lado = 1 / papel.scale;
    const circulo = this.add.circle(marca.x, marca.y, 40 * lado, CORES.dourado, 0.35).setStrokeStyle(6 * lado, CORES.dourado);
    papel.addAt(circulo, papel.getIndex(marca));
    this.tweens.add({ targets: circulo, scale: { from: 0, to: 1 }, duration: 350, ease: 'Back.out' });
    this.tweens.add({ targets: marca, scale: '*=1.7', duration: 260, yoyo: true, ease: 'Sine.inOut' });
  }

  private concluir(): void {
    this.conversa.dizer(['letra-igual-01', 'letra-igual-02', 'letra-igual-03', 'letra-igual-04'].map(falaDe), () => {
      salvamento.gravarProgresso({ pistas: juntar(salvamento.lerPartida().pistas, 'letra-igual') });
      irPara(this, CENAS.diario);
    });
  }
}
