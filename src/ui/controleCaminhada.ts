import type Phaser from 'phaser';
import { CORES } from './tema';
import { criarControle, mostrarApertado, Toques } from './toques';

export const ANDAR = { x: 1172, y: 622 };
/** Acima desta linha ficam os botões do alto. */
const ALTO = 136;
const TECLAS_ANDAR = [' ', 'arrowright', 'd'];

/** Segurar em qualquer lugar faz a heroína andar para a frente; o botão só mostra isso. */
export class ControleCaminhada {
  private readonly botao: Phaser.GameObjects.Container;
  private readonly toques: Toques;
  private readonly teclas = new Set<string>();
  private ativo = true;

  constructor(private readonly cena: Phaser.Scene) {
    this.botao = criarControle(cena, ANDAR, 'icone-voltar', CORES.dourado, true);
    this.toques = new Toques(cena, () => this.soltar());
    cena.input.keyboard?.on('keydown', (evento: KeyboardEvent) => {
      const tecla = evento.key.toLowerCase();
      if (!this.ativo || !TECLAS_ANDAR.includes(tecla)) return;
      evento.preventDefault();
      if (!evento.repeat) this.teclas.add(tecla);
    });
    cena.input.keyboard?.on('keyup', (evento: KeyboardEvent) => this.teclas.delete(evento.key.toLowerCase()));
  }

  /** Desligado, some da tela e ela não anda. */
  set ligado(sim: boolean) {
    this.ativo = sim;
    this.soltar(); // o toque que fechou uma fala não pode virar um passo
    this.botao.setVisible(sim);
  }

  get segurando(): boolean {
    if (!this.ativo || !this.cena.input.enabled) return false;
    return this.teclas.size > 0 || this.toques.dedos().some(({ downY }) => downY >= ALTO);
  }

  /** Mostra se o botão está apertado. Chame a cada quadro. */
  atualizar(): void {
    mostrarApertado(this.botao, this.segurando);
  }

  private soltar(): void {
    this.teclas.clear();
    this.toques.esquecer();
  }
}
