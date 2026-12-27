import Phaser from 'phaser';
import { CORES } from './tema';

export const LADO_CONTROLE = 132;

/** Dedos que estão na tela, para botões de segurar. */
export class Toques {
  /** Toques que não valem mais até o dedo sair da tela: número do dedo e a hora em que encostou. */
  private readonly soltos = new Map<number, number>();
  /** Dedos que o navegador diz estarem na tela agora. */
  private naTela = new Set<number>();

  /** `soltar` é chamado quando o jogo para: painel aberto, aparelho virado ou jogo fora da tela. */
  constructor(
    private readonly cena: Phaser.Scene,
    soltar: () => void,
  ) {
    cena.events.on(Phaser.Scenes.Events.PAUSE, soltar);
    const conferir = (evento: TouchEvent) => this.conferirDedos(evento);
    const toques = ['touchstart', 'touchend', 'touchcancel'] as const;
    for (const nome of toques) window.addEventListener(nome, conferir, { capture: true, passive: true });
    const doJogo = [Phaser.Core.Events.PAUSE, Phaser.Core.Events.BLUR, Phaser.Core.Events.HIDDEN];
    for (const evento of doJogo) cena.game.events.on(evento, soltar);
    cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      cena.events.off(Phaser.Scenes.Events.PAUSE, soltar);
      for (const nome of toques) window.removeEventListener(nome, conferir, { capture: true });
      for (const evento of doJogo) cena.game.events.off(evento, soltar);
    });
  }

  /** Os dedos que estão na tela agora deixam de valer. */
  esquecer(): void {
    for (const dedo of this.cena.input.manager.pointers) if (dedo.isDown) this.soltos.set(dedo.id, dedo.downTime);
  }

  dedos(): Phaser.Input.Pointer[] {
    return this.cena.input.manager.pointers.filter(
      (d) => d.isDown && this.soltos.get(d.id) !== d.downTime && (!d.wasTouch || this.naTela.has(d.identifier)),
    );
  }

  /**
   * Se o aviso de que um dedo saiu se perder, o Phaser o considera na tela para sempre: a gata andaria
   * sozinha e esse dedo não serviria mais. Aqui vale a lista do navegador.
   */
  private conferirDedos({ touches, changedTouches }: TouchEvent): void {
    this.naTela = new Set([...touches].map((t) => t.identifier));
    // Os que mudaram agora ainda vão passar pelo Phaser, que avisa os botões.
    const conhecidos = new Set([...this.naTela, ...[...changedTouches].map((t) => t.identifier)]);
    for (const dedo of this.cena.input.manager.pointers) {
      if (!dedo.wasTouch || !dedo.active || conhecidos.has(dedo.identifier)) continue;
      dedo.isDown = false;
      dedo.active = false;
    }
  }
}

/** Botão redondo de segurar. Só o desenho: quem usa confere os dedos. */
export function criarControle(
  cena: Phaser.Scene,
  { x, y }: { x: number; y: number },
  icone: string,
  cor: number,
  virado = false,
): Phaser.GameObjects.Container {
  const lado = LADO_CONTROLE;
  const fundo = cena.add.graphics();
  fundo.fillStyle(CORES.roxoEscuro, 0.45).fillCircle(0, 7, lado / 2);
  fundo.fillStyle(cor).fillCircle(0, 0, lado / 2);
  fundo.lineStyle(5, CORES.roxoEscuro).strokeCircle(0, 0, lado / 2);
  const desenho = cena.add.image(0, 0, icone).setDisplaySize(lado * 0.56, lado * 0.56).setFlipX(virado);
  return cena.add.container(x, y, [fundo, desenho]).setDepth(15);
}

export function mostrarApertado(controle: Phaser.GameObjects.Container, sim: boolean): void {
  controle.setScale(sim ? 0.92 : 1).setAlpha(sim ? 1 : 0.88);
}
