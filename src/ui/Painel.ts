import Phaser from 'phaser';
import { Botao } from './Botao';
import { NavegacaoTeclado } from './teclado';
import { CORES, FONTES, TELA } from './tema';

export interface DadosPainel {
  /** Cena que ficou parada embaixo. */
  origem: string;
}

/** Área do cartão, na base de 1280 × 720. */
export const CARTAO = { x: 140, y: 50, largura: 1000, altura: 620 } as const;

/** Para a cena e abre o painel por cima. O que o painel devolver chega no evento RESUME dela. */
export function abrirPainel(cena: Phaser.Scene, painel: string, dados: object = {}): void {
  cena.scene.pause();
  cena.scene.launch(painel, { ...dados, origem: cena.scene.key });
}

/** Cartão que abre por cima de qualquer cena e a devolve do mesmo ponto. */
export abstract class Painel extends Phaser.Scene {
  protected navegacao!: NavegacaoTeclado;
  protected botaoFechar!: Botao;
  protected origem = '';

  protected montar(origem: string, titulo: string, cor: number): void {
    this.origem = origem;
    const { x, y, largura, altura } = CARTAO;
    const meio = TELA.largura / 2;
    this.add
      .rectangle(meio, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.75)
      .setInteractive()
      .on(Phaser.Input.Events.POINTER_UP, () => this.fechar());
    this.add.zone(x, y, largura, altura).setOrigin(0).setInteractive(); // tocar no cartão não fecha
    const cartao = this.add.graphics();
    cartao.fillStyle(CORES.creme).fillRoundedRect(x, y, largura, altura, 40);
    cartao.fillStyle(cor).fillRoundedRect(x, y, largura, 104, { tl: 40, tr: 40, bl: 0, br: 0 });
    cartao.lineStyle(6, CORES.roxoEscuro).strokeRoundedRect(x, y, largura, altura, 40);
    this.add
      .text(meio, y + 54, titulo, { fontFamily: FONTES.forte, fontSize: 52, color: CORES.textoEscuro })
      .setOrigin(0.5);
    this.botaoFechar = new Botao(this, {
      x: x + largura - 62,
      y: y + 52,
      icone: 'icone-fechar',
      cor: CORES.lilas,
      aoTocar: () => this.fechar(),
    });
    this.navegacao = new NavegacaoTeclado(this);
    this.input.keyboard?.on('keydown-ESC', () => this.fechar());
  }

  protected fechar(resposta: object = {}): void {
    this.scene.resume(this.origem, resposta);
    this.scene.stop();
  }
}
