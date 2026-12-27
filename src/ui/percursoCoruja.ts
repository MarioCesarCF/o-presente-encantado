import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import textos from '../data/textos.json';
import { tocarNotaDaEscala, tocarSom } from '../systems/audio';
import { Coruja, type EventoCoruja, type FaseCoruja, type Ponta } from '../systems/voo';
import { soltarBalao } from './balao';
import { ControlesCoruja } from './controlesCoruja';
import { CORES, TELA } from './tema';

const A = ajustes.coruja;
const ASAS = ['coruja-voa-1', 'coruja-voa-2', 'coruja-voa-3', 'coruja-voa-2'];
const TAMANHO = [143, 130] as const;
const TAMANHO_TONTA = [165, 150] as const;
/** Do meio do corpo até os pés, quando ela está pousada. */
const PES = 48;
const ANEL = [66, 142] as const;
const ALTURA_DESENHO = 400;
/** Lugar da tela em que a câmera deixa a coruja: mais à esquerda, para dar tempo de ver o que vem. */
const FOCO_X = 360;
const CHAO_Y = 625;

interface Opcoes {
  /** Poleiro em que ela começa. */
  poleiro?: number;
  /** O que há lá embaixo: a espuma da sala ou as nuvens do céu. */
  chao?: 'espuma' | 'nuvens';
  aoAcontecer?: (evento: EventoCoruja) => void;
}

/** Desenha uma fase da coruja a partir dos dados e liga os controles. Serve para qualquer `fase-coruja-*.json`. */
export class PercursoCoruja {
  readonly coruja: Coruja;
  readonly controles: ControlesCoruja;
  readonly imagem: Phaser.GameObjects.Image;
  private readonly mundo: Phaser.GameObjects.Container;
  private readonly chao: Phaser.GameObjects.TileSprite;
  private readonly bolha: Phaser.GameObjects.Image;
  private readonly aneis: Phaser.GameObjects.Image[][];
  private readonly paredes: { topo?: Phaser.GameObjects.Image; base?: Phaser.GameObjects.Image }[];
  private cameraX = 0;
  private piandoMs = 0;
  private asaMs = 0;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly fase: FaseCoruja,
    private readonly opcoes: Opcoes = {},
  ) {
    this.coruja = new Coruja(fase, opcoes.poleiro);
    this.mundo = cena.add.container();
    for (const { x, y } of fase.poleiros) {
      this.mundo.add(cena.add.image(x, y + PES, 'poleiro').setOrigin(0.5, 0.01).setDisplaySize(150, ALTURA_DESENHO));
    }
    const metade = (parte: string) =>
      fase.aneis.map(({ x, y }) => cena.add.image(x, y, `anel-${parte}`).setDisplaySize(...ANEL));
    const tras = metade('tras');
    const frente = metade('frente');
    this.aneis = tras.map((imagem, i) => [imagem, frente[i]!]);
    this.paredes = fase.paredes.map(({ x, largura, topo, base }) => ({
      ...(topo && { topo: this.desenharPonta(topo, x, largura, 1) }),
      ...(base && { base: this.desenharPonta(base, x, largura, 0) }),
    }));
    for (const { topo, base } of this.paredes) for (const ponta of [topo, base]) if (ponta) this.mundo.add(ponta);
    this.imagem = cena.add.image(0, 0, 'coruja-parada').setDisplaySize(...TAMANHO);
    this.bolha = cena.add.image(0, 0, 'bolha').setDisplaySize(200, 200).setVisible(false);
    // A coruja passa entre as duas metades do anel.
    this.mundo.add([...tras, this.imagem, ...frente, this.bolha]);
    this.chao = cena.add.tileSprite(0, CHAO_Y, TELA.largura, 160, opcoes.chao ?? 'espuma').setOrigin(0);
    this.controles = new ControlesCoruja(cena, { aoPiar: () => this.piar() });
    this.cameraX = this.alvoDaCamera();
    this.posicionar();
  }

  /** Quanto o cenário já andou, para a cena mover o fundo. */
  get deslocado(): { x: number; y: number } {
    return { x: this.cameraX, y: 0 };
  }

  /** Põe algo no cenário, atrás da coruja e na frente das paredes. */
  acrescentar(...objetos: Phaser.GameObjects.Image[]): void {
    this.mundo.addAt(objetos, this.mundo.getIndex(this.imagem));
  }

  atualizar(ms: number): void {
    this.coruja.segurando = this.controles.segurando;
    for (const evento of this.coruja.atualizar(ms)) this.reagir(evento);
    const { estado, chegou } = this.coruja;
    this.controles.atualizar(estado === 'poleiro' && !chegou);
    this.piandoMs = Math.max(0, this.piandoMs - ms);
    this.asaMs += ms;
    // Voando, a câmera acompanha sem atraso; na volta da bolha, desliza.
    this.cameraX += (this.alvoDaCamera() - this.cameraX) * (1 - Math.exp(-ms / ajustes.gata.cameraMs));
    this.posicionar();
  }

  private piar(): void {
    const { estado, x, y } = this.coruja;
    if (this.piandoMs > 0 || estado === 'tonta' || estado === 'bolha') return;
    this.piandoMs = A.pioMs;
    tocarSom(this.cena.game, 'pio');
    soltarBalao(this.mundo, x, y - 100, textos.piu);
  }

  private reagir(evento: EventoCoruja): void {
    const { game: jogo } = this.cena;
    const { x, y } = this.coruja;
    if (evento.tipo === 'decolou') tocarSom(jogo, 'pulo');
    if (evento.tipo === 'anel') this.pegarAnel(evento.indice, evento.seguidos);
    if (evento.tipo === 'pousou') tocarSom(jogo, 'plim');
    if (evento.tipo === 'bateu') {
      tocarSom(jogo, 'penas');
      soltarBalao(this.mundo, x, y - 110, textos.puf);
      this.soltarPenas();
    }
    if (evento.tipo === 'voltou') {
      tocarSom(jogo, 'bolha');
      this.devolverAneis();
    }
    if (evento.tipo === 'ajudou') this.alargar(evento.parede);
    this.opcoes.aoAcontecer?.(evento);
  }

  private posicionar(): void {
    const { coruja, imagem } = this;
    const { x, y } = coruja.desenhada;
    this.mundo.setX(-this.cameraX);
    this.chao.tilePositionX = this.cameraX;
    const caida = coruja.estado === 'tonta' || coruja.estado === 'bolha';
    const [largura, altura] = caida ? TAMANHO_TONTA : TAMANHO;
    imagem.setTexture(this.pose()).setDisplaySize(largura, altura).setPosition(x, y);
    imagem.setAngle(coruja.estado === 'voando' ? coruja.descida * 0.07 : 0);
    if (coruja.estado === 'tonta') imagem.setAngle(Math.sin(this.asaMs / 60) * 12);
    this.bolha.setPosition(x, y).setVisible(coruja.estado === 'bolha');
  }

  private pose(): string {
    const { estado, segurando } = this.coruja;
    if (estado === 'tonta' || estado === 'bolha') return 'coruja-tonta';
    if (estado === 'poleiro') return this.piandoMs > 0 ? 'coruja-parada-pia' : 'coruja-parada';
    if (this.piandoMs > 0) return 'coruja-pia';
    // Bate as asas para subir e para frear no pouso. Descendo, plana.
    if (!segurando && estado === 'voando') return 'coruja-voa-2';
    return ASAS[Math.floor(this.asaMs / A.bateAsaMs) % ASAS.length] ?? 'coruja-voa-2';
  }

  private alvoDaCamera(): number {
    return Phaser.Math.Clamp(this.coruja.x - FOCO_X, 0, Math.max(0, this.fase.largura - TELA.largura));
  }

  /** `origem` 1 prende o desenho pela ponta de baixo, e 0 pela de cima. */
  private desenharPonta({ y, desenho }: Ponta, x: number, largura: number, origem: 0 | 1): Phaser.GameObjects.Image {
    const imagem = this.cena.add.image(x, y, desenho).setOrigin(0, origem);
    return imagem.setDisplaySize(largura, ALTURA_DESENHO);
  }

  private pegarAnel(indice: number, seguidos: number): void {
    tocarNotaDaEscala(this.cena.game, seguidos);
    const { x, y } = this.fase.aneis[indice]!;
    for (const imagem of this.aneis[indice]!) {
      const { scaleX, scaleY } = imagem;
      this.cena.tweens.add({ targets: imagem, scaleX: scaleX * 1.5, scaleY: scaleY * 1.5, alpha: 0, duration: 320 });
    }
    for (let i = 0; i < 7; i++) {
      const estrela = this.cena.add.star(x, y, 5, 6, 14, CORES.dourado).setStrokeStyle(3, CORES.roxoEscuro);
      this.espalhar(estrela, (i / 7) * Math.PI * 2, 95, 450);
    }
  }

  private devolverAneis(): void {
    this.aneis.forEach((metades, indice) => {
      if (this.coruja.pegos.has(indice)) return;
      for (const imagem of metades) {
        this.cena.tweens.killTweensOf(imagem);
        imagem.setDisplaySize(...ANEL).setAlpha(1);
      }
    });
  }

  private alargar(indice: number): void {
    const { topo, base } = this.paredes[indice]!;
    const passagem = this.coruja.passagem(indice);
    const mover = (alvo: Phaser.GameObjects.Image | undefined, y: number) => {
      if (alvo) this.cena.tweens.add({ targets: alvo, y, duration: 900, ease: 'Back.out' });
    };
    mover(topo, passagem.topo);
    mover(base, passagem.base);
  }

  private soltarPenas(): void {
    const { x, y } = this.coruja;
    for (let i = 0; i < 12; i++) {
      const pena = this.cena.add.image(x, y, 'pena').setDisplaySize(34, 34).setAngle(i * 47);
      const lado = Phaser.Math.Between(-150, 150);
      this.mundo.add(pena);
      this.cena.tweens.add({
        targets: pena,
        x: { value: x + lado, ease: 'Quad.out' },
        y: { value: y + Phaser.Math.Between(40, 170), ease: 'Back.in' },
        angle: pena.angle + lado * 2,
        alpha: { value: 0, ease: 'Quint.in' },
        duration: Phaser.Math.Between(1000, 1600),
        onComplete: () => pena.destroy(),
      });
    }
  }

  private espalhar(peca: Phaser.GameObjects.Star, angulo: number, distancia: number, duration: number): void {
    this.mundo.add(peca);
    this.cena.tweens.add({
      targets: peca,
      x: peca.x + Math.cos(angulo) * distancia,
      y: peca.y + Math.sin(angulo) * distancia,
      alpha: 0,
      duration,
      ease: 'Quad.out',
      onComplete: () => peca.destroy(),
    });
  }
}
