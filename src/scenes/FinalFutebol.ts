import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import dadosFalas from '../data/falas-final.json';
import textos from '../data/textos.json';
import { tocarNotaDaEscala, tocarSom } from '../systems/audio';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Botao } from '../ui/Botao';
import { soltarConfete } from '../ui/confete';
import { Conversa } from '../ui/Conversa';
import { criarMao } from '../ui/mao';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { aoTocarNaTela } from '../ui/toqueNaTela';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const falaDe = buscarFalas(dadosFalas);
const MEIO = TELA.largura / 2;
/** A mureta começa aqui e esconde as pernas de quem está sentado. */
const MURETA = 430;
const GOL = { x: 1070, y: 222 } as const;
/** O caminho do jogador até a frente do gol. */
const ATAQUE = { de: 190, ate: 830, y: 212 } as const;
const COLEGAS = [
  { imagem: 'miau', x: 120, largura: 132 },
  { imagem: 'aluno-1', x: 265, largura: 128 },
  { imagem: 'aluno-2', x: 400, largura: 128 },
  { imagem: 'aluno-3', x: 880, largura: 128 },
  { imagem: 'rabugildo-manchado', x: 1130, largura: 132 },
];

/** As duas assistem à final. Torcer apressa o gol; sem nenhum toque, ele sai sozinho. */
export class FinalFutebol extends Phaser.Scene {
  private torcida: Phaser.GameObjects.Image[] = [];
  private heroina!: Phaser.GameObjects.Image;
  private violeta!: Phaser.GameObjects.Image;
  private atacante!: Phaser.GameObjects.Image;
  private rival!: Phaser.GameObjects.Image;
  private bola!: Phaser.GameObjects.Image;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private navegacao!: NavegacaoTeclado;
  private ajuda: Phaser.GameObjects.GameObject[] = [];
  private torcendo = false;
  private toques = 0;
  /** De 0 a 1: o quanto falta para o gol. */
  private ataque = 0;

  constructor() {
    super(CENAS.final);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: CENAS.final, fala: 0, objetivo: 'ver-final' });
    this.torcendo = false;
    this.toques = 0;
    this.ataque = 0;
    this.ajuda = [];

    this.add.image(MEIO, TELA.altura / 2, 'estadio');
    this.add.image(GOL.x, GOL.y, 'gol-voador').setDisplaySize(216, 180);
    this.rival = this.add.image(0, 0, 'jogador-rival').setDisplaySize(150, 111);
    this.atacante = this.add.image(0, 0, 'jogador-ipe').setDisplaySize(160, 119);
    this.bola = this.add.image(0, 0, 'bola-bruxo').setDisplaySize(44, 44);
    const sentar = (imagem: string, x: number, largura: number, y = 505) => {
      const pessoa = this.add.image(x, y, imagem).setOrigin(0.5, 0.95);
      return pessoa.setScale(largura / pessoa.width);
    };
    this.torcida = COLEGAS.map(({ imagem, x, largura }) => sentar(imagem, x, largura));
    // As duas ficam um pouco mais altas, para a bolsinha aparecer por cima da mureta.
    this.heroina = sentar(heroinaDePe(), 565, 147, 484);
    this.violeta = sentar('violeta-feliz', 715, 147, 484);
    this.torcida.push(this.heroina, this.violeta);
    this.add.image(0, MURETA, 'mureta').setOrigin(0);

    aoTocarNaTela(this, [' ', 'Enter', 'ArrowUp'], () => this.torcer());
    this.conversa = new Conversa(this);
    this.conversa.aoMostrar = ({ quem, expressao }) => {
      this.heroina.setTexture(heroinaDePe(expressao));
      if (quem === 'violeta-feliz') this.pular(this.violeta);
    };
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);
    this.voar();
    this.time.delayedCall(700, () => this.conversa.dizer(['final-01', 'final-02'].map(falaDe), () => this.comecarTorcida()));
    entrar(this);
  }

  override update(_tempo: number, ms: number): void {
    if (this.torcendo) {
      this.ataque += ms / ajustes.final.golSozinhoMs;
      if (this.ataque >= 1) this.marcarGol();
    }
    this.voar();
  }

  private comecarTorcida(): void {
    this.torcendo = true;
    this.heroina.setTexture('heroina-ri');
    this.navegacao.usar(this.barra.botoes);
    this.ajuda = [this.criarTexto(530, 600, textos.toqueParaTorcer, 60), criarMao(this, 860, 545)];
  }

  private torcer(): void {
    if (!this.torcendo) return;
    this.toques++;
    this.ataque += 1 / ajustes.final.toquesParaGol;
    if (this.toques === ajustes.final.toquesDaAjuda) this.esconderAjuda();
    tocarNotaDaEscala(this.game, this.toques);
    const { isDown, worldX, worldY } = this.input.activePointer;
    if (isDown) soltarConfete(this, worldX, worldY, 8);
    else soltarConfete(this, Phaser.Math.Between(200, 1080), 400, 8);
    this.torcida.forEach((pessoa, i) => this.pular(pessoa, (i % 3) * 60));
  }

  private pular(pessoa: Phaser.GameObjects.Image, delay = 0): void {
    if (this.tweens.isTweening(pessoa)) return;
    this.tweens.add({ targets: pessoa, y: '-=30', delay, duration: 150, yoyo: true, ease: 'Quad.out' });
  }

  private esconderAjuda(): void {
    for (const parte of this.ajuda) {
      this.tweens.killTweensOf(parte);
      parte.destroy();
    }
    this.ajuda = [];
  }

  /** O jogador do Ipê-Dourado leva a bola para o gol, e o rival vem atrás. */
  private voar(): void {
    const agora = this.time.now;
    const x = Phaser.Math.Linear(ATAQUE.de, ATAQUE.ate, Math.min(this.ataque, 1));
    // Aproxima aos poucos: um toque dá um empurrão, não um salto.
    this.atacante.x = this.atacante.x === 0 ? x : Phaser.Math.Linear(this.atacante.x, x, 0.08);
    this.atacante.y = ATAQUE.y + Math.sin(agora / 420) * 16;
    this.rival.setPosition(this.atacante.x - 150, ATAQUE.y - 34 + Math.sin(agora / 360 + 2) * 20);
    if (this.ataque < 1) this.bola.setPosition(this.atacante.x + 92, this.atacante.y + 34 + Math.sin(agora / 130) * 5);
  }

  private marcarGol(): void {
    this.torcendo = false;
    this.ataque = 1;
    this.navegacao.usar([]);
    this.esconderAjuda();
    tocarSom(this.game, 'pulo');
    this.tweens.add({
      targets: this.bola,
      x: GOL.x,
      y: GOL.y + 10,
      angle: 720,
      duration: 650,
      ease: 'Quad.in',
      onComplete: () => this.comemorar(),
    });
  }

  private comemorar(): void {
    tocarSom(this.game, 'puf');
    const gol = this.criarTexto(MEIO, 170, textos.gol, 150).setScale(0.2);
    this.tweens.add({ targets: gol, scale: 1, duration: 500, ease: 'Back.out' });
    this.heroina.setTexture('heroina-ri');
    this.violeta.setTexture('violeta-ri');
    this.time.addEvent({
      delay: 220,
      repeat: 9,
      callback: () => {
        soltarConfete(this, Phaser.Math.Between(120, 1160), 380, 9);
        this.torcida.forEach((pessoa, i) => this.pular(pessoa, (i % 3) * 60));
      },
    });
    this.time.delayedCall(2400, () => {
      gol.destroy();
      this.conversa.dizer([falaDe('final-03')], () => this.concluir());
    });
  }

  private concluir(): void {
    this.heroina.setTexture('heroina-ri');
    tocarSom(this.game, 'risada');
    const seguir = new Botao(this, {
      x: MEIO,
      y: 600,
      largura: 390,
      icone: 'icone-jogar',
      texto: textos.continuar,
      aoTocar: () => irPara(this, CENAS.creditos),
    });
    this.navegacao.usar([seguir, ...this.barra.botoes]);
  }

  private criarTexto(x: number, y: number, texto: string, tamanho: number): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, texto, {
        fontFamily: FONTES.forte,
        fontSize: tamanho,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5)
      .setDepth(8);
  }
}
