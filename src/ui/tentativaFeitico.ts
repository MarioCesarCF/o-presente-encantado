import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import textos from '../data/textos.json';
import type { Abanada } from '../systems/spells/abanada';
import type { Dificuldade } from '../systems/spells/dificuldade';
import type { Gesto, Ponto, Resposta, Risco } from '../systems/spells/reconhecedor';
import { AreaDesenho } from './areaDesenho';
import { Demonstracao } from './demonstracao';
import { Leque } from './leque';
import { CORES, FONTES, TELA } from './tema';
import { VelaTempo } from './velaTempo';

const A = ajustes.feiticos.aula;
const MEIO = TELA.largura / 2;

/** `parada`: conversas e efeitos. `mostrando`: a vela ainda não queima. `tentando`: a vela queima. */
type Estado = 'parada' | 'mostrando' | 'tentando';

interface Avisos {
  /** Desenhou a forma certa. */
  aoAcertar: (ponto: Ponto) => void;
  /** Desenhou outra coisa ou a vela acabou. */
  aoErrar: (ponto: Ponto) => void;
  /** A cada ida e volta do leque. */
  aoAbanar: (abanada: Abanada, ponto: Ponto) => void;
  /** O vento funcionou. Com `continua`, o dedo ainda está na tela e ela pode seguir abanando. */
  aoVentar: (continua: boolean) => void;
  /** Soltou o dedo depois de um vento que funcionou, e ainda falta outro. */
  aoRepetir: () => void;
}

/** Desenhar um feitiço com vela, linha-guia, leque e estrelas. A cena decide o que cada resultado faz. */
export class TentativaFeitico {
  readonly area: AreaDesenho;
  private readonly demonstracao: Demonstracao;
  private readonly leque: Leque;
  private readonly vela: VelaTempo;
  private readonly instrucao: Phaser.GameObjects.Text;
  private estrelas: Phaser.GameObjects.Star[] = [];
  private espera: Phaser.Time.TimerEvent | null = null;
  private estado: Estado = 'parada';
  private gesto: Gesto = 'circulo';
  private restaMs = 0;
  private abanadas = 0;
  /** O vento já funcionou com o dedo ainda na tela, então soltar não é erro. */
  private ventou = false;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly dificuldade: Dificuldade,
    private readonly avisos: Avisos,
  ) {
    this.area = new AreaDesenho(cena, {
      aoEncostar: (ponto) => this.encostar(ponto),
      aoMover: (ponto) => this.leque.mover(ponto),
      aoSoltar: () => this.leque.guardar(),
      aoDesenhar: (resposta, riscos) => this.conferir(resposta, riscos),
      aoAbanar: (abanada, ponto) => this.abanar(abanada, ponto),
    });
    this.area.ligada = false;
    this.demonstracao = new Demonstracao(cena);
    this.leque = new Leque(cena);
    this.vela = new VelaTempo(cena, 215, 226);
    this.instrucao = cena.add
      .text(MEIO, 618, '', {
        fontFamily: FONTES.forte,
        fontSize: 60,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5)
      .setDepth(8);
    const atualizar = (_agora: number, ms: number) => this.atualizar(ms);
    cena.events.on(Phaser.Scenes.Events.UPDATE, atualizar);
    cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => cena.events.off(Phaser.Scenes.Events.UPDATE, atualizar));
  }

  /** Escolhe o gesto e mostra uma estrela apagada para cada acerto que falta. */
  preparar(gesto: Gesto, acertos: number): void {
    this.gesto = gesto;
    this.area.usarRastroDeVento(gesto === 'vaivem');
    this.apagarEstrelas();
    this.estrelas = Array.from({ length: acertos }, (_, i) =>
      this.cena.add
        .star(MEIO + (i - (acertos - 1) / 2) * 64, 682, 5, 12, 26, CORES.roxoEscuro, 0.6)
        .setStrokeStyle(4, CORES.branco)
        .setDepth(8),
    );
  }

  /** A mãozinha desenha o gesto e depois a vela acende. */
  ensinar(instrucao: string): void {
    this.comecar(instrucao);
    this.demonstracao.mostrar(this.gesto, () => this.acenderVela());
  }

  /** Só o texto. A vela acende depois da espera. */
  pedir(instrucao: string, esperaMs: number): void {
    this.comecar(instrucao);
    this.espera = this.cena.time.delayedCall(esperaMs, () => this.acenderVela());
  }

  /** Interrompe a tentativa e não deixa desenhar. */
  parar(): void {
    this.estado = 'parada';
    this.espera?.remove();
    this.area.desligar();
  }

  /** Fim do feitiço: esconde tudo. */
  terminar(): void {
    this.parar();
    this.escrever('');
    this.vela.mostrar(null);
    this.demonstracao.esconderGuia();
    this.apagarEstrelas();
  }

  escrever(texto: string): void {
    this.instrucao.setText(texto);
  }

  acenderEstrela(indice: number): void {
    const estrela = this.estrelas[indice];
    if (!estrela) return;
    estrela.setFillStyle(CORES.dourado);
    this.cena.tweens.add({ targets: estrela, scale: { from: 2.2, to: 1 }, angle: 360, duration: 500, ease: 'Back.out' });
  }

  private apagarEstrelas(): void {
    for (const estrela of this.estrelas) estrela.destroy();
    this.estrelas = [];
  }

  private comecar(instrucao: string): void {
    this.estado = 'mostrando';
    this.escrever(instrucao);
    this.vela.mostrar(this.dificuldade.tempoMs === null ? null : 1);
    if (this.dificuldade.comGuia) this.demonstracao.mostrarGuia(this.gesto);
    else this.demonstracao.esconderGuia();
    this.abanadas = 0;
    this.ventou = false;
    this.area.ligada = true;
  }

  private acenderVela(): void {
    this.estado = 'tentando';
    this.restaMs = this.dificuldade.tempoMs ?? 0;
  }

  private atualizar(ms: number): void {
    const tempo = this.dificuldade.tempoMs;
    if (this.estado !== 'tentando' || tempo === null) return;
    this.restaMs -= ms;
    this.vela.mostrar(this.restaMs / tempo);
    // Quem já está desenhando pode terminar.
    if (this.restaMs <= 0 && !this.area.desenhando) this.errar({ x: MEIO, y: 335 });
  }

  private encostar(ponto: Ponto): void {
    if (this.estado === 'mostrando') {
      this.demonstracao.parar();
      this.espera?.remove();
      this.acenderVela();
    }
    this.abanadas = 0;
    if (this.gesto === 'vaivem') this.leque.pegar(ponto);
  }

  private conferir({ gesto, motivo }: Resposta, riscos: Risco[]): void {
    if (this.estado !== 'tentando') return;
    if (this.ventou) {
      this.avisos.aoRepetir();
      return;
    }
    if (motivo === 'pequeno') return; // toque sem querer
    const ponto = centroDe(riscos);
    if (gesto !== this.gesto) this.errar(ponto);
    else if (gesto === 'vaivem') this.ventar();
    else {
      this.parar();
      this.avisos.aoAcertar(ponto);
    }
  }

  private errar(ponto: Ponto): void {
    this.parar();
    this.escrever(textos.feiticoErrou);
    this.avisos.aoErrar(ponto);
  }

  private abanar(abanada: Abanada, ponto: Ponto): void {
    if (this.estado !== 'tentando' || this.gesto !== 'vaivem') return;
    this.leque.abrir();
    this.area.rastro.brilhar(ponto, Math.round(5 + 12 * abanada.forca));
    this.avisos.aoAbanar(abanada, ponto);
    if (++this.abanadas < A.abanadasPorVento) return;
    this.abanadas = 0;
    this.ventar();
  }

  /** Ela pode continuar abanando sem soltar o dedo, a não ser que a cena pare a tentativa. */
  private ventar(): void {
    const continua = this.area.desenhando;
    if (!continua) this.parar();
    this.avisos.aoVentar(continua);
    if (this.estado !== 'tentando') return;
    this.ventou = true;
    this.acenderVela();
  }
}

function centroDe(riscos: Risco[]): Ponto {
  const pontos = riscos.flat();
  const soma = pontos.reduce((s, p) => ({ x: s.x + p.x, y: s.y + p.y }), { x: 0, y: 0 });
  return { x: soma.x / pontos.length, y: soma.y / pontos.length };
}
