import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import dadosFalas from '../data/falas-duelo.json';
import quarto from '../data/quarto.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { EstadoDuelo, GESTO_DE, RODADAS } from '../systems/duelo';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import type { Abanada } from '../systems/spells/abanada';
import type { Ponto } from '../systems/spells/reconhecedor';
import { type Ataque, criarAtaque } from '../ui/ataques';
import { BarraAventura } from '../ui/BarraAventura';
import { Botao } from '../ui/Botao';
import { Conversa } from '../ui/Conversa';
import { simboloDe } from '../ui/demonstracao';
import { EfeitosFeiticos } from '../ui/efeitosFeiticos';
import { FAIXAS } from '../ui/rastro';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { TentativaFeitico } from '../ui/tentativaFeitico';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const A = ajustes.feiticos.aula;
const D = ajustes.duelo;
const falaDe = buscarFalas(dadosFalas);
const MEIO = TELA.largura / 2;
const CHAO = 462;
const HEROINA = 330;
const VIOLETA = 865;
/** Onde a mão levantada da Violeta fica. */
const MAO_VIOLETA = { x: VIOLETA - 46, y: CHAO - 132 };
const CABECA_HEROINA = { x: HEROINA, y: CHAO - 160 };
/** A estante desliza para mostrar a passagem. */
const ABRIR_ESTANTE = -170;
/** Atrás das duas e na frente do quarto. */
const FRENTE_ARCO = 1;

/**
 * Três rodadas de tinta, luz e vento no quarto da Violeta. Não existe derrota.
 * O salvamento guarda 0 na entrada e, depois, o número da rodada.
 */
export class Duelo extends Phaser.Scene {
  private estado!: EstadoDuelo;
  private heroina!: Phaser.GameObjects.Image;
  private violeta!: Phaser.GameObjects.Image;
  private efeitos!: EfeitosFeiticos;
  private tentativa!: TentativaFeitico;
  private ataque!: Ataque;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private navegacao!: NavegacaoTeclado;
  private balao: Phaser.GameObjects.Container | null = null;
  private cabelo: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super(CENAS.duelo);
  }

  create(): void {
    const { cena, fala } = salvamento.lerPartida();
    const parte = cena === CENAS.duelo && fala <= RODADAS.length ? fala : 0;
    salvamento.gravarProgresso({ cena: CENAS.duelo, fala: parte });
    this.estado = new EstadoDuelo(Math.max(0, parte - 1));
    this.balao = null;
    this.cabelo = null;

    this.add.image(0, 0, 'quarto').setOrigin(0);
    const estante = quarto.objetos.find(({ imagem }) => imagem === 'estante-quarto')!;
    const passagem = this.add
      .image(estante.x, estante.y + estante.altura / 2, 'passagem')
      .setOrigin(0.5, 1)
      .setDisplaySize(estante.largura - 16, estante.altura - 16)
      .setVisible(parte === 0);
    const moveis = new Map(
      [...quarto.objetos, quarto.diario].map(({ imagem, x, y, largura, altura }) => [
        imagem,
        this.add.image(x, y, imagem).setDisplaySize(largura, altura),
      ]),
    );
    this.violeta = this.pessoa(VIOLETA, 'violeta-brava').setFlipX(true).setDepth(2);
    this.heroina = this.pessoa(HEROINA, heroinaDePe('surpresa')).setDepth(4);

    this.efeitos = new EfeitosFeiticos(this, this.heroina);
    this.tentativa = new TentativaFeitico(this, this.estado.dificuldade, {
      aoAcertar: (ponto) => this.acertar(ponto),
      aoErrar: (ponto) => this.errar(ponto),
      aoAbanar: (abanada, ponto) => this.abanar(abanada, ponto),
      aoVentar: (continua) => this.ventar(continua),
      aoRepetir: () => this.tentar(),
    });
    this.conversa = new Conversa(this);
    this.conversa.aoMostrar = ({ quem, expressao }) => {
      this.heroina.setTexture(heroinaDePe(expressao));
      if (quem === 'violeta-brava') this.violeta.setTexture('violeta-brava');
    };
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);

    if (parte === 0) this.chegar(moveis.get('estante-quarto')!, passagem, moveis.get(quarto.diario.imagem)!);
    else this.lembrar();
    entrar(this);
  }

  private pessoa(x: number, imagem: string): Phaser.GameObjects.Image {
    return this.add.image(x, CHAO, imagem).setOrigin(0.5, 0.95).setDisplaySize(147, 220);
  }

  private dizer(ids: string[], aoTerminar: () => void): void {
    this.navegacao.usar([]);
    this.conversa.dizer(ids.map(falaDe), aoTerminar);
  }

  /** A estante desliza, a Violeta sai da passagem e pega o diário de volta. */
  private chegar(estante: Phaser.GameObjects.Image, passagem: Phaser.GameObjects.Image, diario: Phaser.GameObjects.Image): void {
    const mesa = { x: diario.x, y: diario.y, scaleX: diario.scaleX, scaleY: diario.scaleY };
    diario.setPosition(HEROINA + 62, CHAO - 72).setDisplaySize(48, 59).setAngle(8).setDepth(4);
    this.violeta.setPosition(estante.x, CHAO).setFlipX(false).setVisible(false);
    tocarSom(this.game, 'toc');
    this.tweens.add({
      targets: estante,
      x: `+=${ABRIR_ESTANTE}`,
      delay: 500,
      duration: 900,
      ease: 'Sine.inOut',
      onComplete: () => {
        this.violeta.setVisible(true).setAlpha(0);
        this.tweens.add({ targets: this.violeta, alpha: 1, duration: 300 });
        this.tweens.add({ targets: this.violeta, y: '-=12', duration: 150, delay: 300, yoyo: true, repeat: 3 });
        this.tweens.add({
          targets: this.violeta,
          x: VIOLETA,
          delay: 300,
          duration: 1200,
          onComplete: () => {
            this.violeta.setFlipX(true);
            this.tweens.add({ targets: estante, x: `-=${ABRIR_ESTANTE}`, duration: 700, onComplete: () => passagem.setVisible(false) });
            this.dizer(['duelo-chegada-01', 'duelo-chegada-02', 'duelo-chegada-03', 'duelo-chegada-04'], () => {
              this.violeta.setTexture('violeta-magia');
              tocarSom(this.game, 'guardar');
              this.tweens.add({ targets: diario, ...mesa, angle: 360, duration: 900, ease: 'Sine.inOut', onComplete: () => {
                diario.setAngle(0).setDepth(0);
                salvamento.gravarProgresso({ fala: 1 });
                this.lembrar();
              } });
            });
          },
        });
      },
    });
  }

  /** Qual feitiço protege de cada ataque. Ela já aprendeu os gestos na aula. */
  private lembrar(): void {
    const fundo = this.add.rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.6);
    const cartao = this.add.graphics();
    cartao.fillStyle(CORES.creme).fillRoundedRect(290, 140, 700, 410, 40);
    cartao.lineStyle(6, CORES.roxoEscuro).strokeRoundedRect(290, 140, 700, 410, 40);
    const escrever = (x: number, y: number, texto: string, tamanho: number) =>
      this.add.text(x, y, texto, { fontFamily: FONTES.forte, fontSize: tamanho, color: CORES.textoEscuro }).setOrigin(0, 0.5);
    const titulo = escrever(MEIO, 188, textos.lembrete, 46).setOrigin(0.5);
    const linhas = RODADAS.flatMap(({ ataque, feitico }, i) => {
      const y = 272 + i * 98;
      return [
        this.add.image(372, y, `ataque-${ataque}`).setDisplaySize(88, 88),
        escrever(428, y, textos.ataques[ataque], 40),
        this.add.triangle(640, y, 0, 0, 0, 40, 34, 20, CORES.roxoEscuro),
        feitico === 'vento'
          ? this.add.image(734, y, 'leque').setDisplaySize(108, 74)
          : this.add.image(734, y, `feitico-${feitico}`).setDisplaySize(84, 84),
        escrever(800, y, textos.feiticos[feitico].nome, 40),
      ];
    });
    const painel = this.add.container(0, 0, [fundo, cartao, titulo, ...linhas]).setDepth(9);
    const pronta = new Botao(this, {
      x: MEIO,
      y: 628,
      largura: 320,
      icone: 'icone-jogar',
      texto: textos.pronta,
      aoTocar: () => {
        painel.destroy();
        pronta.destroy();
        this.barra.anunciar('duelar');
        this.comecarRodada();
      },
    }).setDepth(9);
    this.navegacao.usar([pronta, ...this.barra.botoes]);
  }

  private comecarRodada(): void {
    const { ataque, feitico, acertos, falas } = this.estado.rodada;
    salvamento.gravarProgresso({ fala: this.estado.numero + 1 });
    this.ataque = criarAtaque(ataque, this, MAO_VIOLETA, this.efeitos);
    this.dizer(falas.slice(0, -1), () => {
      this.avisar();
      this.time.delayedCall(D.avisoMs, () => {
        this.dizer(falas.slice(-1), () => {
          this.tentativa.preparar(GESTO_DE[feitico], acertos);
          this.navegacao.usar(this.barra.botoes);
          this.pedir();
        });
      });
    });
  }

  private avisar(): void {
    this.violeta.setTexture('violeta-magia');
    this.ataque.avisar();
  }

  /** O ataque se forma e espera por ela. */
  private tentar(): void {
    this.avisar();
    this.pedir();
  }

  private pedir(): void {
    if (!this.cabelo) this.heroina.setTexture(heroinaDePe('decidida'));
    this.tentativa.pedir(textos.feiticos[this.estado.rodada.feitico].usar, D.avisoMs);
  }

  private marcarAcerto(ponto: Ponto): void {
    const { estado } = this;
    const { feitico, acertos } = estado.rodada;
    this.tentativa.acenderEstrela(estado.feitos);
    estado.acertar();
    this.tentativa.escrever(`${textos.feiticos[feitico].nome}!`);
    this.esconderGesto();
    this.limparCabelo();
    this.heroina.setTexture('heroina-ri');
    this.violeta.setTexture('violeta-brava');
    this.ataque.acertar(ponto, 1 - estado.feitos / acertos);
  }

  private acertar(ponto: Ponto): void {
    this.marcarAcerto(ponto);
    this.time.delayedCall(A.efeitoMs, () => (this.estado.rodadaCompleta ? this.terminarRodada() : this.tentar()));
  }

  private abanar(abanada: Abanada, ponto: Ponto): void {
    this.efeitos.rajada(abanada, ponto);
    this.ataque.abanar?.(abanada);
  }

  private ventar(continua: boolean): void {
    this.marcarAcerto({ x: MEIO, y: 335 });
    this.cameras.main.shake(180, 0.004);
    if (this.estado.rodadaCompleta) {
      this.tentativa.parar();
      this.soltarArcoIris();
      this.time.delayedCall(A.efeitoMs + 900, () => this.terminarRodada());
    } else if (!continua) {
      this.time.delayedCall(A.erroMs, () => this.tentar());
    }
  }

  /** Só o cabelo muda de cor. O ataque se forma de novo e os acertos continuam valendo. */
  private errar(ponto: Ponto): void {
    this.estado.errar();
    this.efeitos.fumacinha(ponto);
    this.heroina.setTexture(heroinaDePe('surpresa'));
    const pedaco = this.ataque.soltar();
    this.tweens.add({ targets: pedaco, x: CABECA_HEROINA.x, duration: D.ataqueMs });
    this.tweens.add({ targets: pedaco, y: CABECA_HEROINA.y, duration: D.ataqueMs, ease: 'Back.in', onComplete: () => {
      pedaco.destroy();
      this.pintarCabelo();
    } });
    this.time.delayedCall(D.ataqueMs + D.risadinhaMs, () => {
      this.mostrarGesto();
      this.tentar();
    });
  }

  private pintarCabelo(): void {
    tocarSom(this.game, 'ploft');
    FAIXAS.forEach((cor, i) => {
      const angulo = (Math.PI * 2 * i) / FAIXAS.length;
      const pingo = this.add.circle(CABECA_HEROINA.x, CABECA_HEROINA.y, 12, cor).setDepth(6);
      this.tweens.add({ targets: pingo, x: `+=${90 * Math.cos(angulo)}`, y: `+=${70 * Math.sin(angulo)}`, alpha: 0, duration: 600, ease: 'Quad.out', onComplete: () => pingo.destroy() });
    });
    this.cabelo?.remove();
    this.heroina.setTexture('heroina-colorida');
    this.cabelo = this.time.delayedCall(D.cabeloMs, () => {
      this.cabelo = null;
      this.heroina.setTexture(heroinaDePe('decidida'));
    });
    // Ela acha graça e tenta disfarçar.
    this.violeta.setTexture('violeta-ri');
    tocarSom(this.game, 'risada');
    this.tweens.add({ targets: this.violeta, y: CHAO - 6, duration: 110, yoyo: true, repeat: 3 });
  }

  private limparCabelo(): void {
    this.cabelo?.remove();
    this.cabelo = null;
  }

  /** Depois de um erro, o desenho do gesto fica em um balão até ela acertar. */
  private mostrarGesto(): void {
    if (this.balao) return;
    const papel = this.add.graphics();
    papel.fillStyle(CORES.creme).lineStyle(5, CORES.roxoEscuro);
    papel.fillRoundedRect(-78, -72, 156, 144, 34).strokeRoundedRect(-78, -72, 156, 144, 34);
    papel.fillTriangle(-46, 68, -10, 68, -58, 100).lineBetween(-47, 72, -58, 100).lineBetween(-58, 100, -9, 72);
    const gesto = GESTO_DE[this.estado.rodada.feitico];
    papel.lineStyle(gesto === 'vaivem' ? 6 : 10, CORES.roxoEscuro).strokePoints(simboloDe(gesto, { x: 0, y: 0 }, gesto === 'vaivem' ? 40 : 46), false);
    this.balao = this.add.container(HEROINA + 92, 172, [papel]).setDepth(7).setScale(0);
    this.tweens.add({ targets: this.balao, scale: 1, duration: 300, ease: 'Back.out' });
  }

  private esconderGesto(): void {
    this.balao?.destroy();
    this.balao = null;
  }

  private terminarRodada(): void {
    this.tentativa.terminar();
    if (this.estado.avancar()) this.comecarRodada();
    else this.acabar();
  }

  /** O último vento enche o quarto de cor. */
  private soltarArcoIris(): void {
    tocarSom(this.game, 'luz');
    FAIXAS.forEach((cor, i) => {
      const arco = this.add.circle(MEIO, TELA.altura + 40, 640 - i * 36).setStrokeStyle(38, cor, 0.9).setDepth(FRENTE_ARCO).setScale(0);
      this.tweens.add({ targets: arco, scale: 1, delay: i * 60, duration: 800, ease: 'Back.out' });
      this.tweens.add({ targets: arco, alpha: 0, delay: 1900, duration: 600, onComplete: () => arco.destroy() });
    });
  }

  /** O vento só levou a fumaça. A magia da Violeta acaba sozinha, em faíscas fraquinhas. */
  private acabar(): void {
    this.violeta.setTexture('violeta-magia');
    this.heroina.setTexture(heroinaDePe('surpresa'));
    for (let i = 0; i < 3; i++) {
      this.time.delayedCall(i * 380, () => this.tentativa.area.rastro.brilhar(MAO_VIOLETA, 6 - i * 2));
    }
    tocarSom(this.game, 'falha');
    this.time.delayedCall(1300, () => {
      this.violeta.setTexture('violeta-cansada');
      this.dizer(['duelo-fim-01'], () => {
        this.violeta.setTexture('violeta-sentada');
        this.time.delayedCall(1200, () => {
          this.dizer(['duelo-fim-02'], () => {
            salvamento.gravarProgresso({ objetivo: 'fazer-pazes' });
            irPara(this, CENAS.estenderMao);
          });
        });
      });
    });
  }
}
