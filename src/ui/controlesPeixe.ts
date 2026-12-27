import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import type { Ponto } from '../systems/nado';
import { CORES } from './tema';
import { criarControle, mostrarApertado, Toques } from './toques';

const A = ajustes.peixe;
const FALAR = { x: 104, y: 622 };
/** Acima desta linha ficam os botões do alto. */
const ALTO = 136;
/** Canto que vale para falar, com folga em volta do botão. */
const CANTO_FALAR = { x: 190, y: 536 };

/** Segurar em qualquer lugar chama o peixinho para lá. O botão da esquerda faz "Blub!". Também aceita teclado. */
export class ControlesPeixe {
  private readonly falar: Phaser.GameObjects.Container;
  private readonly alvo: Phaser.GameObjects.Arc;
  private readonly toques: Toques;
  private readonly teclas = new Set<string>();
  private ativo = true;

  constructor(
    private readonly cena: Phaser.Scene,
    { aoFalar }: { aoFalar: () => void },
  ) {
    this.falar = criarControle(cena, FALAR, 'icone-blub', CORES.lilas);
    this.alvo = cena.add.circle(0, 0, 34).setStrokeStyle(7, CORES.dourado, 0.9).setDepth(14).setVisible(false);
    this.toques = new Toques(cena, () => this.soltar());
    cena.input.on(Phaser.Input.Events.POINTER_DOWN, (dedo: Phaser.Input.Pointer) => {
      if (this.ativo && noCantoFalar(dedo)) aoFalar();
    });
    cena.input.keyboard?.on('keydown', (evento: KeyboardEvent) => {
      if (!this.ativo) return;
      const tecla = evento.key.toLowerCase();
      if (tecla.startsWith('arrow')) evento.preventDefault();
      if (evento.repeat) return;
      this.teclas.add(tecla);
      if (tecla === 'm') aoFalar();
    });
    cena.input.keyboard?.on('keyup', (evento: KeyboardEvent) => this.teclas.delete(evento.key.toLowerCase()));
  }

  /** Desligados, somem da tela e o peixinho não obedece. */
  get ligados(): boolean {
    return this.ativo;
  }

  set ligados(sim: boolean) {
    this.ativo = sim;
    this.soltar(); // o toque que fechou uma fala não pode virar um nado
    this.falar.setVisible(sim);
    this.alvo.setVisible(false);
  }

  /** Para onde nadar, com força de 0 a 1, a partir do lugar do peixinho na tela. */
  direcao(peixe: Ponto): Ponto {
    if (!this.ativo || !this.cena.input.enabled) return { x: 0, y: 0 };
    const dedo = this.dedo();
    if (dedo) {
      const x = dedo.x - peixe.x;
      const y = dedo.y - peixe.y;
      const distancia = Math.hypot(x, y);
      // Perto do dedo ele freia, para não ficar tremendo em volta.
      const forca = Phaser.Math.Clamp((distancia - A.dedoPerto) / (A.dedoLonge - A.dedoPerto), 0, 1);
      return distancia === 0 ? { x: 0, y: 0 } : { x: (x / distancia) * forca, y: (y / distancia) * forca };
    }
    const apertada = (...nomes: string[]) => (nomes.some((nome) => this.teclas.has(nome)) ? 1 : 0);
    const x = apertada('arrowright', 'd') - apertada('arrowleft', 'a');
    const y = apertada('arrowdown', 's') - apertada('arrowup', 'w');
    const tamanho = Math.hypot(x, y) || 1;
    return { x: x / tamanho, y: y / tamanho };
  }

  /** Mostra onde está o dedo e o botão apertado. Chame a cada quadro. */
  atualizar(): void {
    const dedo = this.ativo ? this.dedo() : undefined;
    this.alvo.setVisible(dedo !== undefined);
    if (dedo) this.alvo.setPosition(dedo.x, dedo.y).setScale(1 + 0.12 * Math.sin(this.cena.time.now / 130));
    mostrarApertado(this.falar, this.teclas.has('m') || this.toques.dedos().some(noCantoFalar));
  }

  private dedo(): Phaser.Input.Pointer | undefined {
    return this.toques.dedos().find((d) => d.downY >= ALTO && !noCantoFalar(d));
  }

  private soltar(): void {
    this.teclas.clear();
    this.toques.esquecer();
  }
}

function noCantoFalar({ downX, downY }: Phaser.Input.Pointer): boolean {
  return downX <= CANTO_FALAR.x && downY >= CANTO_FALAR.y;
}
