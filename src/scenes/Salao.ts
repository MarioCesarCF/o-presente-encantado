import Phaser from 'phaser';
import dadosFalas from '../data/falas-salao.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { combina, type Fantasma, FANTASMAS, PISTAS_SALAO, quemFica } from '../systems/fantasmas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Conversa } from '../ui/Conversa';
import { criarMao } from '../ui/mao';
import { type Escolhivel, NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { tornarTocavel } from '../ui/tocavel';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const MEIO = TELA.largura / 2;
const CHAO = 462;
const LUGAR_HEROINA = 135;
const falaDe = buscarFalas(dadosFalas);

interface Convidado {
  fantasma: Fantasma;
  imagem: Phaser.GameObjects.Image;
  escolha: Escolhivel;
}

/**
 * Três fantasmas contam como era quem viu a magia antiga. A cada pista, a jogadora toca em quem não
 * combina, até sobrar a Dona Filó. O salvamento guarda quantas pistas já foram resolvidas.
 */
export class Salao extends Phaser.Scene {
  private parte = 0;
  private convidados: Convidado[] = [];
  /** O que um toque em um fantasma faz agora. */
  private aoTocar: (convidado: Convidado) => void = () => {};
  private heroina!: Phaser.GameObjects.Image;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private navegacao!: NavegacaoTeclado;
  private cartoes: Phaser.GameObjects.Image[] = [];
  private balao: Phaser.GameObjects.Container | null = null;
  private pergunta: Phaser.GameObjects.Container | null = null;

  constructor() {
    super(CENAS.salao);
  }

  create(): void {
    const { cena, fala } = salvamento.lerPartida();
    this.parte = cena === CENAS.salao && fala <= PISTAS_SALAO.length ? fala : 0;
    salvamento.gravarProgresso({ cena: CENAS.salao, fala: this.parte, objetivo: 'descobrir-fantasma' });
    this.cartoes = [];
    this.balao = null;
    this.pergunta = null;

    this.add.image(MEIO, TELA.altura / 2, 'salao');
    this.heroina = this.add.image(LUGAR_HEROINA, CHAO, 'heroina-parada').setOrigin(0.5, 0.965).setDisplaySize(153, 230);
    const emJogo = quemFica(PISTAS_SALAO.slice(0, this.parte));
    const todos = FANTASMAS.map((fantasma) => this.convidar(fantasma));
    this.convidados = todos.filter(({ fantasma }) => emJogo.includes(fantasma));
    for (const convidado of todos) if (!this.convidados.includes(convidado)) this.servirBrigadeiro(convidado);

    this.conversa = new Conversa(this);
    this.conversa.aoMostrar = ({ expressao }) => this.heroina.setTexture(heroinaDePe(expressao));
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);
    for (let i = 0; i < this.parte; i++) this.guardarCartao(i);

    if (this.parte > 0) this.seguir();
    else {
      this.dizer(['salao-chegada-01', 'salao-chegada-02', 'salao-chegada-03', 'salao-chegada-04'], () => {
        this.barra.anunciar('descobrir-fantasma');
        this.seguir();
      });
    }
    entrar(this);
  }

  private convidar(fantasma: Fantasma): Convidado {
    const imagem = this.add.image(fantasma.x, CHAO - 6, fantasma.id).setOrigin(0.5, 1).setDisplaySize(180, 225);
    const convidado: Convidado = {
      fantasma,
      imagem,
      escolha: tornarTocavel(this, imagem, () => this.aoTocar(convidado)),
    };
    const duration = 1100 + (fantasma.x % 7) * 60; // cada um flutua no seu ritmo
    this.tweens.add({ targets: imagem, y: '-=10', duration, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return convidado;
  }

  private dizer(ids: string[], aoTerminar: () => void): void {
    this.navegacao.usar([]);
    this.conversa.dizer(ids.map(falaDe), aoTerminar);
  }

  private liberarToques(): void {
    this.navegacao.usar([...this.barra.botoes, ...this.convidados.map((c) => c.escolha)]);
  }

  /** Próxima pista ou, quando elas acabam, a descoberta. */
  private seguir(): void {
    const pista = PISTAS_SALAO[this.parte];
    if (pista) this.procurarPista(pista.quemConta);
    else this.descobrir();
  }

  // --- Ouvir ---

  private procurarPista(quemConta: string): void {
    const { x } = this.convidados.find((c) => c.fantasma.id === quemConta)!.imagem;
    this.balao = this.criarBalao(x);
    this.aoTocar = ({ fantasma }) => {
      if (fantasma.id === quemConta) this.contarPista();
      else this.dizer([`${fantasma.id}-conversa`], () => this.liberarToques());
    };
    this.liberarToques();
  }

  /** Balão "!" em cima de quem tem uma pista. Na primeira vez, com a mãozinha. */
  private criarBalao(x: number): Phaser.GameObjects.Container {
    const desenho = this.add.graphics();
    desenho.fillStyle(CORES.dourado).lineStyle(5, CORES.roxoEscuro);
    desenho.fillTriangle(-12, 26, 12, 26, 0, 46).fillCircle(0, 0, 32).strokeCircle(0, 0, 32);
    const sinal = this.add
      .text(0, 2, '!', { fontFamily: FONTES.forte, fontSize: 52, color: CORES.textoEscuro })
      .setOrigin(0.5);
    const balao = this.add.container(x, 190, [desenho, sinal]);
    this.tweens.add({ targets: balao, y: '-=12', duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (this.parte > 0) return balao;
    const mao = criarMao(this, x + 20, 330);
    balao.once(Phaser.GameObjects.Events.DESTROY, () => mao.destroy());
    return balao;
  }

  private contarPista(): void {
    const { marca } = PISTAS_SALAO[this.parte]!;
    this.balao?.destroy();
    this.balao = null;
    this.dizer([`pista-${marca}`], () => {
      tocarSom(this.game, 'guardar');
      this.guardarCartao(this.parte);
      this.eliminar();
    });
  }

  /** Cartão com o desenho da pista, que fica no alto até o fim. */
  private guardarCartao(indice: number): void {
    const { marca } = PISTAS_SALAO[indice]!;
    const cartao = this.add.image(MEIO + (indice - 1) * 160 - 110, 84, `pista-${marca}`).setDisplaySize(140, 98);
    this.cartoes[indice] = cartao;
  }

  // --- Eliminar ---

  private eliminar(): void {
    const pista = PISTAS_SALAO[this.parte]!;
    this.pergunta = this.criarPergunta(pista.marca);
    this.aoTocar = (convidado) => {
      const { id } = convidado.fantasma;
      if (combina(convidado.fantasma, pista)) {
        this.lembrarCartao();
        this.dizer([`${id}-fica-${pista.marca}`], () => this.liberarToques());
        return;
      }
      tocarSom(this.game, 'plim');
      this.convidados = this.convidados.filter((c) => c !== convidado);
      this.servirBrigadeiro(convidado);
      this.dizer([`${id}-sai`], () => {
        if (this.convidados.every((c) => combina(c.fantasma, pista))) this.concluirPista();
        else this.liberarToques();
      });
    };
    this.liberarToques();
  }

  /** A pergunta vem com o desenho da pista riscado: é para tocar em quem não combina. */
  private criarPergunta(marca: keyof typeof textos.quemNao): Phaser.GameObjects.Container {
    const texto = this.add
      .text(60, 0, textos.quemNao[marca], {
        fontFamily: FONTES.forte,
        fontSize: 48,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 12,
      })
      .setOrigin(0.5);
    const x = 60 - texto.width / 2 - 70;
    const desenho = this.add.image(x, 0, `pista-${marca}`).setDisplaySize(100, 70);
    const risco = this.add.graphics();
    risco.lineStyle(16, CORES.branco).lineBetween(x - 44, 30, x + 44, -30);
    risco.lineStyle(9, 0xd8434f).lineBetween(x - 44, 30, x + 44, -30);
    return this.add.container(MEIO + 60, 186, [desenho, risco, texto]).setDepth(8);
  }

  private lembrarCartao(): void {
    const cartao = this.cartoes[this.parte];
    tocarSom(this.game, 'pulo');
    if (!cartao || this.tweens.isTweening(cartao)) return;
    this.tweens.add({ targets: cartao, angle: { from: -8, to: 8 }, duration: 110, yoyo: true, repeat: 3, onComplete: () => cartao.setAngle(0) });
  }

  /** Quem não combina continua no lugar, só que ocupado com a sobremesa. */
  private servirBrigadeiro({ fantasma, imagem, escolha }: Convidado): void {
    imagem.disableInteractive().setAlpha(0.65);
    escolha.destacar(false);
    const mesa = this.add.image(0, 0, 'mesa').setOrigin(0.5, 1).setDisplaySize(140, 91);
    const doces = this.add.image(0, -84, 'brigadeiros').setOrigin(0.5, 0.9).setDisplaySize(96, 69);
    const mesinha = this.add.container(fantasma.x, CHAO + 14, [mesa, doces]).setScale(0);
    this.tweens.add({ targets: mesinha, scale: 1, duration: 350, ease: 'Back.out' });
  }

  private concluirPista(): void {
    this.pergunta?.destroy();
    this.pergunta = null;
    this.parte++;
    salvamento.gravarProgresso({ fala: this.parte });
    this.seguir();
  }

  // --- Sobrou a Dona Filó ---

  private descobrir(): void {
    this.aoTocar = () => {};
    tocarSom(this.game, 'puf');
    this.dizer(['salao-achou-01', 'salao-achou-02', 'salao-achou-03', 'salao-achou-04'], () =>
      // A caminhada até a parede é a etapa B da Fase 5.
      irPara(this, CENAS.fimCapitulo2),
    );
  }
}
