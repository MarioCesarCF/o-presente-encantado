import Phaser from 'phaser';
import dados from '../data/corrida.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { Corrida, type EventoCorrida, lerPercurso, OBSTACULOS } from '../systems/corrida';
import { salvamento } from '../systems/salvamento';
import { criarBotaoInicio } from '../ui/botaoInicio';
import { criarBotaoSom } from '../ui/botaoSom';
import { CORES, FONTES, TELA } from '../ui/tema';
import { aoTocarNaTela } from '../ui/toqueNaTela';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';
import { CORREDOR } from './corredor';

const X_HEROINA = 330;
const PASSOS = ['heroina-corre-1', 'heroina-corre-2', 'heroina-corre-3', 'heroina-corre-2'];
const PIXELS_POR_PASSO = 48;

/** A heroína corre sozinha pelo corredor e a jogadora toca para pular. */
export class CorridaCorredor extends Phaser.Scene {
  private readonly percurso = lerPercurso(dados);
  private corrida!: Corrida;
  private parede!: Phaser.GameObjects.TileSprite;
  private andando!: Phaser.GameObjects.Container;
  private obstaculos: Phaser.GameObjects.Image[] = [];
  private heroina!: Phaser.GameObjects.Image;
  private sombra!: Phaser.GameObjects.Ellipse;
  private ajuda!: Phaser.GameObjects.Container;
  private opa!: Phaser.GameObjects.Text;

  constructor() {
    super(CENAS.corrida);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: CENAS.corrida, fala: 0 });
    this.corrida = new Corrida(this.percurso);

    this.parede = this.add.tileSprite(0, 0, TELA.largura, CORREDOR.altura, 'corredor').setOrigin(0);
    this.andando = this.add.container();
    for (const { quem, x } of dados.figurantes) {
      this.andando.add(
        this.add.image(x, CORREDOR.chaoFundo, quem).setOrigin(0.5, 1).setDisplaySize(...CORREDOR.tamanhoFundo),
      );
    }
    this.obstaculos = this.percurso.obstaculos.map(({ tipo, x }) => {
      const { largura } = OBSTACULOS[tipo];
      return this.add.image(x, CORREDOR.chaoFrente + 6, tipo).setOrigin(0.5, 1).setDisplaySize(largura + 8, largura + 8);
    });
    this.andando.add(this.obstaculos);
    this.sombra = this.add.ellipse(X_HEROINA, CORREDOR.chaoFrente + 2, 100, 18, CORES.roxoEscuro, 0.3);
    this.heroina = this.add
      .image(X_HEROINA, CORREDOR.chaoFrente, 'heroina-corre-1')
      .setOrigin(0.5, 0.95)
      .setDisplaySize(...CORREDOR.tamanhoFrente);
    this.opa = this.add
      .text(X_HEROINA + 60, 340, textos.tropeco, this.estilo(56))
      .setOrigin(0.5)
      .setAlpha(0);
    this.ajuda = this.criarAjuda();

    aoTocarNaTela(this, [' ', 'ArrowUp', 'Enter'], () => this.corrida.tocar());
    criarBotaoInicio(this);
    criarBotaoSom(this);
    this.posicionar();
    entrar(this);
  }

  override update(_tempo: number, ms: number): void {
    for (const evento of this.corrida.atualizar(ms)) this.reagir(evento);
    this.posicionar();
  }

  private reagir(evento: EventoCorrida): void {
    switch (evento.tipo) {
      case 'ensinou':
        this.ajuda.setVisible(true);
        break;
      case 'pulou':
        this.ajuda.setVisible(false);
        tocarSom(this.game, 'pulo');
        break;
      case 'tropecou':
        this.tropecar(this.obstaculos[evento.obstaculo]);
        break;
      case 'chegou':
        irPara(this, CENAS.encontro);
        break;
    }
  }

  private tropecar(obstaculo?: Phaser.GameObjects.Image): void {
    tocarSom(this.game, 'tropeco');
    this.tweens.add({ targets: this.heroina, angle: { from: 22, to: 0 }, duration: 650, ease: 'Elastic.out' });
    this.tweens.killTweensOf(this.opa);
    this.opa.setAlpha(1).setY(340);
    this.tweens.add({ targets: this.opa, y: 280, alpha: 0, duration: 800, ease: 'Quad.in' });
    if (!obstaculo) return;
    // O obstáculo sai rolando para a frente e some.
    obstaculo.setOrigin(0.5).setY(obstaculo.y - obstaculo.displayHeight / 2);
    this.tweens.add({ targets: obstaculo, x: '+=520', angle: 540, duration: 1100, ease: 'Quad.out' });
    this.tweens.add({ targets: obstaculo, y: '-=130', duration: 260, yoyo: true, ease: 'Quad.out' });
    this.tweens.add({ targets: obstaculo, alpha: 0, delay: 800, duration: 300 });
  }

  private posicionar(): void {
    const { x, altura, noAr, ensinando } = this.corrida;
    const deslocado = x - X_HEROINA;
    this.parede.tilePositionX = deslocado;
    this.andando.x = -deslocado;
    this.heroina.y = CORREDOR.chaoFrente - altura;
    this.sombra.setScale(1 - altura / 400);
    const passo = PASSOS[Math.floor(x / PIXELS_POR_PASSO) % PASSOS.length] ?? 'heroina-corre-1';
    this.heroina.setTexture(noAr ? 'heroina-pula' : ensinando ? 'heroina-parada' : passo);
  }

  /** Mãozinha tocando na tela, com uma seta de pulo por cima do balde. */
  private criarAjuda(): Phaser.GameObjects.Container {
    const texto = this.add.text(TELA.largura / 2, 200, textos.toqueParaPular, this.estilo(68)).setOrigin(0.5);
    const arco = this.add.graphics();
    arco.lineStyle(18, CORES.roxoEscuro).beginPath().arc(545, 470, 170, Math.PI * 1.08, Math.PI * 1.9).strokePath();
    arco.lineStyle(10, CORES.dourado).beginPath().arc(545, 470, 170, Math.PI * 1.08, Math.PI * 1.9).strokePath();
    arco.fillStyle(CORES.dourado).fillTriangle(680, 420, 737, 408, 719, 464);
    arco.lineStyle(5, CORES.roxoEscuro).strokeTriangle(680, 420, 737, 408, 719, 464);
    const onda = this.add.circle(940, 395, 44).setStrokeStyle(10, CORES.dourado);
    const mao = this.add.image(940, 400, 'mao').setOrigin(0.45, 0.05).setDisplaySize(150, 180);
    this.tweens.add({ targets: mao, y: 440, scale: '*=0.92', duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: onda, scale: { from: 0.4, to: 1.7 }, alpha: { from: 1, to: 0 }, duration: 840, repeat: -1 });
    return this.add.container(0, 0, [arco, onda, mao, texto]).setVisible(false);
  }

  private estilo(tamanho: number): Phaser.Types.GameObjects.Text.TextStyle {
    return {
      fontFamily: FONTES.forte,
      fontSize: tamanho,
      color: '#ffc93c',
      stroke: CORES.textoEscuro,
      strokeThickness: 14,
    };
  }
}
