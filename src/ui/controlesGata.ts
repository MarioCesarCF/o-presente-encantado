import Phaser from 'phaser';
import type { Gata } from '../systems/plataforma';
import { CORES } from './tema';
import { criarControle, mostrarApertado, Toques } from './toques';

const Y = 622;
const ESQUERDA = { x: 104, y: Y };
export const DIREITA = { x: 256, y: Y };
const MIAR = { x: 1016, y: Y };
export const PULAR = { x: 1172, y: Y };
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
  private readonly toques: Toques;
  private readonly teclas = new Set<string>();
  private ativo = true;

  constructor(
    private readonly cena: Phaser.Scene,
    { aoPular, aoMiar }: Acoes,
  ) {
    this.botoes = {
      esquerda: criarControle(cena, ESQUERDA, 'icone-voltar', CORES.creme),
      direita: criarControle(cena, DIREITA, 'icone-voltar', CORES.creme, true),
      miar: criarControle(cena, MIAR, 'icone-miar', CORES.lilas),
      pular: criarControle(cena, PULAR, 'icone-pular', CORES.dourado),
    };
    const encostar = ({ x, y }: Phaser.Input.Pointer) => {
      if (!this.ativo || y < ALTO || x < INICIO_MIAR) return;
      if (x < (MIAR.x + PULAR.x) / 2) aoMiar();
      else aoPular();
    };
    const apertar = (evento: KeyboardEvent) => {
      if (!this.ativo) return;
      const tecla = evento.key.toLowerCase();
      if (tecla.startsWith('arrow') || tecla === ' ') evento.preventDefault();
      if (evento.repeat) return;
      this.teclas.add(tecla);
      if ([' ', 'arrowup', 'w'].includes(tecla)) aoPular();
      if (tecla === 'm') aoMiar();
    };
    const levantar = (evento: KeyboardEvent) => this.teclas.delete(evento.key.toLowerCase());
    // Painel aberto, aparelho virado ou jogo fora da tela: ela não pode sair andando sozinha.
    this.toques = new Toques(cena, () => this.soltar());
    cena.input.on(Phaser.Input.Events.POINTER_DOWN, encostar);
    cena.input.keyboard?.on('keydown', apertar);
    cena.input.keyboard?.on('keyup', levantar);
  }

  /** Desligados, somem da tela e a gata não obedece. */
  get ligados(): boolean {
    return this.ativo;
  }

  set ligados(sim: boolean) {
    this.ativo = sim;
    this.soltar(); // o toque que fechou uma fala não pode virar um passo
    for (const botao of Object.values(this.botoes)) botao.setVisible(sim);
  }

  /** Lado que está apertado agora. O dedo pode escorregar de um botão para o outro. */
  get direcao(): Gata['direcao'] {
    if (!this.ativo || !this.cena.input.enabled) return 0;
    const dedo = this.toques.dedos().find(({ downX, downY }) => downY >= ALTO && downX <= FIM_ANDAR);
    if (dedo) return dedo.x < (ESQUERDA.x + DIREITA.x) / 2 ? -1 : 1;
    const esquerda = this.teclas.has('arrowleft') || this.teclas.has('a');
    const direita = this.teclas.has('arrowright') || this.teclas.has('d');
    return esquerda === direita ? 0 : esquerda ? -1 : 1;
  }

  /** Mostra quais botões estão apertados. Chame a cada quadro. */
  atualizar(): void {
    const { direcao } = this;
    const naDireita = this.toques.dedos().filter(({ downX, downY }) => downY >= ALTO && downX >= INICIO_MIAR);
    const meio = (MIAR.x + PULAR.x) / 2;
    this.apertado('esquerda', direcao === -1);
    this.apertado('direita', direcao === 1);
    this.apertado('miar', this.teclas.has('m') || naDireita.some(({ downX }) => downX < meio));
    this.apertado('pular', this.teclas.has(' ') || naDireita.some(({ downX }) => downX >= meio));
  }

  private soltar(): void {
    this.teclas.clear();
    this.toques.esquecer();
  }

  private apertado(nome: keyof ControlesGata['botoes'], sim: boolean): void {
    mostrarApertado(this.botoes[nome], sim);
  }
}
