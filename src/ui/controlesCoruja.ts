import Phaser from 'phaser';
import { CORES } from './tema';
import { criarControle, mostrarApertado, Toques } from './toques';

const PIAR = { x: 104, y: 622 };
export const VOAR = { x: 1172, y: 622 };
/** Acima desta linha ficam os botões do alto. */
const ALTO = 136;
/** Canto que vale para piar, com folga em volta do botão. */
const CANTO_PIAR = { x: 190, y: 536 };
const TECLAS_VOAR = [' ', 'arrowup', 'w'];

/** Segurar em qualquer lugar faz subir; o botão da direita só mostra isso. O da esquerda pia. */
export class ControlesCoruja {
  private readonly voar: Phaser.GameObjects.Container;
  private readonly piar: Phaser.GameObjects.Container;
  private readonly toques: Toques;
  private readonly teclas = new Set<string>();
  private ativo = true;

  constructor(
    private readonly cena: Phaser.Scene,
    { aoPiar }: { aoPiar: () => void },
  ) {
    this.voar = criarControle(cena, VOAR, 'icone-voar', CORES.dourado);
    this.piar = criarControle(cena, PIAR, 'icone-piar', CORES.lilas);
    this.toques = new Toques(cena, () => this.soltar());
    cena.input.on(Phaser.Input.Events.POINTER_DOWN, (dedo: Phaser.Input.Pointer) => {
      if (this.ativo && noCantoPiar(dedo)) aoPiar();
    });
    cena.input.keyboard?.on('keydown', (evento: KeyboardEvent) => {
      if (!this.ativo) return;
      const tecla = evento.key.toLowerCase();
      if (TECLAS_VOAR.includes(tecla)) evento.preventDefault();
      if (evento.repeat) return;
      this.teclas.add(tecla);
      if (tecla === 'm') aoPiar();
    });
    cena.input.keyboard?.on('keyup', (evento: KeyboardEvent) => this.teclas.delete(evento.key.toLowerCase()));
  }

  /** Desligados, somem da tela e a coruja não obedece. */
  get ligados(): boolean {
    return this.ativo;
  }

  set ligados(sim: boolean) {
    this.ativo = sim;
    this.soltar(); // o toque que fechou uma fala não pode virar um voo
    this.voar.setVisible(sim);
    this.piar.setVisible(sim);
  }

  get segurando(): boolean {
    if (!this.ativo || !this.cena.input.enabled) return false;
    if (TECLAS_VOAR.some((tecla) => this.teclas.has(tecla))) return true;
    return this.toques.dedos().some((dedo) => dedo.downY >= ALTO && !noCantoPiar(dedo));
  }

  /** Mostra quais botões estão apertados. Chame a cada quadro. */
  atualizar(chamando: boolean): void {
    mostrarApertado(this.voar, this.segurando);
    mostrarApertado(this.piar, this.teclas.has('m') || this.toques.dedos().some(noCantoPiar));
    // Parada no poleiro, o botão pulsa para dizer que é a vez da jogadora.
    if (chamando) this.voar.setScale(1.06 + 0.08 * Math.sin(this.cena.time.now / 160)).setAlpha(1);
  }

  private soltar(): void {
    this.teclas.clear();
    this.toques.esquecer();
  }
}

function noCantoPiar({ downX, downY }: Phaser.Input.Pointer): boolean {
  return downX <= CANTO_PIAR.x && downY >= CANTO_PIAR.y;
}
