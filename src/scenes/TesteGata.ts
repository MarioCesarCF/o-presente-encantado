import Phaser from 'phaser';
import dados from '../data/fase-gata-aula.json';
import { lerFaseGata } from '../systems/plataforma';
import { BarraAventura } from '../ui/BarraAventura';
import { PercursoGata } from '../ui/percursoGata';
import { TELA } from '../ui/tema';
import { PlacarTeste } from './placarTeste';

/** O percurso da aula com o tempo e as quedas de cada trecho, para calibrar. */
export class TesteGata extends Phaser.Scene {
  private percurso!: PercursoGata;
  private janelas!: Phaser.GameObjects.TileSprite;
  private placar!: PlacarTeste;

  create(): void {
    this.add.rectangle(TELA.largura / 2, TELA.altura / 2, TELA.largura, TELA.altura, 0xf6dfc0);
    this.janelas = this.add.tileSprite(0, 150, TELA.largura, 250, 'janela').setOrigin(0).setAlpha(0.35);
    this.percurso = new PercursoGata(this, lerFaseGata(dados), {
      aoAcontecer: ({ tipo }) => {
        if (tipo === 'caiu') this.placar.errou();
        if (tipo === 'seguro') this.placar.novoTrecho();
        if (tipo === 'chegou') this.placar.chegou();
      },
    });
    new BarraAventura(this);
    this.placar = new PlacarTeste(this);
  }

  override update(_agora: number, ms: number): void {
    this.percurso.atualizar(ms);
    this.janelas.tilePositionX = this.percurso.deslocado.x * 0.4;
    this.placar.atualizar(ms);
  }
}
