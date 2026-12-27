import Phaser from 'phaser';
import dadosFalas from '../data/falas-torre.json';
import type { Animal } from '../systems/animais';
import { tocarSom } from '../systems/audio';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { criarBicho, criarBolha } from '../ui/bichoParado';
import { Conversa } from '../ui/Conversa';
import { type Desafio, DESAFIOS_TORRE, type Percurso } from '../ui/desafios';
import { TELA } from '../ui/tema';
import { transformar } from '../ui/transformacao';
import { entrar, irPara } from '../ui/transicao';
import { PASSAGENS, SUBIR } from './CaminhoParede';
import { CENAS } from './cenas';
import { CORREDOR } from './corredor';

const falaDe = buscarFalas(dadosFalas);
const LUGAR_HEROINA = 480;
/** Na frente dos botões do percurso e atrás da caixa de fala. */
const FRENTE_CANTINHO = 9;

/**
 * A heroína sobe até o quarto secreto pelo caminho do bicho que escolheu na aula.
 * O salvamento guarda a parte: 0 é na frente da parede, e de 1 em diante, o ponto seguro.
 */
export class Torre extends Phaser.Scene {
  private percurso: Percurso | null = null;
  private desvio: ReturnType<Desafio['montar']>['desvio'];
  private fundo!: Phaser.GameObjects.TileSprite;
  private moverFundo!: Desafio['moverFundo'];
  private conversa!: Conversa;
  /** No cantinho dos ratinhos, o percurso espera. */
  private visitando = false;

  constructor() {
    super(CENAS.torre);
  }

  create(): void {
    const { cena, fala, animal: guardado } = salvamento.lerPartida();
    const animal = guardado ?? 'gata';
    const parte = cena === CENAS.torre && fala <= DESAFIOS_TORRE[animal].pontos ? fala : 0;
    this.percurso = null;
    this.desvio = undefined;
    this.visitando = false;
    salvamento.gravarProgresso({ cena: CENAS.torre, fala: parte, animal });

    if (parte > 0) this.montarSubida(animal, parte);
    const palco = parte > 0 ? null : this.montarParede();
    this.conversa = new Conversa(this);
    const barra = new BarraAventura(this);
    if (palco) this.virar(animal, palco);
    else barra.anunciar('subir-torre');
    entrar(this);
  }

  override update(_agora: number, ms: number): void {
    if (!this.percurso || this.visitando) return;
    this.percurso.atualizar(ms);
    const { x, y } = this.moverFundo(this.percurso.deslocado);
    this.fundo.setTilePosition(x, y);
    if (this.desvio?.entrou()) this.visitarCantinho();
  }

  private dizer(ids: string[], aoTerminar: () => void): void {
    this.conversa.dizer(ids.map(falaDe), aoTerminar);
  }

  // --- Na frente da parede ---

  private montarParede(): Phaser.GameObjects.Container {
    return this.add.container(0, -SUBIR, [this.add.image(0, 0, 'parede-torre').setOrigin(0)]);
  }

  private virar(animal: Animal, palco: Phaser.GameObjects.Container): void {
    const { chaoFrente, tamanhoFrente } = CORREDOR;
    const heroina = this.add
      .image(LUGAR_HEROINA, chaoFrente, 'heroina-parada')
      .setOrigin(0.5, 0.95)
      .setDisplaySize(...tamanhoFrente);
    palco.add(heroina);
    const bicho = criarBicho(palco, animal, LUGAR_HEROINA, chaoFrente).setVisible(false);
    this.conversa.aoMostrar = ({ expressao }) => heroina.setTexture(heroinaDePe(expressao));
    this.dizer(['torre-01'], () =>
      transformar(this, heroina, bicho, () => {
        const bolha = criarBolha(animal, bicho);
        this.dizer([`torre-${animal}-01`], () => this.entrarNaPassagem(animal, bicho, bolha));
      }),
    );
  }

  /** O bicho encolhe até sumir na passagem dele. */
  private entrarNaPassagem(animal: Animal, bicho: Phaser.GameObjects.Image, bolha: Phaser.GameObjects.Image | null): void {
    const { x, y } = PASSAGENS[animal];
    const alvos = bolha ? [bicho, bolha] : [bicho];
    this.tweens.killTweensOf(alvos);
    if (animal === 'coruja') bicho.setTexture('coruja-voa-2');
    tocarSom(this.game, 'pulo');
    this.tweens.add({ targets: alvos, x, y, scaleX: '*=0.25', scaleY: '*=0.25', duration: 1100, ease: 'Sine.in' });
    this.time.delayedCall(1100, () => this.seguirPara(1));
  }

  // --- A subida ---

  private montarSubida(animal: Animal, parte: number): void {
    const { fundo, moverFundo, pontos } = DESAFIOS_TORRE[animal];
    this.fundo = this.add.tileSprite(0, 0, TELA.largura, TELA.altura, fundo).setOrigin(0);
    this.moverFundo = moverFundo;
    const { percurso, desvio, fim } = DESAFIOS_TORRE[animal].montar(this, parte - 1, {
      aoSalvar: (ponto) => salvamento.gravarProgresso({ fala: ponto + 1 }),
      aoChegar: () => {
        percurso.controles.ligados = false;
        // A gata ainda anda até o buraquinho.
        this.time.delayedCall(1500, () => {
          if (fim < pontos) this.seguirPara(fim + 1);
          else this.dizer([`torre-${animal}-chegou`], () => irPara(this, CENAS.quartoSecreto));
        });
      },
    });
    this.percurso = percurso;
    this.desvio = desvio;
  }

  private seguirPara(parte: number): void {
    salvamento.gravarProgresso({ fala: parte });
    irPara(this, CENAS.torre);
  }

  /** Surpresa fora do caminho: os ratinhos estão tomando chá. */
  private visitarCantinho(): void {
    this.visitando = true;
    this.percurso!.controles.ligados = false;
    tocarSom(this.game, 'plim');
    const quarto = this.add.container(0, 0, [this.add.image(0, 0, 'cantinho').setOrigin(0)]);
    quarto.setDepth(FRENTE_CANTINHO).setAlpha(0);
    const gata = criarBicho(quarto, 'gata', 330, 440);
    gata.setDisplaySize(gata.displayWidth * 1.4, gata.displayHeight * 1.4);
    const mostrar = (alpha: number, onComplete: () => void) =>
      this.tweens.add({ targets: quarto, alpha, duration: 400, onComplete });
    mostrar(1, () =>
      this.dizer(['cantinho-01', 'cantinho-02', 'cantinho-03'], () => {
        this.desvio!.voltar();
        mostrar(0, () => {
          quarto.destroy();
          this.percurso!.controles.ligados = true;
          this.visitando = false;
        });
      }),
    );
  }
}
