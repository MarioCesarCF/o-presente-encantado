import Phaser from 'phaser';
import dados from '../data/fase-peixe-aula.json';
import textos from '../data/textos.json';
import { lerFasePeixe } from '../systems/nado';
import { BarraAventura } from '../ui/BarraAventura';
import { PercursoPeixe } from '../ui/percursoPeixe';
import { CORES, FONTES, TELA } from '../ui/tema';
import { PlacarTeste } from './placarTeste';

/** O labirinto do peixinho com o tempo e os glubs de cada trecho, para calibrar. */
export class TestePeixe extends Phaser.Scene {
  private percurso!: PercursoPeixe;
  private fundo!: Phaser.GameObjects.TileSprite;
  private instrucao!: Phaser.GameObjects.Text;
  private placar!: PlacarTeste;

  create(): void {
    this.fundo = this.add.tileSprite(0, 0, TELA.largura, TELA.altura, 'fundo-pocao').setOrigin(0);
    this.percurso = new PercursoPeixe(this, lerFasePeixe(dados), {
      aoAcontecer: ({ tipo }) => {
        if (tipo === 'glub') this.placar.errou();
        if (tipo === 'abrigou' && !this.percurso.peixe.chegou) this.placar.novoTrecho();
        if (tipo === 'chegou') this.placar.chegou();
      },
    });
    this.instrucao = this.add
      .text(TELA.largura / 2, 220, textos.segureParaNadar, {
        fontFamily: FONTES.forte,
        fontSize: 60,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5);
    new BarraAventura(this);
    this.placar = new PlacarTeste(this);
  }

  override update(_agora: number, ms: number): void {
    this.percurso.atualizar(ms);
    this.fundo.tilePositionX = this.percurso.deslocado.x * 0.3;
    const { x, y } = this.percurso.peixe.direcao;
    if (x !== 0 || y !== 0) this.instrucao.setVisible(false);
    this.placar.atualizar(ms);
  }
}
