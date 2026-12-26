import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import textos from '../data/textos.json';
import { salvamento } from '../systems/salvamento';
import { Botao } from '../ui/Botao';
import { criarBotaoSom } from '../ui/botaoSom';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const MEIO = TELA.largura / 2;

/** Passagem de tempo depois do prólogo. O capítulo 1 continua daqui na Fase 2. */
export class UmAnoDepois extends Phaser.Scene {
  constructor() {
    super(CENAS.umAnoDepois);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: CENAS.umAnoDepois, fala: 0 });
    this.add.image(MEIO, TELA.altura / 2, 'fundo-escola');
    this.add.rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.72);
    for (let i = 0; i < 26; i++) this.soltarPetala();

    const titulo = this.add
      .text(MEIO, 290, textos.umAnoDepois, {
        fontFamily: FONTES.forte,
        fontSize: 96,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 16,
      })
      .setOrigin(0.5)
      .setAlpha(0);
    this.tweens.add({ targets: titulo, alpha: 1, duration: 1200 });

    const aviso = this.add
      .text(MEIO, 410, textos.continuaEmBreve, { fontFamily: FONTES.normal, fontSize: 40, color: CORES.textoClaro })
      .setOrigin(0.5)
      .setVisible(false);
    const inicio = new Botao(this, {
      x: MEIO,
      y: 550,
      largura: 340,
      icone: 'icone-inicio',
      texto: textos.inicio,
      aoTocar: () => irPara(this, CENAS.titulo),
    }).setVisible(false);
    const som = criarBotaoSom(this);
    const navegacao = new NavegacaoTeclado(this);
    this.time.delayedCall(ajustes.umAnoDepoisBotaoMs, () => {
      aviso.setVisible(true);
      inicio.setVisible(true);
      navegacao.usar([inicio, som]);
    });
    entrar(this);
  }

  /** Pétalas de ipê passando, para mostrar o tempo correndo. */
  private soltarPetala(): void {
    const petala = this.add.ellipse(0, 0, 16, 10, CORES.dourado);
    const cair = () => {
      petala.setPosition(Phaser.Math.Between(0, TELA.largura), -20);
      this.tweens.add({
        targets: petala,
        x: petala.x + Phaser.Math.Between(-240, 60),
        y: TELA.altura + 20,
        angle: 720,
        delay: Phaser.Math.Between(0, 3500),
        duration: Phaser.Math.Between(3500, 6000),
        onComplete: cair,
      });
    };
    cair();
  }
}
