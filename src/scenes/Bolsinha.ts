import textos from '../data/textos.json';
import { type ItemId, itemDe } from '../systems/aventura';
import { salvamento } from '../systems/salvamento';
import { Botao } from '../ui/Botao';
import { criarCartaoItem } from '../ui/cartaoItem';
import { type DadosPainel, Painel } from '../ui/Painel';
import { CORES, FONTES, TELA } from '../ui/tema';
import { CENAS } from './cenas';

const MEIO = TELA.largura / 2;
const ESPACOS = 8;

/** O que chega à cena quando a jogadora toca em "Mostrar". */
export interface RespostaBolsinha {
  mostrou?: ItemId;
}

export class Bolsinha extends Painel {
  constructor() {
    super(CENAS.bolsinha);
  }

  create({ origem, pedido }: DadosPainel & { pedido: ItemId | null }): void {
    this.montar(origem, textos.bolsinha, CORES.rosa);
    const { itens } = salvamento.lerPartida();
    const botoes = [];
    for (let i = 0; i < ESPACOS; i++) {
      const x = MEIO - 330 + (i % 4) * 220;
      const y = 280 + Math.floor(i / 4) * 210;
      const item = itens[i];
      if (item) {
        const espaco = new Botao(this, {
          x,
          y,
          icone: itemDe(item).imagem,
          lado: 180,
          aoTocar: () => this.ampliar(item, pedido),
        });
        if (item === pedido) this.tweens.add({ targets: espaco, angle: { from: -4, to: 4 }, duration: 300, yoyo: true, repeat: -1 });
        botoes.push(espaco);
      } else {
        this.add.graphics().lineStyle(5, CORES.roxoEscuro, 0.25).strokeRoundedRect(x - 90, y - 90, 180, 180, 28);
      }
    }
    if (itens.length === 0) {
      this.add
        .text(MEIO, 624, textos.bolsinhaVazia, { fontFamily: FONTES.normal, fontSize: 40, color: CORES.textoEscuro })
        .setOrigin(0.5);
    }
    this.navegacao.usar([...botoes, this.botaoFechar]);
  }

  private ampliar(item: ItemId, pedido: ItemId | null): void {
    this.tweens.killAll();
    for (const parte of [...this.children.list]) parte.destroy();
    this.add
      .rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.75)
      .setInteractive();
    criarCartaoItem(this, MEIO, 270, item);
    const mostra = item === pedido;
    const brinca = item === 'leque' && !pedido;
    const doisBotoes = mostra || brinca;
    const botoes = [
      new Botao(this, {
        x: doisBotoes ? MEIO - 205 : MEIO,
        y: 540,
        largura: 370,
        icone: 'icone-voltar',
        texto: textos.voltar,
        cor: doisBotoes ? CORES.lilas : CORES.dourado,
        aoTocar: () => this.fechar(),
      }),
    ];
    if (mostra) {
      const resposta: RespostaBolsinha = { mostrou: item };
      botoes.push(
        new Botao(this, {
          x: MEIO + 205,
          y: 540,
          largura: 370,
          icone: 'icone-jogar',
          texto: item === 'leque' ? textos.usar : textos.mostrar,
          aoTocar: () => this.fechar(resposta),
        }),
      );
    }
    if (brinca) {
      botoes.push(
        new Botao(this, {
          x: MEIO + 205,
          y: 540,
          largura: 370,
          icone: 'icone-jogar',
          texto: textos.brincar,
          aoTocar: () => this.brincar(),
        }),
      );
    }
    this.navegacao.usar(botoes);
  }

  /** Troca a bolsinha pelo treino. A cena de baixo continua parada até ele fechar. */
  private brincar(): void {
    this.scene.launch(CENAS.treinoLivre, { origem: this.origem });
    this.scene.stop();
  }
}
