import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { type EventoGata, type FaseGata, Gata, type Plataforma } from '../systems/plataforma';
import { ControlesGata } from './controlesGata';
import { CORES, FONTES, TELA } from './tema';

const PASSOS = ['gata-anda-1', 'gata-anda-2', 'gata-anda-3', 'gata-anda-2'];
const PIXELS_POR_PASSO = 34;
const TAMANHO_GATA = [165, 123] as const;
/** Lugar da tela em que a câmera tenta deixar a gata. */
const FOCO = { x: 500, y: 430 } as const;

interface Opcoes {
  /** Ponto seguro em que ela começa. */
  seguro?: number;
  aoAcontecer?: (evento: EventoGata) => void;
}

/** Desenha uma fase da gata a partir dos dados e liga os controles. Serve para qualquer `fase-gata-*.json`. */
export class PercursoGata {
  readonly gata: Gata;
  readonly controles: ControlesGata;
  private readonly mundo: Phaser.GameObjects.Container;
  private readonly espuma: Phaser.GameObjects.TileSprite;
  readonly imagem: Phaser.GameObjects.Image;
  private readonly bolha: Phaser.GameObjects.Image;
  private readonly camera = { x: 0, y: 0 };
  private miandoMs = 0;
  /** Ponto do mundo que a câmera mostra no lugar da gata. */
  foco: { x: number } | null = null;
  /** Com os controles desligados, a gata anda sozinha para a direita até aqui. */
  destino = 0;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly fase: FaseGata,
    private readonly opcoes: Opcoes = {},
  ) {
    this.gata = new Gata(fase, opcoes.seguro);
    this.mundo = cena.add.container();
    for (const plataforma of fase.plataformas) this.mundo.add(this.desenhar(plataforma));
    this.imagem = cena.add.image(0, 0, 'gata-parada').setOrigin(0.5, 0.985).setDisplaySize(...TAMANHO_GATA);
    this.bolha = cena.add.image(0, 0, 'bolha').setDisplaySize(190, 190).setVisible(false);
    this.mundo.add([this.imagem, this.bolha]);
    // Na frente dos móveis e da gata, para os dois afundarem nela.
    this.espuma = cena.add.tileSprite(0, 0, TELA.largura, 160, 'espuma').setOrigin(0);
    this.controles = new ControlesGata(cena, { aoPular: () => this.gata.pular(), aoMiar: () => this.miar() });
    this.enquadrar();
  }

  /** Quanto o cenário já andou, para a cena mover o fundo. */
  get deslocado(): { x: number; y: number } {
    return this.camera;
  }

  /** Põe algo no cenário, atrás da gata e na frente dos móveis. */
  acrescentar(...objetos: Phaser.GameObjects.Image[]): void {
    this.mundo.addAt(objetos, this.mundo.getIndex(this.imagem));
  }

  /** Leva a câmera na hora, sem deslizar. */
  enquadrar(): void {
    Object.assign(this.camera, this.alvoDaCamera());
    this.posicionar();
  }

  atualizar(ms: number): void {
    this.gata.direcao = this.controles.ligados ? this.controles.direcao : this.gata.x < this.destino ? 1 : 0;
    for (const evento of this.gata.atualizar(ms)) this.reagir(evento);
    this.controles.atualizar();
    this.miandoMs = Math.max(0, this.miandoMs - ms);
    if (this.foco) {
      this.enquadrar(); // quem move o foco já desliza
      return;
    }
    const alvo = this.alvoDaCamera();
    const parte = 1 - Math.exp(-ms / ajustes.gata.cameraMs);
    this.camera.x += (alvo.x - this.camera.x) * parte;
    this.camera.y += (alvo.y - this.camera.y) * parte;
    this.posicionar();
  }

  private miar(): void {
    if (this.miandoMs > 0 || this.gata.estado !== 'solta') return;
    this.miandoMs = ajustes.gata.miadoMs;
    tocarSom(this.cena.game, 'miado');
    this.dizer(textos.miau, this.gata.y - 150);
  }

  private reagir(evento: EventoGata): void {
    const { game: jogo } = this.cena;
    if (evento.tipo === 'pulou') tocarSom(jogo, 'pulo');
    if (evento.tipo === 'seguro') tocarSom(jogo, 'plim');
    if (evento.tipo === 'caiu') {
      tocarSom(jogo, 'ploft');
      this.dizer(textos.ploft, this.fase.espuma - 130);
      this.respingar();
    }
    if (evento.tipo === 'voltou') tocarSom(jogo, 'bolha');
    if (evento.tipo === 'ajudou') this.mostrarBolhaFirme(evento.bolha);
    this.opcoes.aoAcontecer?.(evento);
  }

  private posicionar(): void {
    const { gata } = this;
    const { x, y } = gata.desenhada;
    this.mundo.setPosition(-this.camera.x, -this.camera.y);
    this.espuma.setY(this.fase.espuma - 30 - this.camera.y);
    this.espuma.tilePositionX = this.camera.x;
    this.imagem.setTexture(this.pose(x)).setFlipX(gata.lado === -1);
    // Sentada na espuma, só a cabeça e a touca aparecem.
    this.imagem.setPosition(x, gata.estado === 'espuma' ? y + 20 : y);
    this.bolha.setPosition(x, y - 58).setVisible(gata.estado === 'bolha');
  }

  private pose(x: number): string {
    const { gata } = this;
    if (gata.estado !== 'solta') return 'gata-espuma';
    if (this.miandoMs > 0) return 'gata-mia';
    if (gata.noAr) return 'gata-pula';
    if (!gata.andando) return 'gata-parada';
    return PASSOS[Math.floor(x / PIXELS_POR_PASSO) % PASSOS.length] ?? 'gata-parada';
  }

  private alvoDaCamera(): { x: number; y: number } {
    const { largura, altura } = this.fase.mundo;
    return {
      x: Phaser.Math.Clamp((this.foco ?? this.gata).x - FOCO.x, 0, Math.max(0, largura - TELA.largura)),
      y: Phaser.Math.Clamp(this.gata.y - FOCO.y, 0, Math.max(0, altura - TELA.altura)),
    };
  }

  private desenhar({ desenho, x, y, largura }: Plataforma): Phaser.GameObjects.Image {
    const imagem = this.cena.add.image(x, y - 3, `movel-${desenho}`).setOrigin(0);
    return imagem.setDisplaySize(largura, imagem.height);
  }

  private mostrarBolhaFirme({ x, y, largura }: Plataforma): void {
    const bolha = this.cena.add.image(x + largura / 2, y - 3, 'bolha-firme').setOrigin(0.5, 0).setDisplaySize(largura, 72);
    this.mundo.addAt(bolha, this.mundo.getIndex(this.imagem));
    const { scaleX, scaleY } = bolha;
    this.cena.tweens.add({
      targets: bolha,
      scaleX: { from: 0, to: scaleX },
      scaleY: { from: 0, to: scaleY },
      duration: 700,
      ease: 'Back.out',
    });
  }

  private respingar(): void {
    for (let i = 0; i < 9; i++) {
      const gota = this.cena.add.circle(this.gata.x, this.fase.espuma, 8 + (i % 3) * 4, CORES.branco, 0.95);
      gota.setStrokeStyle(3, 0x7fa9c9);
      this.mundo.add(gota);
      const angulo = Phaser.Math.DegToRad(-160 + i * 17.5);
      this.cena.tweens.add({
        targets: gota,
        x: gota.x + Math.cos(angulo) * 130,
        y: gota.y + Math.sin(angulo) * 120,
        alpha: 0,
        duration: 600,
        ease: 'Quad.out',
        onComplete: () => gota.destroy(),
      });
    }
  }

  private dizer(texto: string, y: number): void {
    const balao = this.cena.add
      .text(this.gata.x, y, texto, {
        fontFamily: FONTES.forte,
        fontSize: 52,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 12,
      })
      .setOrigin(0.5);
    this.mundo.add(balao);
    this.cena.tweens.add({
      targets: balao,
      y: y - 50,
      alpha: { from: 1, to: 0 },
      duration: 900,
      ease: 'Quad.in',
      onComplete: () => balao.destroy(),
    });
  }
}
