import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import dadosFalas from '../data/falas-encontro.json';
import { tocarSom } from '../systems/audio';
import { type Fala, lerFalas } from '../systems/falas';
import { CENAS_SALVAS, type CenaSalva, salvamento } from '../systems/salvamento';
import { type Enquadramento, lerVisao, type Momento, type Visao } from '../systems/visaoFantasma';
import { criarBotaoInicio } from '../ui/botaoInicio';
import { criarBotaoSom } from '../ui/botaoSom';
import { Conversa } from '../ui/Conversa';
import { TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CORREDOR } from './corredor';

const FALAS = new Map<string, Fala>(lerFalas(dadosFalas).map((f) => [f.id, f]));
const X = { fantasma: 600, heroina: 850 } as const;
/** Longe o bastante para sair da tela. */
const FORA = CORREDOR.largura + 300;

/**
 * A heroína atravessa Seu Bartolomeu, e Violeta fica para trás.
 *
 * O que acontece está aqui e nunca muda. O jeito de contar vem em `visoes-fantasma.json`: outro ponto
 * de vista é outra visão lá, com uma chave de cena própria em `main.ts`.
 */
export class EncontroFantasma extends Phaser.Scene {
  private readonly visao: Visao;
  private conversa!: Conversa;
  private palco!: Phaser.GameObjects.Container;
  private heroina!: Phaser.GameObjects.Image;
  private fantasma!: Phaser.GameObjects.Image;
  private violeta!: Phaser.GameObjects.Image;
  private caderno!: Phaser.GameObjects.Image;
  private camera!: Enquadramento;
  private passo = -1;
  private readonly risos = new Map<Phaser.GameObjects.Image, Phaser.Tweens.Tween>();

  constructor(
    private readonly chave: CenaSalva,
    visao: Parameters<typeof lerVisao>[0],
  ) {
    super(chave);
    this.visao = lerVisao(visao, new Set(FALAS.keys()), CENAS_SALVAS);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: this.chave, fala: 0 });
    this.montarPalco();
    this.camera = { ...this.visao.enquadramento };
    this.enquadrar();

    this.conversa = new Conversa(this, () => this.avancar());
    criarBotaoInicio(this);
    criarBotaoSom(this);
    this.passo = -1;
    this.risos.clear();
    this.avancar();
    entrar(this);
  }

  private avancar(): void {
    const passo = this.visao.passos[++this.passo];
    if (!passo) {
      salvamento.gravarProgresso({ cena: this.visao.proxima, fala: this.visao.proximaParte ?? 0, prologoVisto: true });
      irPara(this, this.visao.proxima);
      return;
    }
    const fala = passo.fala === undefined ? undefined : FALAS.get(passo.fala);
    if (fala) this.conversa.mostrar(fala);
    else this.conversa.esconder();
    if (passo.violeta) this.violeta.setTexture(`violeta-${passo.violeta}`);
    const camera = passo.enquadramento ? this.deslizar(passo.enquadramento) : 0;
    const momento = passo.momento ? this.momentos[passo.momento]() : 0;
    if (!fala) this.time.delayedCall(Math.max(camera, momento), () => this.avancar());
  }

  private enquadrar(): void {
    const { x, y, zoom } = this.camera;
    this.palco.setScale(zoom).setPosition(TELA.largura / 2 - x * zoom, TELA.altura / 2 - y * zoom);
  }

  private deslizar(destino: Enquadramento): number {
    this.tweens.killTweensOf(this.camera);
    const duration = ajustes.cameraDiarioMs;
    this.tweens.add({ targets: this.camera, ...destino, duration, ease: 'Sine.inOut', onUpdate: () => this.enquadrar() });
    return duration;
  }

  /** Cada momento começa a animação e devolve quantos milissegundos ela dura. */
  private readonly momentos: Record<Momento, () => number> = {
    atravessa: () => {
      // Violeta toma coragem e vai chegando perto do fantasma, antes de alguém passar correndo.
      this.tweens.add({ targets: this.violeta, x: CORREDOR.violeta.coragem, delay: 300, duration: 1300, ease: 'Sine.inOut' });
      let atravessou = false;
      this.correrAte(X.heroina, {
        delay: 1600,
        duration: 1300,
        onUpdate: () => {
          if (atravessou || this.heroina.x < X.fantasma - 40) return;
          atravessou = true;
          tocarSom(this.game, 'risada');
          this.rir(this.fantasma, 'bartolomeu-ri');
          this.tweens.add({ targets: this.fantasma, scaleX: '*=1.18', duration: 90, yoyo: true, repeat: 3 });
        },
        onComplete: () => this.rir(this.heroina.setFlipX(true), 'heroina-ri'), // vira para o fantasma
      });
      return 3400;
    },
    caderno: () => {
      this.violeta.setTexture('violeta-susto');
      this.caderno.setPosition(this.violeta.x + 8, CORREDOR.chaoFundo - 62).setVisible(true);
      this.tweens.add({ targets: this.caderno, x: '+=26', angle: 96, duration: 520 });
      this.tweens.add({ targets: this.caderno, y: CORREDOR.chaoFundo - 6, duration: 520, ease: 'Bounce.out' });
      return 520;
    },
    acalma: () => {
      this.parar(this.heroina, 'heroina-acena');
      this.parar(this.fantasma, 'bartolomeu');
      return 0;
    },
    'fantasma-sai': () => {
      tocarSom(this.game, 'risada');
      this.heroina.setFlipX(false);
      this.tweens.add({ targets: this.fantasma, x: FORA, angle: 10, duration: 2200, ease: 'Quad.in' });
      return 2200;
    },
    'heroina-sai': () => {
      this.correrAte(FORA, { duration: 1700, ease: 'Quad.in' });
      // Um instante a mais com Violeta sozinha no corredor.
      return 2700;
    },
  };

  private montarPalco(): void {
    const { largura, altura, chaoFrente, chaoFundo, tamanhoFrente, tamanhoFundo } = CORREDOR;
    const figurante = (x: number, imagem: string) =>
      this.add.image(x, chaoFundo, imagem).setOrigin(0.5, 1).setDisplaySize(...tamanhoFundo);
    // Três trechos de corredor, para qualquer enquadramento ter cenário dos lados.
    const parede = this.add.tileSprite(-largura, 0, largura * 3, altura, 'corredor').setOrigin(0);
    this.violeta = figurante(CORREDOR.violeta.espera, 'violeta-espera');
    this.caderno = this.add.image(0, 0, 'caderno-roxo').setDisplaySize(21, 26).setVisible(false);
    this.fantasma = this.add
      .image(X.fantasma, chaoFrente - 20, 'bartolomeu')
      .setOrigin(0.5, 1)
      .setDisplaySize(204, 255)
      .setAlpha(0.88);
    this.tweens.add({ targets: this.fantasma, y: '-=16', duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.heroina = this.add
      .image(-300, chaoFrente, 'heroina-corre-1')
      .setOrigin(0.5, 0.95)
      .setDisplaySize(...tamanhoFrente);
    this.palco = this.add.container(0, 0, [
      parede,
      figurante(120, 'aluno-1'),
      figurante(205, 'aluno-2').setFlipX(true),
      figurante(1130, 'aluno-3'),
      this.violeta,
      this.caderno,
      this.fantasma,
      this.heroina,
    ]);
  }

  private correrAte(x: number, opcoes: Omit<Phaser.Types.Tweens.TweenBuilderConfig, 'targets' | 'x'>): void {
    const { onComplete } = opcoes;
    let quadro = 0;
    const passos = this.time.addEvent({
      delay: 110,
      loop: true,
      callback: () => this.heroina.setTexture(`heroina-corre-${1 + (quadro++ % 3)}`),
    });
    this.tweens.add({
      ...opcoes,
      targets: this.heroina,
      x,
      onComplete: (...args) => {
        passos.remove();
        onComplete?.apply(this, args);
      },
    });
  }

  private rir(quem: Phaser.GameObjects.Image, imagem: string): void {
    quem.setTexture(imagem);
    const balanco = this.tweens.add({ targets: quem, angle: { from: -4, to: 4 }, duration: 130, yoyo: true, repeat: -1 });
    this.risos.set(quem, balanco);
  }

  private parar(quem: Phaser.GameObjects.Image, imagem: string): void {
    this.risos.get(quem)?.remove();
    quem.setTexture(imagem).setAngle(0);
  }
}
