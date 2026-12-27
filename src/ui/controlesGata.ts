import Phaser from 'phaser';
import type { Gata } from '../systems/plataforma';
import { CORES } from './tema';

const Y = 622;
const LADO = 132;
const ESQUERDA = { x: 104, y: Y };
const DIREITA = { x: 256, y: Y };
const MIAR = { x: 1016, y: Y };
const PULAR = { x: 1172, y: Y };
/** Acima desta linha ficam a gata e os botões do alto. */
const ALTO = 530;
/** Até onde vale o toque dos botões de andar, e de onde em diante vale miar e pular. */
const FIM_ANDAR = 344;
const INICIO_MIAR = 938;

interface Acoes {
  aoPular: () => void;
  aoMiar: () => void;
}

/** Botões de segurar: andar com o polegar esquerdo, pular e miar com o direito. Também aceita teclado. */
export class ControlesGata {
  private readonly botoes: Record<'esquerda' | 'direita' | 'miar' | 'pular', Phaser.GameObjects.Container>;
  /** Toques que não valem mais até o dedo sair da tela: número do dedo e a hora em que encostou. */
  private readonly soltos = new Map<number, number>();
  private readonly teclas = new Set<string>();

  constructor(
    private readonly cena: Phaser.Scene,
    { aoPular, aoMiar }: Acoes,
  ) {
    this.botoes = {
      esquerda: this.criar(ESQUERDA, 'icone-voltar', CORES.creme),
      direita: this.criar(DIREITA, 'icone-voltar', CORES.creme, true),
      miar: this.criar(MIAR, 'icone-miar', CORES.lilas),
      pular: this.criar(PULAR, 'icone-pular', CORES.dourado),
    };
    const encostar = ({ x, y }: Phaser.Input.Pointer) => {
      if (y < ALTO || x < INICIO_MIAR) return;
      if (x < (MIAR.x + PULAR.x) / 2) aoMiar();
      else aoPular();
    };
    const apertar = (evento: KeyboardEvent) => {
      const tecla = evento.key.toLowerCase();
      if (tecla.startsWith('arrow') || tecla === ' ') evento.preventDefault();
      if (evento.repeat) return;
      this.teclas.add(tecla);
      if ([' ', 'arrowup', 'w'].includes(tecla)) aoPular();
      if (tecla === 'm') aoMiar();
    };
    const levantar = (evento: KeyboardEvent) => this.teclas.delete(evento.key.toLowerCase());
    const soltar = () => this.soltar();
    cena.input.on(Phaser.Input.Events.POINTER_DOWN, encostar);
    cena.input.keyboard?.on('keydown', apertar);
    cena.input.keyboard?.on('keyup', levantar);
    // Painel aberto, aparelho virado ou jogo fora da tela: ela não pode sair andando sozinha.
    cena.events.on(Phaser.Scenes.Events.PAUSE, soltar);
    const doJogo = [Phaser.Core.Events.PAUSE, Phaser.Core.Events.BLUR, Phaser.Core.Events.HIDDEN];
    for (const evento of doJogo) cena.game.events.on(evento, soltar);
    cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      cena.events.off(Phaser.Scenes.Events.PAUSE, soltar);
      for (const evento of doJogo) cena.game.events.off(evento, soltar);
    });
  }

  /** Lado que está apertado agora. O dedo pode escorregar de um botão para o outro. */
  get direcao(): Gata['direcao'] {
    if (!this.cena.input.enabled) return 0;
    const dedo = this.dedos().find(({ downX, downY }) => downY >= ALTO && downX <= FIM_ANDAR);
    if (dedo) return dedo.x < (ESQUERDA.x + DIREITA.x) / 2 ? -1 : 1;
    const esquerda = this.teclas.has('arrowleft') || this.teclas.has('a');
    const direita = this.teclas.has('arrowright') || this.teclas.has('d');
    return esquerda === direita ? 0 : esquerda ? -1 : 1;
  }

  /** Mostra quais botões estão apertados. Chame a cada quadro. */
  atualizar(): void {
    const { direcao } = this;
    const naDireita = this.dedos().filter(({ downX, downY }) => downY >= ALTO && downX >= INICIO_MIAR);
    const meio = (MIAR.x + PULAR.x) / 2;
    this.apertado('esquerda', direcao === -1);
    this.apertado('direita', direcao === 1);
    this.apertado('miar', this.teclas.has('m') || naDireita.some(({ downX }) => downX < meio));
    this.apertado('pular', this.teclas.has(' ') || naDireita.some(({ downX }) => downX >= meio));
  }

  private soltar(): void {
    this.teclas.clear();
    for (const dedo of this.cena.input.manager.pointers) if (dedo.isDown) this.soltos.set(dedo.id, dedo.downTime);
  }

  private dedos(): Phaser.Input.Pointer[] {
    return this.cena.input.manager.pointers.filter((d) => d.isDown && this.soltos.get(d.id) !== d.downTime);
  }

  private apertado(nome: keyof ControlesGata['botoes'], sim: boolean): void {
    this.botoes[nome].setScale(sim ? 0.92 : 1).setAlpha(sim ? 1 : 0.88);
  }

  private criar({ x, y }: { x: number; y: number }, icone: string, cor: number, virado = false): Phaser.GameObjects.Container {
    const fundo = this.cena.add.graphics();
    fundo.fillStyle(CORES.roxoEscuro, 0.45).fillCircle(0, 7, LADO / 2);
    fundo.fillStyle(cor).fillCircle(0, 0, LADO / 2);
    fundo.lineStyle(5, CORES.roxoEscuro).strokeCircle(0, 0, LADO / 2);
    const desenho = this.cena.add.image(0, 0, icone).setDisplaySize(LADO * 0.56, LADO * 0.56).setFlipX(virado);
    return this.cena.add.container(x, y, [fundo, desenho]).setDepth(15);
  }
}
