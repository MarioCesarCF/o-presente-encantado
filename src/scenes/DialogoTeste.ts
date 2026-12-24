import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import config from '../data/config.json';
import dados from '../data/falas-teste.json';
import { type Fala, lerFalas } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { Botao } from '../ui/Botao';
import { criarBotaoSom } from '../ui/botaoSom';
import { CaixaFala } from '../ui/CaixaFala';
import { CORES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

/** Conversa de teste da Fase 0. O prólogo ocupa o lugar dela na Fase 1. */
export class DialogoTeste extends Phaser.Scene {
  private readonly falas: Fala[] = lerFalas(dados);
  private caixa!: CaixaFala;
  private atual = 0;
  private liberadaEm = 0;

  constructor() {
    super(CENAS.dialogoTeste);
  }

  create(): void {
    this.add.image(TELA.largura / 2, TELA.altura / 2, 'fundo-escola');
    // Fica atrás dos botões: tocar em qualquer outro lugar avança a fala.
    this.add
      .zone(0, 0, TELA.largura, TELA.altura)
      .setOrigin(0)
      .setInteractive()
      .on(Phaser.Input.Events.POINTER_DOWN, () => this.avancar());
    this.input.keyboard?.on('keydown', (evento: KeyboardEvent) => {
      if (evento.repeat || ![' ', 'Enter', 'ArrowRight'].includes(evento.key)) return;
      evento.preventDefault();
      this.avancar();
    });

    this.caixa = new CaixaFala(this, config.nomePadrao);
    new Botao(this, {
      x: 84,
      y: 84,
      icone: 'icone-inicio',
      cor: CORES.lilas,
      aoTocar: () => irPara(this, CENAS.titulo),
    });
    criarBotaoSom(this);

    const salva = salvamento.lerProgresso()?.fala ?? 0;
    this.mostrar(salva < this.falas.length ? salva : 0);
    entrar(this);
  }

  private avancar(): void {
    // Evita que um toque duplo sem querer pule uma fala.
    if (this.time.now < this.liberadaEm) return;
    if (this.atual + 1 < this.falas.length) {
      this.mostrar(this.atual + 1);
    } else {
      salvamento.apagarProgresso();
      irPara(this, CENAS.titulo);
    }
  }

  private mostrar(indice: number): void {
    const fala = this.falas[indice];
    if (!fala) return;
    this.atual = indice;
    this.liberadaEm = this.time.now + ajustes.esperaEntreFalasMs;
    this.caixa.mostrar(fala);
    salvamento.gravarProgresso({ cena: CENAS.dialogoTeste, fala: indice });
  }
}
