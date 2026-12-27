import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import textos from '../data/textos.json';
import { tocarNotaDaEscala, tocarSom } from '../systems/audio';
import { type EventoPeixe, type FasePeixe, Peixe } from '../systems/nado';
import { soltarBalao } from './balao';
import { ControlesPeixe } from './controlesPeixe';
import { type CoresPedra, desenharPedras } from './pedras';
import { CORES, TELA } from './tema';

const A = ajustes.peixe;
const TAMANHO = [118, 91] as const;
/** O corpo do baiacu cheio tem 78 de raio em um desenho de 200 de lado, e os espinhos chegam a 97. */
const LADO_BAIACU = (A.baiacu.raioCheio * 2 * 100) / 97;
const CORRENTEZAS: Record<string, number> = { '>': 0, v: 90, '<': 180, '^': 270 };
/** Anêmona por onde ele ainda não passou: encolhida. */
const FECHADA = 0.55;
const ENTRE_BOLHAS_MS = 260;

interface Opcoes {
  /** Anêmona em que ele começa. */
  anemona?: number;
  /** Cores das pedras, quando o labirinto não é o da aula. */
  pedras?: CoresPedra;
  aoAcontecer?: (evento: EventoPeixe) => void;
}

/** Desenha uma fase do peixinho a partir dos dados e liga os controles. Serve para qualquer `fase-peixe-*.json`. */
export class PercursoPeixe {
  readonly peixe: Peixe;
  readonly controles: ControlesPeixe;
  readonly imagem: Phaser.GameObjects.Image;
  private readonly mundo: Phaser.GameObjects.Container;
  private readonly bolha: Phaser.GameObjects.Image;
  private readonly anemonas: Phaser.GameObjects.Image[];
  private readonly perolas: Phaser.GameObjects.Image[];
  private readonly perigos: Phaser.GameObjects.Image[];
  private readonly correntes: { imagem: Phaser.GameObjects.Image; x: number; y: number; letra: string }[] = [];
  private readonly camera = { x: 0, y: 0 };
  private falandoMs = 0;
  private relogioMs = 0;
  private bolhaMs = 0;
  /** Para onde aponta o rosto, em radianos: 0 é a direita e cresce no sentido do relógio. */
  private rosto = 0;
  /** 1 com a barriga para baixo olhando para a direita, -1 olhando para a esquerda. No meio, está virando. */
  private virada = 1;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly fase: FasePeixe,
    private readonly opcoes: Opcoes = {},
  ) {
    this.peixe = new Peixe(fase, opcoes.anemona);
    this.mundo = cena.add.container();
    this.desenharCorrentezas();
    this.enfeitar();
    this.mundo.add(desenharPedras(cena, fase, opcoes.pedras));
    this.anemonas = fase.anemonas.map(({ x, y }, i) => {
      const chao = y + fase.celula / 2 + 4;
      const imagem = cena.add.image(x, chao, 'anemona').setOrigin(0.5, 1).setDisplaySize(150, 140);
      return i > (opcoes.anemona ?? 0) ? imagem.setScale(imagem.scaleX * FECHADA, imagem.scaleY * FECHADA) : imagem;
    });
    this.mundo.add(this.anemonas);
    this.perolas = fase.perolas.map(({ x, y }) => cena.add.image(x, y, 'perola').setDisplaySize(44, 44));
    this.perigos = fase.perigos.map(({ x, y, tipo }) => {
      const imagem = cena.add.image(x, y, tipo === 'baiacu' ? 'baiacu-murcho' : 'agua-viva-1');
      return tipo === 'baiacu' ? imagem.setDisplaySize(LADO_BAIACU, LADO_BAIACU) : imagem.setOrigin(0.5, 0.38).setDisplaySize(108, 120);
    });
    this.imagem = cena.add.image(0, 0, 'peixe-nada-1').setDisplaySize(...TAMANHO);
    this.bolha = cena.add.image(0, 0, 'bolha').setDisplaySize(170, 170).setVisible(false);
    this.mundo.add([...this.perolas, ...this.perigos, this.imagem, this.bolha]);
    this.controles = new ControlesPeixe(cena, { aoFalar: () => this.falar() });
    Object.assign(this.camera, this.alvoDaCamera());
    this.posicionar();
  }

  /** Quanto o cenário já andou, para a cena mover o fundo. */
  get deslocado(): { x: number; y: number } {
    return this.camera;
  }

  /** Põe algo no cenário, atrás do peixinho. */
  acrescentar(...objetos: Phaser.GameObjects.Image[]): void {
    this.mundo.addAt(objetos, this.mundo.getIndex(this.imagem));
  }

  atualizar(ms: number): void {
    const { peixe } = this;
    peixe.direcao = this.controles.direcao({ x: peixe.x - this.camera.x, y: peixe.y - this.camera.y });
    for (const evento of peixe.atualizar(ms)) this.reagir(evento);
    this.controles.atualizar();
    this.falandoMs = Math.max(0, this.falandoMs - ms);
    this.relogioMs += ms;
    const alvo = this.alvoDaCamera();
    const parte = 1 - Math.exp(-ms / ajustes.gata.cameraMs);
    this.camera.x += (alvo.x - this.camera.x) * parte;
    this.camera.y += (alvo.y - this.camera.y) * parte;
    this.virar(ms);
    this.soltarBolhinhas(ms);
    this.posicionar();
  }

  private falar(): void {
    if (this.falandoMs > 0 || this.peixe.estado !== 'nadando') return;
    this.falandoMs = A.falaMs;
    tocarSom(this.cena.game, 'blub');
    soltarBalao(this.mundo, this.peixe.x, this.peixe.y - 70, textos.blub);
  }

  private reagir(evento: EventoPeixe): void {
    const { game: jogo } = this.cena;
    if (evento.tipo === 'perola') this.pegarPerola(evento.indice, evento.seguidas);
    if (evento.tipo === 'abrigou') {
      tocarSom(jogo, 'plim');
      this.abrirAnemona(evento.indice);
    }
    if (evento.tipo === 'glub') {
      tocarSom(jogo, 'glub');
      soltarBalao(this.mundo, this.peixe.x, this.peixe.y - 80, textos.glub);
      for (let i = 0; i < 10; i++) this.bolhinha(Phaser.Math.Between(-60, 60), Phaser.Math.Between(9, 20));
    }
    if (evento.tipo === 'voltou') tocarSom(jogo, 'bolha');
    this.opcoes.aoAcontecer?.(evento);
  }

  /** O rosto vai para onde ele nada. Parado, ele volta a ficar deitado, olhando para o mesmo lado. */
  private virar(ms: number): void {
    const { direcao, estado } = this.peixe;
    if (estado !== 'nadando') {
      this.rosto = 0;
      this.virada = 1;
      return;
    }
    const nadando = Math.hypot(direcao.x, direcao.y) > 0.05;
    const parado = Math.cos(this.rosto) >= 0 ? 0 : Math.PI;
    const alvo = nadando ? Math.atan2(direcao.y, direcao.x) : parado;
    const parte = 1 - Math.exp(-ms / (nadando ? A.virarMs : A.endireitarMs));
    this.rosto = Phaser.Math.Angle.Wrap(this.rosto + Phaser.Math.Angle.Wrap(alvo - this.rosto) * parte);
    // Só desvira a barriga quando já passou da vertical, para não ficar trocando enquanto sobe ou desce.
    const lado = Math.cos(this.rosto);
    const barriga = Math.abs(lado) > 0.25 ? Math.sign(lado) : this.virada >= 0 ? 1 : -1;
    this.virada += Phaser.Math.Clamp(barriga - this.virada, -ms / 70, ms / 70);
  }

  private posicionar(): void {
    const { peixe, imagem } = this;
    const { x, y } = peixe.desenhado;
    this.mundo.setPosition(-this.camera.x, -this.camera.y);
    const solto = peixe.estado === 'nadando';
    imagem.setTexture(this.pose()).setPosition(x, y);
    imagem.setDisplaySize(...TAMANHO).setRotation(solto ? this.rosto : Math.sin(this.relogioMs / 90) * 0.25);
    if (solto) imagem.scaleY *= this.virada;
    this.bolha.setPosition(x, y).setVisible(peixe.estado === 'bolha');
    this.perigos.forEach((perigo, i) => this.posicionarPerigo(perigo, i));
    for (const { imagem: corrente, x: cx, y: cy, letra } of this.correntes) {
      // Corre um quadrado inteiro e recomeça, mais clara nas pontas.
      const t = (this.relogioMs / 700) % 1;
      const rumo = Phaser.Math.DegToRad(CORRENTEZAS[letra]!);
      const passo = (t - 0.5) * this.fase.celula;
      corrente.setPosition(cx + Math.cos(rumo) * passo, cy + Math.sin(rumo) * passo).setAlpha(Math.sin(t * Math.PI));
    }
  }

  private posicionarPerigo(imagem: Phaser.GameObjects.Image, indice: number): void {
    const { x, y } = this.peixe.lugarDe(indice);
    if (this.fase.perigos[indice]!.tipo === 'agua-viva') {
      const passo = Math.floor(this.relogioMs / 350) % 2 ? 'agua-viva-1' : 'agua-viva-2';
      imagem.setTexture(this.peixe.dormindo.has(indice) ? 'agua-viva-dorme' : passo);
      // Quando dorme, ela desliza até o canto em vez de pular para lá.
      imagem.setPosition(x, Math.abs(y - imagem.y) > 8 ? imagem.y + (y - imagem.y) * 0.05 : y);
      return;
    }
    const { estado, raio } = this.peixe.baiacu(indice);
    imagem.setTexture(`baiacu-${estado}`);
    const tamanho = estado === 'cheio' ? (LADO_BAIACU * raio) / A.baiacu.raioCheio : LADO_BAIACU * 0.8;
    const tremor = estado === 'aviso' ? Math.sin(this.relogioMs / 25) * 4 : 0;
    imagem.setDisplaySize(tamanho, tamanho).setPosition(x + tremor, y);
  }

  private pose(): string {
    const { estado, direcao } = this.peixe;
    if (estado !== 'nadando') return 'peixe-glub';
    if (this.falandoMs > 0) return 'peixe-fala';
    // Parado, abana o rabo devagar.
    const ritmo = Math.hypot(direcao.x, direcao.y) > 0.1 ? A.rabadaMs : A.rabadaMs * 3;
    return Math.floor(this.relogioMs / ritmo) % 2 ? 'peixe-nada-1' : 'peixe-nada-2';
  }

  private alvoDaCamera(): { x: number; y: number } {
    const { largura, altura } = this.fase;
    return {
      x: Phaser.Math.Clamp(this.peixe.x - TELA.largura / 2, 0, Math.max(0, largura - TELA.largura)),
      y: Phaser.Math.Clamp(this.peixe.y - TELA.altura / 2, 0, Math.max(0, altura - TELA.altura)),
    };
  }

  private desenharCorrentezas(): void {
    const { celula, mapa } = this.fase;
    mapa.forEach((linha, l) => {
      [...linha].forEach((letra, c) => {
        const angulo = CORRENTEZAS[letra];
        if (angulo === undefined) return;
        const [x, y] = [(c + 0.5) * celula, (l + 0.5) * celula];
        const fundo = this.cena.add.rectangle(x, y, celula, celula, CORES.branco, 0.16);
        const imagem = this.cena.add.image(x, y, 'corrente').setDisplaySize(celula, celula).setAngle(angulo);
        this.mundo.add([fundo, imagem]);
        this.correntes.push({ imagem, x, y, letra });
      });
    });
  }

  /** Corais e algas no chão, longe das anêmonas. O lugar sai do mapa, então é sempre o mesmo. */
  private enfeitar(): void {
    const { celula, mapa } = this.fase;
    mapa.forEach((linha, l) => {
      [...linha].forEach((letra, c) => {
        if (letra !== '.' || mapa[l + 1]?.[c] !== '#' || (c * 5 + l * 3) % 4 > 1) return;
        const desenho = (c + l) % 2 ? 'coral-1' : 'coral-2';
        const lado = 66 + ((c * 7) % 3) * 14;
        const imagem = this.cena.add.image((c + 0.5) * celula, (l + 1) * celula + 6, desenho).setOrigin(0.5, 1);
        this.mundo.add(imagem.setDisplaySize(lado, lado));
      });
    });
  }

  /** Abre com um pulinho e continua aberta, para mostrar que o ponto está guardado. */
  private abrirAnemona(indice: number): void {
    const imagem = this.anemonas[indice]!;
    const { x, y } = this.fase.anemonas[indice]!;
    this.estrelas(x, y);
    soltarBalao(this.mundo, this.peixe.x, this.peixe.y - 80, textos.salvou);
    this.cena.tweens.add({
      targets: imagem,
      scaleX: imagem.scaleX / FECHADA,
      scaleY: imagem.scaleY / FECHADA,
      duration: 600,
      ease: 'Back.out',
    });
  }

  private pegarPerola(indice: number, seguidas: number): void {
    tocarNotaDaEscala(this.cena.game, seguidas);
    const imagem = this.perolas[indice]!;
    this.estrelas(imagem.x, imagem.y);
    this.cena.tweens.add({ targets: imagem, scale: imagem.scale * 1.8, alpha: 0, duration: 300 });
  }

  private estrelas(x: number, y: number): void {
    for (let i = 0; i < 7; i++) {
      const estrela = this.cena.add.star(x, y, 5, 6, 14, CORES.dourado).setStrokeStyle(3, CORES.roxoEscuro);
      this.mundo.add(estrela);
      const angulo = (i / 7) * Math.PI * 2;
      this.cena.tweens.add({
        targets: estrela,
        x: x + Math.cos(angulo) * 85,
        y: y + Math.sin(angulo) * 85,
        alpha: 0,
        duration: 450,
        ease: 'Quad.out',
        onComplete: () => estrela.destroy(),
      });
    }
  }

  private soltarBolhinhas(ms: number): void {
    const { direcao, estado } = this.peixe;
    this.bolhaMs += ms;
    if (estado !== 'nadando' || Math.hypot(direcao.x, direcao.y) < 0.3 || this.bolhaMs < ENTRE_BOLHAS_MS) return;
    this.bolhaMs = 0;
    this.bolhinha(-Math.cos(this.rosto) * 50, Phaser.Math.Between(5, 10), -Math.sin(this.rosto) * 50);
  }

  private bolhinha(dx: number, raio: number, dy = 0): void {
    const { x, y } = this.peixe;
    const bolha = this.cena.add.circle(x + dx, y + dy, raio, CORES.branco, 0.45).setStrokeStyle(3, 0x5fa8d0);
    this.mundo.addAt(bolha, this.mundo.getIndex(this.imagem));
    this.cena.tweens.add({
      targets: bolha,
      x: bolha.x + dx * 0.4,
      y: y + dy - Phaser.Math.Between(60, 130),
      alpha: 0,
      duration: Phaser.Math.Between(700, 1100),
      onComplete: () => bolha.destroy(),
    });
  }
}
