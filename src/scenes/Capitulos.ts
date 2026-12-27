import Phaser from 'phaser';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { type Capitulo, CAPITULOS } from '../systems/capitulos';
import { salvamento } from '../systems/salvamento';
import { criarBotaoInicio } from '../ui/botaoInicio';
import { criarBotaoSom } from '../ui/botaoSom';
import { type Escolhivel, NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const MEIO = TELA.largura / 2;
const CARTAO = { largura: 270, altura: 236, vao: 24 } as const;
const POR_LINHA = 4;
const LADO_DESENHO = 112;

/** Depois do fim, ela escolhe de onde quer jogar de novo. */
export class Capitulos extends Phaser.Scene {
  constructor() {
    super(CENAS.capitulos);
  }

  create(): void {
    this.add.image(MEIO, TELA.altura / 2, 'fundo-escola');
    this.add.rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.55);
    this.add
      .text(MEIO, 84, textos.capitulos, {
        fontFamily: FONTES.forte,
        fontSize: 72,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5);
    const cartoes = CAPITULOS.map((capitulo, i) => {
      const linha = Math.floor(i / POR_LINHA);
      const naLinha = Math.min(POR_LINHA, CAPITULOS.length - linha * POR_LINHA);
      const x = MEIO + ((i % POR_LINHA) - (naLinha - 1) / 2) * (CARTAO.largura + CARTAO.vao);
      return this.criarCartao(capitulo, x, 280 + linha * (CARTAO.altura + CARTAO.vao));
    });
    new NavegacaoTeclado(this).usar([...cartoes, criarBotaoInicio(this), criarBotaoSom(this)]);
    entrar(this);
  }

  private criarCartao({ numero, nome, imagem, comeco }: Capitulo, x: number, y: number): Escolhivel {
    const { largura: w, altura: h } = CARTAO;
    const fundo = this.add.graphics();
    fundo.fillStyle(CORES.roxoEscuro, 0.5).fillRoundedRect(-w / 2, -h / 2 + 8, w, h, 30);
    fundo.fillStyle(CORES.creme).fillRoundedRect(-w / 2, -h / 2, w, h, 30);
    fundo.lineStyle(5, CORES.roxoEscuro).strokeRoundedRect(-w / 2, -h / 2, w, h, 30);
    const contorno = this.add.graphics().lineStyle(8, CORES.dourado).strokeRoundedRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 34);
    contorno.setVisible(false);
    const desenho = this.add.image(0, -48, imagem);
    desenho.setScale(LADO_DESENHO / Math.max(desenho.width, desenho.height));
    const estilo = { color: CORES.textoEscuro };
    const partes = [
      this.add.text(0, 38, numero, { ...estilo, fontFamily: FONTES.normal, fontSize: 28 }).setOrigin(0.5),
      this.add.text(0, 78, nome, { ...estilo, fontFamily: FONTES.forte, fontSize: 32 }).setOrigin(0.5),
    ];
    const acionar = () => {
      tocarSom(this.game, 'plim');
      salvamento.gravarProgresso(comeco);
      irPara(this, comeco.cena);
    };
    this.add
      .container(x, y, [fundo, contorno, desenho, ...partes])
      .setSize(w, h)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.POINTER_UP, acionar);
    return { acionar, destacar: (ligado) => contorno.setVisible(ligado) };
  }
}
