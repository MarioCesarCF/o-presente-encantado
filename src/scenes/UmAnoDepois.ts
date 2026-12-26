import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import textos from '../data/textos.json';
import { salvamento } from '../systems/salvamento';
import { Botao } from '../ui/Botao';
import { criarBotaoSom } from '../ui/botaoSom';
import { soltarPetalas } from '../ui/petalas';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const MEIO = TELA.largura / 2;

/** Passagem de tempo entre o prólogo e o capítulo 1. */
export class UmAnoDepois extends Phaser.Scene {
  constructor() {
    super(CENAS.umAnoDepois);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: CENAS.umAnoDepois, fala: 0 });
    this.add.image(MEIO, TELA.altura / 2, 'fundo-escola');
    this.add.rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.72);
    soltarPetalas(this);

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

    const seguir = new Botao(this, {
      x: MEIO,
      y: 500,
      largura: 400,
      icone: 'icone-jogar',
      texto: textos.continuar,
      aoTocar: () => irPara(this, CENAS.sala),
    }).setVisible(false);
    const som = criarBotaoSom(this);
    const navegacao = new NavegacaoTeclado(this);
    this.time.delayedCall(ajustes.umAnoDepoisBotaoMs, () => {
      seguir.setVisible(true);
      navegacao.usar([seguir, som]);
    });
    entrar(this);
  }
}
