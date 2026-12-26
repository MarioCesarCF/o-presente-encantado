import Phaser from 'phaser';
import dadosFalas from '../data/falas-capitulo1.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { criarCartaoItem } from '../ui/cartaoItem';
import { Conversa } from '../ui/Conversa';
import { cobrirDeFumaca } from '../ui/fumaca';
import { criarMao } from '../ui/mao';
import { type Escolhivel, NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { aoTocarNaTela } from '../ui/toqueNaTela';
import { entrar, ligarControles } from '../ui/transicao';
import { CENAS } from './cenas';
import { montarSala, type ObjetoSala, PROFESSOR, type SalaMontada } from './salaDeAula';

const MEIO = TELA.largura / 2;
const falaDe = buscarFalas(dadosFalas);

/** A jogadora explora a sala e abre o presente. */
export class Sala extends Phaser.Scene {
  private sala!: SalaMontada;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private navegacao!: NavegacaoTeclado;
  private escolhas: Escolhivel[] = [];

  constructor() {
    super(CENAS.sala);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: CENAS.sala, fala: 0, objetivo: 'ver-mesa' });
    this.sala = montarSala(this, false);
    const { objetos, heroina, presente } = this.sala;
    this.tweens.add({
      targets: presente,
      angle: { from: -5, to: 5 },
      duration: 160,
      yoyo: true,
      repeat: 3,
      repeatDelay: 0,
      loop: -1,
      loopDelay: 1300,
    });
    this.conversa = new Conversa(this);
    this.conversa.aoMostrar = ({ expressao }) => heroina.setTexture(heroinaDePe(expressao));
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);
    this.escolhas = [
      ...this.barra.botoes,
      ...objetos.map((objeto) => this.tornarTocavel(objeto.imagem, () => this.reagir(objeto))),
      this.tornarTocavel(presente, () => this.verPresente()),
    ];

    this.conversa.dizer([falaDe('sala-chegada')], () => {
      this.explorar();
      this.barra.anunciar('ver-mesa');
    });
    entrar(this);
  }

  private explorar(): void {
    this.navegacao.usar(this.escolhas);
  }

  private tornarTocavel(imagem: Phaser.GameObjects.Image, acionar: () => void): Escolhivel {
    const { x, y } = imagem.getCenter();
    const w = imagem.displayWidth + 20;
    const h = imagem.displayHeight + 20;
    const contorno = this.add.graphics().lineStyle(7, CORES.branco).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 24);
    contorno.setVisible(false);
    // O retângulo inteiro vale, não só a parte desenhada.
    imagem.setInteractive({ useHandCursor: true }).on(Phaser.Input.Events.POINTER_DOWN, acionar);
    return { acionar, destacar: (ligado) => contorno.setVisible(ligado) };
  }

  private reagir({ imagem, fala, reacao }: ObjetoSala): void {
    tocarSom(this.game, 'pulo');
    if (!this.tweens.isTweening(imagem)) {
      const movimento = {
        balanca: { angle: { from: -6, to: 6 }, duration: 110, yoyo: true, repeat: 3, onComplete: () => imagem.setAngle(0) },
        gira: { scaleX: 0, duration: 130, yoyo: true, repeat: 3 },
        pula: { y: '-=26', duration: 150, yoyo: true, repeat: 1, ease: 'Quad.out' },
      }[reacao];
      this.tweens.add({ targets: imagem, ...movimento });
    }
    this.navegacao.usar([]);
    this.conversa.dizer([falaDe(fala)], () => this.explorar());
  }

  private verPresente(): void {
    this.tweens.killTweensOf(this.sala.presente);
    this.sala.presente.setAngle(0);
    this.navegacao.usar([]);
    this.conversa.dizer([falaDe('sala-presente')], () => this.lerBilhete());
  }

  /** Bilhete em tamanho grande. Um toque em qualquer lugar leva ao laço. */
  private lerBilhete(): void {
    this.escurecer();
    const bilhete = criarCartaoItem(this, MEIO, 330, 'bilhete');
    const mao = criarMao(this, 1090, 440);
    bilhete.setScale(0);
    this.tweens.add({ targets: bilhete, scale: 1, duration: 400, ease: 'Back.out' });
    this.esperarToque(() => {
      bilhete.destroy();
      mao.destroy();
      this.mostrarLaco();
    });
  }

  private mostrarLaco(): void {
    this.sala.presente.setVisible(false);
    const grande = this.add.image(MEIO, 420, 'presente').setDisplaySize(400, 400);
    this.tweens.add({ targets: grande, angle: { from: -3, to: 3 }, duration: 200, yoyo: true, repeat: -1 });
    const dica = this.add
      .text(MEIO, 176, textos.toqueNoLaco, {
        fontFamily: FONTES.forte,
        fontSize: 64,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5);
    const mao = criarMao(this, MEIO + 20, 330);
    this.esperarToque(() => {
      dica.destroy();
      mao.destroy();
      this.explodir(grande);
    });
  }

  private explodir(presente: Phaser.GameObjects.Image): void {
    ligarControles(this, false);
    tocarSom(this.game, 'puf');
    this.tweens.killTweensOf(presente);
    presente.setTexture('presente-aberto').setAngle(0).setDisplaySize(400, 400);
    // O professor entra bem na hora errada.
    const professor = this.add
      .image(TELA.largura + 120, PROFESSOR.y, 'rabugildo')
      .setOrigin(0.5, 0.95)
      .setDisplaySize(PROFESSOR.largura, PROFESSOR.altura);
    this.tweens.add({ targets: professor, x: PROFESSOR.x + 260, duration: 600 });
    this.time.delayedCall(350, () => {
      cobrirDeFumaca(this, MEIO, 420, () => this.scene.start(CENAS.salaPintada));
    });
  }

  private escurecer(): void {
    this.add.rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.6);
  }

  /** Espera um toque ou tecla. A pausa no começo evita que um toque duplo pule esta parte. */
  private esperarToque(acao: () => void): void {
    const liberadoEm = this.time.now + 600;
    let feito = false;
    const zona = aoTocarNaTela(this, [' ', 'Enter'], () => {
      if (feito || this.time.now < liberadoEm) return;
      feito = true;
      zona.destroy();
      acao();
    });
  }
}
