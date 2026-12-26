import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import { CENAS } from '../scenes/cenas';
import { type ItemId, MEDIDAS_AVENTURA, type ObjetivoId, objetivoDe } from '../systems/aventura';
import { salvamento } from '../systems/salvamento';
import { Botao } from './Botao';
import { criarBotaoInicio } from './botaoInicio';
import { criarBotaoSom } from './botaoSom';
import { abrirPainel } from './Painel';
import { CORES, FONTES } from './tema';

const FRENTE = 20;

/** Botões do alto da tela: início, caderno de pistas, bolsinha e som. Também anuncia o objetivo. */
export class BarraAventura {
  readonly botoes: Botao[];
  /** Item que a história está pedindo; a bolsinha mostra o botão "Mostrar" nele. */
  pedido: ItemId | null = null;
  private readonly caderno: Botao;
  private readonly bolsinha: Botao;
  private readonly faixa: Phaser.GameObjects.Container;
  private readonly textoFaixa: Phaser.GameObjects.Text;

  constructor(private readonly cena: Phaser.Scene) {
    const abrirCaderno = () => {
      this.pulsar(this.caderno, false);
      abrirPainel(cena, CENAS.caderno);
    };
    const abrirBolsinha = () => abrirPainel(cena, CENAS.bolsinha, { pedido: this.pedido });
    this.caderno = new Botao(cena, { x: 976, y: 84, icone: 'icone-caderno', cor: CORES.creme, aoTocar: abrirCaderno });
    this.bolsinha = new Botao(cena, { x: 1086, y: 84, icone: 'icone-bolsinha', cor: CORES.creme, aoTocar: abrirBolsinha });
    this.botoes = [criarBotaoInicio(cena), this.caderno, this.bolsinha, criarBotaoSom(cena)];
    for (const botao of this.botoes) botao.setDepth(FRENTE);
    cena.input.keyboard?.on('keydown-C', abrirCaderno);
    cena.input.keyboard?.on('keydown-B', abrirBolsinha);

    const fundo = cena.add.graphics();
    fundo.fillStyle(CORES.verde).fillRoundedRect(0, 0, 756, 88, 44);
    fundo.lineStyle(5, CORES.roxoEscuro).strokeRoundedRect(0, 0, 756, 88, 44);
    const alvo = cena.add.image(54, 44, 'alvo').setDisplaySize(58, 58);
    this.textoFaixa = cena.add
      .text(96, 44, '', {
        fontFamily: FONTES.normal,
        fontSize: MEDIDAS_AVENTURA.objetivo.tamanho,
        color: CORES.textoEscuro,
      })
      .setOrigin(0, 0.5);
    this.faixa = cena.add.container(152, 40, [fundo, alvo, this.textoFaixa]).setDepth(FRENTE).setVisible(false);
  }

  get posicaoBolsinha(): { x: number; y: number } {
    return { x: this.bolsinha.x, y: this.bolsinha.y };
  }

  /** Guarda o objetivo e o mostra em uma faixa por alguns segundos. */
  anunciar(objetivo: ObjetivoId): void {
    salvamento.gravarProgresso({ objetivo });
    this.textoFaixa.setText(objetivoDe(objetivo));
    this.cena.tweens.killTweensOf(this.faixa);
    this.faixa.setVisible(true).setY(-100);
    this.cena.tweens.add({ targets: this.faixa, y: 40, duration: 450, ease: 'Back.out' });
    this.cena.tweens.add({
      targets: this.faixa,
      y: -100,
      delay: ajustes.faixaObjetivoMs,
      duration: 300,
      onComplete: () => this.faixa.setVisible(false),
    });
    this.pulsar(this.caderno, true);
  }

  pulsarBolsinha(ligado: boolean): void {
    this.pulsar(this.bolsinha, ligado);
  }

  private pulsar(botao: Botao, ligado: boolean): void {
    this.cena.tweens.killTweensOf(botao);
    botao.setAngle(0);
    // Balança em vez de crescer, porque o toque já usa a escala do botão.
    if (ligado) this.cena.tweens.add({ targets: botao, angle: { from: -9, to: 9 }, duration: 260, yoyo: true, repeat: -1 });
  }
}
