import Phaser from 'phaser';
import textos from '../data/textos.json';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Botao } from '../ui/Botao';
import { soltarPetalas } from '../ui/petalas';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const MEIO = TELA.largura / 2;

/** Fim do que já existe do jogo. A Fase 6 continua daqui, na subida até o quarto secreto. */
export class ContinuaEmBreve extends Phaser.Scene {
  constructor() {
    super(CENAS.fimCapitulo3);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: CENAS.fimCapitulo3, fala: 0, objetivo: 'passar-parede' });
    this.add.image(MEIO, TELA.altura / 2, 'fundo-escola');
    this.add.rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.72);
    soltarPetalas(this);
    this.add
      .text(MEIO, 330, textos.continuaEmBreve, {
        fontFamily: FONTES.forte,
        fontSize: 68,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5);
    const inicio = new Botao(this, {
      x: MEIO,
      y: 510,
      largura: 340,
      icone: 'icone-inicio',
      texto: textos.inicio,
      aoTocar: () => irPara(this, CENAS.titulo),
    });
    // A barra deixa rever o bilhete e as pistas também daqui.
    new NavegacaoTeclado(this).usar([inicio, ...new BarraAventura(this).botoes]);
    entrar(this);
  }
}
