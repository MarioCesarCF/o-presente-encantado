import Phaser from 'phaser';
import { type Fala, linhasDaFala, MEDIDAS_FALA, nomeDe, retratoDe } from '../systems/falas';
import { CORES, FONTES } from './tema';

const CAIXA = { x: 40, y: 494, largura: 1200, altura: 190 } as const;
const RETRATO = 170;

/** Caixa na parte de baixo da tela, com retrato, nome e até duas linhas de texto. */
export class CaixaFala extends Phaser.GameObjects.Container {
  private readonly retrato: Phaser.GameObjects.Image;
  private readonly etiqueta: Phaser.GameObjects.Graphics;
  private readonly nome: Phaser.GameObjects.Text;
  private readonly texto: Phaser.GameObjects.Text;

  constructor(
    cena: Phaser.Scene,
    private readonly heroina: string,
  ) {
    super(cena, CAIXA.x, CAIXA.y);
    const fundo = cena.add.graphics();
    fundo.fillStyle(CORES.creme, 0.97).fillRoundedRect(0, 0, CAIXA.largura, CAIXA.altura, 36);
    fundo.lineStyle(6, CORES.roxoEscuro).strokeRoundedRect(0, 0, CAIXA.largura, CAIXA.altura, 36);

    this.retrato = cena.add.image(28 + RETRATO / 2, CAIXA.altura / 2 - 18, 'retrato-heroina');
    this.etiqueta = cena.add.graphics();
    this.nome = cena.add.text(254, -24, '', {
      fontFamily: FONTES.forte,
      fontSize: MEDIDAS_FALA.tamanhoNome,
      color: CORES.textoClaro,
    });
    this.texto = cena.add.text(230, 46, '', {
      fontFamily: FONTES.normal,
      fontSize: MEDIDAS_FALA.tamanhoTexto,
      color: CORES.textoEscuro,
    });
    const seta = cena.add.triangle(CAIXA.largura - 48, CAIXA.altura - 40, 0, 0, 30, 0, 15, 20, CORES.roxoEscuro);
    cena.tweens.add({ targets: seta, y: '+=8', duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.add([fundo, this.retrato, this.etiqueta, this.nome, this.texto, seta]);
    cena.add.existing(this);
  }

  mostrar(fala: Fala): void {
    this.retrato.setTexture(retratoDe(fala.quem)).setDisplaySize(RETRATO, RETRATO);
    this.nome.setText(nomeDe(fala.quem, this.heroina));
    this.etiqueta.clear();
    this.etiqueta.fillStyle(CORES.roxoEscuro).fillRoundedRect(230, -30, this.nome.width + 48, 58, 29);
    this.texto.setText(linhasDaFala(fala, this.heroina));
  }
}
