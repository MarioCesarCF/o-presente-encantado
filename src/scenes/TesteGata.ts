import Phaser from 'phaser';
import dados from '../data/fase-gata-aula.json';
import { type EventoGata, lerFaseGata } from '../systems/plataforma';
import { BarraAventura } from '../ui/BarraAventura';
import { PercursoGata } from '../ui/percursoGata';
import { CORES, FONTES, TELA } from '../ui/tema';

const MEIO = TELA.largura / 2;

// Ferramenta de quem faz o jogo, fora do build publicado: por isso os textos ficam aqui e não no JSON.
/** O percurso da aula com o tempo e as quedas de cada trecho, para calibrar. */
export class TesteGata extends Phaser.Scene {
  private percurso!: PercursoGata;
  private janelas!: Phaser.GameObjects.TileSprite;
  private placar!: Phaser.GameObjects.Text;
  private trechos: { ms: number; quedas: number }[] = [];
  private acabou = false;

  create(): void {
    this.trechos = [{ ms: 0, quedas: 0 }];
    this.acabou = false;
    this.add.rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, 0xf6dfc0);
    this.janelas = this.add.tileSprite(0, 150, TELA.largura, 250, 'janela').setOrigin(0).setAlpha(0.35);
    this.percurso = new PercursoGata(this, lerFaseGata(dados), { aoAcontecer: (evento) => this.anotar(evento) });
    new BarraAventura(this);
    this.placar = this.add
      .text(MEIO - 80, 70, '', { fontFamily: FONTES.normal, fontSize: 28, color: CORES.textoEscuro, align: 'center' })
      .setOrigin(0.5);
  }

  override update(_agora: number, ms: number): void {
    this.percurso.atualizar(ms);
    this.janelas.tilePositionX = this.percurso.deslocado.x * 0.4;
    const trecho = this.trechos.at(-1);
    if (trecho && !this.acabou) trecho.ms += ms;
    const total = this.trechos.reduce((soma, t) => soma + t.ms, 0);
    const linhas = this.trechos.map((t, i) => `T${i + 1}: ${segundos(t.ms)}, ${t.quedas} q`);
    this.placar.setText(`${this.acabou ? 'Chegou! ' : ''}Total ${segundos(total)}\n${linhas.join('  ·  ')}`);
  }

  private anotar(evento: EventoGata): void {
    if (this.acabou) return;
    if (evento.tipo === 'caiu') this.trechos.at(-1)!.quedas++;
    if (evento.tipo === 'seguro') this.trechos.push({ ms: 0, quedas: 0 });
    if (evento.tipo !== 'chegou') return;
    this.acabou = true;
    this.add
      .text(MEIO, 200, 'Jogar de novo', {
        fontFamily: FONTES.forte,
        fontSize: 44,
        color: CORES.textoEscuro,
        backgroundColor: '#ffc93c',
        padding: { x: 36, y: 20 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.POINTER_UP, () => this.scene.restart());
  }
}

function segundos(ms: number): string {
  return `${Math.round(ms / 1000)} s`;
}
