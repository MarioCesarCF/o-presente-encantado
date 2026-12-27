import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import dadosFalas from '../data/falas-confissao.json';
import textos from '../data/textos.json';
import { tocarNotaDaEscala, tocarSom } from '../systems/audio';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { EstadoPocao, imagemDe, INGREDIENTES, RECEITA } from '../systems/pocao';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Botao } from '../ui/Botao';
import { Conversa } from '../ui/Conversa';
import { cobrirDeFumaca, dissiparFumaca } from '../ui/fumaca';
import { criarMao } from '../ui/mao';
import { Rastro } from '../ui/rastro';
import { type Escolhivel, NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar, irPara, ligarControles } from '../ui/transicao';
import { CENAS } from './cenas';
import { CHAO, criarPessoa } from './quartoDaVioleta';

const falaDe = buscarFalas(dadosFalas);
const MEIO = TELA.largura / 2;
const CALDEIRAO = { x: 670, y: 345, largura: 280, altura: 250 } as const;
/** Onde o ingrediente cai: a boca do caldeirão. */
const BOCA = { x: CALDEIRAO.x, y: 262 } as const;
const RECEITA_PAPEL = { x: 150, y: 24, largura: 350, altura: 460 } as const;
const LINHA = { topo: 134, altura: 70 } as const;
const MESA = { y: 580, primeiro: 180, passo: 230, lado: 120 } as const;

interface NaMesa {
  id: string;
  imagem: Phaser.GameObjects.Image;
  x: number;
}

/**
 * As duas preparam a poção que tira a tinta. A receita fica sempre à vista, e a jogadora leva um ingrediente
 * de cada vez ao caldeirão. O salvamento guarda o passo; depois do último, a sala aparece limpa.
 */
export class Pocao extends Phaser.Scene {
  private estado!: EstadoPocao;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private navegacao!: NavegacaoTeclado;
  private brilhos!: Rastro;
  private caldeirao!: Phaser.GameObjects.Image;
  private mesa: NaMesa[] = [];
  private escolhas: Escolhivel[] = [];
  /** As bolinhas de cada linha da receita, uma por unidade. */
  private bolinhas: Phaser.GameObjects.Graphics[] = [];
  private destaque!: Phaser.GameObjects.Graphics;
  private dica: Phaser.GameObjects.Text | null = null;
  private mao: Phaser.GameObjects.Container | null = null;
  /** Um ingrediente de cada vez. */
  private ocupado = false;
  private jaSolucou = false;

  constructor() {
    super(CENAS.pocao);
  }

  create(): void {
    const { cena, fala } = salvamento.lerPartida();
    const passo = cena === CENAS.pocao && fala <= RECEITA.length ? fala : 0;
    this.estado = new EstadoPocao(passo);
    this.mesa = [];
    this.escolhas = [];
    this.bolinhas = [];
    this.dica = null;
    this.mao = null;
    this.ocupado = true;
    this.jaSolucou = false;
    salvamento.gravarProgresso({ cena: CENAS.pocao, fala: passo, objetivo: 'fazer-pocao' });
    this.add.image(0, 0, 'sala').setOrigin(0);
    if (this.estado.pronta) this.montarSalaLimpa();
    else this.montarPreparo();
  }

  // --- O preparo ---

  private montarPreparo(): void {
    this.add.image(0, 0, 'sala-tinta').setOrigin(0);
    this.criarAluno('aluno-1-pintado', 1120);
    this.criarAluno('aluno-3-pintado', 1215);
    criarPessoa(this, 890, 'violeta-feliz');
    criarPessoa(this, 1015, heroinaDePe());
    this.caldeirao = this.criarCaldeirao();
    this.criarReceita();
    this.criarMesa();
    this.brilhos = new Rastro(this, 7);
    this.conversa = new Conversa(this);
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);
    if (this.estado.passo > 0) this.liberar();
    else {
      this.time.delayedCall(ajustes.transicaoMs, () =>
        this.dizer('pocao-01', () => {
          this.barra.anunciar('fazer-pocao');
          this.ensinar();
          this.liberar();
        }),
      );
    }
    entrar(this);
  }

  private criarAluno(imagem: string, x: number): Phaser.GameObjects.Image {
    return this.add.image(x, CHAO - 26, imagem).setOrigin(0.5, 0.95).setDisplaySize(118, 177);
  }

  private criarCaldeirao(): Phaser.GameObjects.Image {
    const { x, y, largura, altura } = CALDEIRAO;
    const caldeirao = this.add.image(x, y, 'caldeirao-pocao').setDisplaySize(largura, altura);
    this.time.addEvent({ delay: 650, loop: true, callback: () => this.soltarBolha(Phaser.Math.Between(8, 15)) });
    return caldeirao;
  }

  private soltarBolha(raio: number): void {
    const bolha = this.add.circle(BOCA.x + Phaser.Math.Between(-80, 80), BOCA.y, raio, 0xd6f3ff, 0.9).setStrokeStyle(4, 0x4a7fa8);
    this.tweens.add({
      targets: bolha,
      y: BOCA.y - raio * 7,
      scale: { from: 0.4, to: 1 },
      alpha: { from: 1, to: 0 },
      duration: 1100,
      onComplete: () => bolha.destroy(),
    });
  }

  private criarReceita(): void {
    const { x, y, largura, altura } = RECEITA_PAPEL;
    this.add.image(x, y, 'receita').setOrigin(0).setDisplaySize(largura, altura);
    this.add
      .text(x + largura / 2, y + 44, textos.receita, { fontFamily: FONTES.forte, fontSize: 34, color: CORES.tintaRoxa })
      .setOrigin(0.5);
    this.destaque = this.add.graphics();
    RECEITA.forEach(({ ingrediente }, i) => {
      const meio = LINHA.topo + i * LINHA.altura;
      this.add
        .text(x + 48, meio, String(i + 1), { fontFamily: FONTES.forte, fontSize: 36, color: CORES.textoEscuro })
        .setOrigin(0.5);
      this.add.image(x + 104, meio, imagemDe(ingrediente)).setDisplaySize(60, 60);
      this.bolinhas.push(this.add.graphics());
    });
    this.pintarReceita();
  }

  /** O que já entrou fica cheio e marcado com ✓; a linha de agora ganha um contorno. */
  private pintarReceita(): void {
    const { passo, postos } = this.estado;
    const { x, largura } = RECEITA_PAPEL;
    this.destaque.clear();
    if (!this.estado.pronta) {
      const topo = LINHA.topo + passo * LINHA.altura - 31;
      this.destaque.fillStyle(CORES.douradoClaro).fillRoundedRect(x + 28, topo, largura - 56, 62, 20);
      this.destaque.lineStyle(5, CORES.roxoEscuro).strokeRoundedRect(x + 28, topo, largura - 56, 62, 20);
    }
    RECEITA.forEach(({ quantidade }, i) => {
      const cheias = i < passo ? quantidade : i === passo ? postos : 0;
      const tinta = this.bolinhas[i]!.clear();
      const cy = LINHA.topo + i * LINHA.altura;
      for (let n = 0; n < quantidade; n++) {
        const cx = x + 168 + n * 42;
        tinta.fillStyle(n < cheias ? CORES.verde : CORES.branco).fillCircle(cx, cy, 16);
        tinta.lineStyle(4, CORES.roxoEscuro).strokeCircle(cx, cy, 16);
        if (n < cheias) tinta.lineStyle(5, CORES.roxoEscuro).lineBetween(cx - 7, cy, cx - 1, cy + 6).lineBetween(cx - 1, cy + 6, cx + 8, cy - 6);
      }
    });
  }

  private criarMesa(): void {
    this.add.image(0, TELA.altura, 'balcao').setOrigin(0, 1).setDisplaySize(TELA.largura, 218);
    INGREDIENTES.forEach(({ id, nome }, i) => {
      const x = MESA.primeiro + i * MESA.passo;
      this.add
        .text(x, MESA.y + 84, nome, {
          fontFamily: FONTES.forte,
          fontSize: 32,
          color: CORES.textoEscuro,
          stroke: CORES.textoClaro,
          strokeThickness: 8,
        })
        .setOrigin(0.5);
      const contorno = this.add.graphics().lineStyle(7, CORES.branco).strokeRoundedRect(x - 80, MESA.y - 74, 160, 148, 24).setVisible(false);
      const imagem = this.add.image(x, MESA.y, imagemDe(id)).setDisplaySize(MESA.lado, MESA.lado).setDepth(6);
      const item: NaMesa = { id, imagem, x };
      this.mesa.push(item);
      this.escolhas.push({ acionar: () => this.levar(item), destacar: (ligado) => contorno.setVisible(ligado) });
      this.ligarArrasto(item);
    });
  }

  private ligarArrasto(item: NaMesa): void {
    const { imagem } = item;
    // A área de toque é maior que o desenho.
    const folga = 1.3;
    const w = imagem.width * folga;
    const h = imagem.height * folga;
    imagem.setInteractive({
      hitArea: new Phaser.Geom.Rectangle((imagem.width - w) / 2, (imagem.height - h) / 2, w, h),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      draggable: true,
      useHandCursor: true,
    });
    let arrastando = false;
    imagem.on(Phaser.Input.Events.DRAG_START, () => {
      if (this.ocupado) return;
      arrastando = true;
      this.ocupado = true;
      this.esconderMao();
      this.tweens.killTweensOf(imagem);
      tocarSom(this.game, 'pulo');
    });
    imagem.on(Phaser.Input.Events.DRAG, (_dedo: Phaser.Input.Pointer, x: number, y: number) => {
      if (arrastando) imagem.setPosition(x, y);
    });
    imagem.on(Phaser.Input.Events.DRAG_END, () => {
      if (!arrastando) return;
      arrastando = false;
      // Basta encostar no caldeirão.
      if (Phaser.Geom.Rectangle.Overlaps(imagem.getBounds(), this.caldeirao.getBounds())) this.soltar(item);
      else this.devolver(item);
    });
  }

  /** Pelo teclado, o ingrediente vai sozinho. */
  private levar(item: NaMesa): void {
    if (this.ocupado) return;
    this.ocupado = true;
    this.esconderMao();
    tocarSom(this.game, 'pulo');
    this.tweens.add({ targets: item.imagem, x: BOCA.x, y: BOCA.y - 90, duration: 500, ease: 'Sine.inOut', onComplete: () => this.soltar(item) });
  }

  private soltar(item: NaMesa): void {
    if (this.estado.colocar(item.id)) this.aceitar(item);
    else this.solucar(item);
  }

  private aceitar({ imagem, x }: NaMesa): void {
    this.dica?.destroy();
    this.dica = null;
    const escala = imagem.scale;
    this.tweens.add({
      targets: imagem,
      x: BOCA.x,
      y: BOCA.y,
      scale: escala * 0.3,
      duration: 260,
      ease: 'Quad.in',
      onComplete: () => {
        tocarSom(this.game, 'blub');
        tocarNotaDaEscala(this.game, this.estado.passo + this.estado.postos);
        this.brilhos.brilhar(BOCA, 14);
        this.pintarReceita();
        salvamento.gravarProgresso({ fala: this.estado.passo });
        // Outro igual aparece na mesa.
        imagem.setPosition(x, MESA.y).setScale(0);
        if (this.estado.pronta) {
          this.terminar();
          return;
        }
        this.tweens.add({ targets: imagem, scale: escala, duration: 220, ease: 'Back.out' });
        if (this.estado.postos === 0) tocarSom(this.game, 'plim');
        this.liberar();
      },
    });
  }

  /** Ingrediente errado: o caldeirão soluça e devolve. */
  private solucar(item: NaMesa): void {
    tocarSom(this.game, 'glub');
    this.soltarBolha(34);
    this.tweens.add({ targets: this.caldeirao, scaleY: '*=0.9', y: '+=12', duration: 110, yoyo: true, repeat: 1, ease: 'Quad.out' });
    const hic = this.add
      .text(BOCA.x, BOCA.y - 40, textos.soluco, { fontFamily: FONTES.forte, fontSize: 56, color: '#ffc93c', stroke: CORES.textoEscuro, strokeThickness: 14 })
      .setOrigin(0.5)
      .setDepth(7);
    this.tweens.add({ targets: hic, y: '-=70', alpha: 0, delay: 350, duration: 700, onComplete: () => hic.destroy() });
    this.devolver(item, () => {
      if (this.jaSolucou) return this.liberar();
      this.jaSolucou = true;
      this.dizer('pocao-errou', () => this.liberar());
    });
  }

  private devolver({ imagem, x }: NaMesa, depois = () => this.liberar()): void {
    this.tweens.add({ targets: imagem, x, y: MESA.y, duration: 450, ease: 'Back.out', onComplete: depois });
  }

  private dizer(id: string, aoTerminar: () => void): void {
    this.navegacao.usar([]);
    this.ligarMesa(false);
    this.conversa.dizer([falaDe(id)], aoTerminar);
  }

  /** Os ingredientes ficam na frente da caixa de fala. Desligados, deixam passar o toque que avança a conversa. */
  private ligarMesa(ligada: boolean): void {
    for (const { imagem } of this.mesa) if (imagem.input) imagem.input.enabled = ligada;
  }

  private liberar(): void {
    this.ocupado = false;
    this.ligarMesa(true);
    this.navegacao.usar([...this.escolhas, ...this.barra.botoes]);
    const certo = this.mesa.find(({ id }) => id === this.estado.esperado);
    if (certo && (this.dica || this.estado.comAjuda)) this.mostrarCaminho(certo);
  }

  private ensinar(): void {
    this.dica = this.add
      .text(CALDEIRAO.x + 40, 166, textos.leveIngrediente, {
        fontFamily: FONTES.forte,
        fontSize: 40,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setDepth(7);
  }

  /** A mãozinha vai do ingrediente certo até o caldeirão, sem parar. */
  private mostrarCaminho({ x }: NaMesa): void {
    this.esconderMao();
    this.mao = criarMao(this, x, MESA.y).setDepth(8);
    this.tweens.add({ targets: this.mao, x: BOCA.x, y: BOCA.y + 40, duration: 1500, hold: 300, repeat: -1, repeatDelay: 400, ease: 'Sine.inOut' });
  }

  private esconderMao(): void {
    if (!this.mao) return;
    this.tweens.killTweensOf(this.mao);
    this.mao.destroy();
    this.mao = null;
  }

  private terminar(): void {
    ligarControles(this, false);
    this.tweens.add({ targets: this.caldeirao, angle: { from: -5, to: 5 }, duration: 90, yoyo: true, repeat: 5 });
    this.time.delayedCall(1100, () => {
      tocarSom(this.game, 'puf');
      // A cena recomeça já com a sala limpa, escondida pela mesma fumaça.
      cobrirDeFumaca(this, BOCA.x, BOCA.y, () => this.scene.restart());
    });
  }

  // --- A sala limpa ---

  private montarSalaLimpa(): void {
    this.criarAluno('aluno-1', 110);
    this.criarAluno('aluno-2', 225);
    this.criarAluno('aluno-3', 1215);
    this.add.image(1090, 300, 'esqueleto').setDisplaySize(130, 260);
    this.caldeirao = this.criarCaldeirao();
    const professor = this.add.image(410, CHAO, 'rabugildo-manchado').setOrigin(0.5, 0.95).setDisplaySize(154, 270);
    const violeta = criarPessoa(this, 968, 'violeta-feliz').setFlipX(true);
    const heroina = criarPessoa(this, 862, heroinaDePe('surpresa')).setFlipX(true);
    this.conversa = new Conversa(this);
    this.conversa.aoMostrar = ({ id, expressao }) => {
      heroina.setTexture(heroinaDePe(expressao));
      if (id === 'pocao-03') this.tweens.add({ targets: professor, angle: { from: -3, to: 3 }, duration: 100, yoyo: true, repeat: 5, onComplete: () => professor.setAngle(0) });
      if (id === 'pocao-04') this.tweens.add({ targets: professor, scaleX: '*=-1', duration: 240 });
    };
    this.barra = new BarraAventura(this);
    dissiparFumaca(this, () =>
      this.conversa.dizer(['pocao-02', 'pocao-03', 'pocao-04'].map(falaDe), () => {
        heroina.setTexture('heroina-ri');
        violeta.setTexture('violeta-ri');
        tocarSom(this.game, 'risada');
        this.concluir();
      }),
    );
    entrar(this, false);
  }

  private concluir(): void {
    this.barra.anunciar('ver-final');
    const seguir = new Botao(this, {
      x: MEIO,
      y: 600,
      largura: 390,
      icone: 'icone-jogar',
      texto: textos.continuar,
      aoTocar: () => irPara(this, CENAS.continuaEmBreve),
    });
    new NavegacaoTeclado(this).usar([seguir, ...this.barra.botoes]);
  }
}
