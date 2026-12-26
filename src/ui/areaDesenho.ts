import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import { type Abanada, ContadorAbanadas } from '../systems/spells/abanada';
import { type Ponto, reconhecer, type Resposta, type Risco } from '../systems/spells/reconhecedor';
import { Rastro } from './rastro';
import { TELA } from './tema';

const A = ajustes.feiticos;

export interface OpcoesArea {
  aoEncostar?: (ponto: Ponto) => void;
  aoMover?: (ponto: Ponto) => void;
  /** Assim que o dedo sai da tela. */
  aoSoltar?: () => void;
  /** Um pouco depois de soltar o dedo, com o desenho inteiro. */
  aoDesenhar?: (resposta: Resposta, riscos: Risco[]) => void;
  /** A cada ida e volta, com o dedo ainda na tela. */
  aoAbanar?: (abanada: Abanada, ponto: Ponto) => void;
}

/** Tela inteira para desenhar com o dedo ou o mouse. Crie antes dos botões, que ficam por cima. */
export class AreaDesenho {
  readonly rastro: Rastro;
  /** Desligada, não deixa desenhar. */
  ligada = true;
  private readonly contador = new ContadorAbanadas();
  private riscos: Risco[] = [];
  private dedo: Phaser.Input.Pointer | null = null;
  private soltoMs = 0;

  constructor(
    cena: Phaser.Scene,
    private readonly opcoes: OpcoesArea,
  ) {
    this.rastro = new Rastro(cena, 5);
    cena.add
      .zone(0, 0, TELA.largura, TELA.altura)
      .setOrigin(0)
      .setInteractive()
      .on(Phaser.Input.Events.POINTER_DOWN, (dedo: Phaser.Input.Pointer) => this.encostar(dedo));
    const mover = (dedo: Phaser.Input.Pointer) => this.mover(dedo);
    const atualizar = (_agora: number, ms: number) => this.atualizar(ms);
    cena.input.on(Phaser.Input.Events.POINTER_MOVE, mover);
    cena.events.on(Phaser.Scenes.Events.UPDATE, atualizar);
    cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      cena.input.off(Phaser.Input.Events.POINTER_MOVE, mover);
      cena.events.off(Phaser.Scenes.Events.UPDATE, atualizar);
    });
  }

  /** Com o dedo na tela ou no instante de espera depois de soltar. */
  get desenhando(): boolean {
    return this.riscos.length > 0;
  }

  /** Esquece o desenho do momento e não deixa começar outro. */
  desligar(): void {
    this.ligada = false;
    this.riscos = [];
    this.rastro.sumir();
    if (!this.dedo) return;
    this.dedo = null;
    this.opcoes.aoSoltar?.();
  }

  /** No vento, o rastro some depressa atrás do leque. */
  usarRastroDeVento(ligado: boolean): void {
    this.rastro.vidaMs = ligado ? A.rastro.vidaVentoMs : A.rastro.vidaFormaMs;
  }

  private encostar(dedo: Phaser.Input.Pointer): void {
    if (!this.ligada) return;
    if (this.dedo?.isDown && this.dedo !== dedo) return; // só o primeiro dedo desenha
    this.dedo = dedo;
    this.contador.recomecar();
    const ponto = { x: dedo.worldX, y: dedo.worldY };
    this.riscos.push([ponto]);
    this.rastro.iniciar(ponto);
    this.contador.mover(ponto, dedo.event.timeStamp);
    this.opcoes.aoEncostar?.(ponto);
  }

  private mover(dedo: Phaser.Input.Pointer): void {
    if (dedo !== this.dedo || !dedo.isDown) return;
    const ponto = { x: dedo.worldX, y: dedo.worldY };
    this.riscos.at(-1)?.push(ponto);
    this.rastro.mover(ponto);
    this.opcoes.aoMover?.(ponto);
    const abanada = this.contador.mover(ponto, dedo.event.timeStamp);
    if (abanada) this.opcoes.aoAbanar?.(abanada, ponto);
  }

  private atualizar(ms: number): void {
    this.rastro.atualizar(ms);
    // Conferir aqui também pega o dedo que o aparelho soltou sem avisar.
    if (this.dedo && !this.dedo.isDown) {
      this.dedo = null;
      this.soltoMs = 0;
      this.opcoes.aoSoltar?.();
    }
    if (this.dedo || this.riscos.length === 0) return;
    // A espera deixa levantar o dedo entre um lado e outro do triângulo. Desenho pronto não espera tudo.
    this.soltoMs += ms;
    if (this.soltoMs < A.esperaReconhecidoMs) return;
    const resposta = reconhecer(this.riscos);
    if (!resposta.gesto && this.soltoMs < A.esperaSoltarMs) return;
    const riscos = this.riscos;
    this.riscos = [];
    this.rastro.sumir();
    this.opcoes.aoDesenhar?.(resposta, riscos);
  }
}
