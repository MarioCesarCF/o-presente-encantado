import Phaser from 'phaser';
import { CORES, FONTES, TELA } from '../ui/tema';

const MEIO = TELA.largura / 2;

// Ferramenta de quem faz o jogo, fora do build publicado: por isso os textos ficam aqui e não no JSON.
/** Tempo e erros de cada trecho, para calibrar os percursos de teste. */
export class PlacarTeste {
  private readonly texto: Phaser.GameObjects.Text;
  private readonly trechos = [{ ms: 0, erros: 0 }];
  private acabou = false;

  constructor(private readonly cena: Phaser.Scene) {
    this.texto = cena.add
      .text(MEIO - 80, 70, '', {
        fontFamily: FONTES.normal,
        fontSize: 28,
        color: CORES.textoEscuro,
        backgroundColor: '#fff8e7',
        padding: { x: 14, y: 4 },
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(20);
  }

  errou(): void {
    if (!this.acabou) this.trechos.at(-1)!.erros++;
  }

  novoTrecho(): void {
    if (!this.acabou) this.trechos.push({ ms: 0, erros: 0 });
  }

  chegou(): void {
    if (this.acabou) return;
    this.acabou = true;
    this.cena.add
      .text(MEIO, 200, 'Jogar de novo', {
        fontFamily: FONTES.forte,
        fontSize: 44,
        color: CORES.textoEscuro,
        backgroundColor: '#ffc93c',
        padding: { x: 36, y: 20 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.POINTER_UP, () => this.cena.scene.restart());
  }

  atualizar(ms: number): void {
    if (!this.acabou) this.trechos.at(-1)!.ms += ms;
    const total = this.trechos.reduce((soma, t) => soma + t.ms, 0);
    const linhas = this.trechos.map((t, i) => `T${i + 1}: ${segundos(t.ms)}, ${t.erros} x`);
    this.texto.setText(`${this.acabou ? 'Chegou! ' : ''}Total ${segundos(total)}\n${linhas.join('  ·  ')}`);
  }
}

function segundos(ms: number): string {
  return `${Math.round(ms / 1000)} s`;
}
