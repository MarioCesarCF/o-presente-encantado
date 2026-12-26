import Phaser from 'phaser';
import textos from '../data/textos.json';
import type { Gesto } from '../systems/spells/reconhecedor';
import { AreaDesenho } from '../ui/areaDesenho';
import { Botao } from '../ui/Botao';
import { criarBotaoSom } from '../ui/botaoSom';
import { caminhoDe, Demonstracao } from '../ui/demonstracao';
import { EfeitosFeiticos } from '../ui/efeitosFeiticos';
import { Leque } from '../ui/leque';
import type { DadosPainel } from '../ui/Painel';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar } from '../ui/transicao';
import { CENAS } from './cenas';
import { montarSalaDosFeiticos } from './salaDosFeiticos';

const SIMBOLOS = [
  { feitico: 'luz', gesto: 'circulo', x: 340 },
  { feitico: 'escudo', gesto: 'triangulo', x: 640 },
  { feitico: 'vento', gesto: 'vaivem', x: 940 },
] as const satisfies { feitico: string; gesto: Gesto; x: number }[];

/** Os três feitiços sem relógio, sem erro e sem objetivo. Abre por cima de qualquer cena. */
export class TreinoLivre extends Phaser.Scene {
  constructor() {
    super(CENAS.treinoLivre);
  }

  create({ origem }: DadosPainel): void {
    const { heroina, planta, voadores } = montarSalaDosFeiticos(this, true);
    const efeitos = new EfeitosFeiticos(this, heroina, planta);
    this.mostrarSimbolos();
    const area: AreaDesenho = new AreaDesenho(this, {
      aoEncostar: () => demonstracao.parar(),
      aoMover: (ponto) => leque.mover(ponto),
      aoSoltar: () => leque.guardar(),
      aoAbanar: (abanada, ponto) => {
        // O triângulo pode ter uma volta parecida com abanada, então o leque só aparece na segunda.
        if (abanada.numero < 2) return;
        if (abanada.numero === 2) {
          area.usarRastroDeVento(true);
          leque.pegar(ponto);
          leque.abrir();
        }
        area.rastro.brilhar(ponto, Math.round(5 + 12 * abanada.forca));
        efeitos.rajada(abanada, ponto);
        voadores.empurrar(abanada.direcao, abanada.forca);
        heroina.setTexture('heroina-ri');
      },
      aoDesenhar: ({ gesto }, riscos) => {
        area.usarRastroDeVento(false);
        const ponto = riscos[0]![0]!;
        if (gesto === 'circulo') efeitos.clarao(ponto);
        if (gesto === 'triangulo') efeitos.escudo();
        if (gesto) heroina.setTexture('heroina-ri');
      },
    });
    const demonstracao = new Demonstracao(this);
    const leque = new Leque(this);
    this.add
      .text(TELA.largura / 2, 84, textos.treinoLivre, {
        fontFamily: FONTES.forte,
        fontSize: 56,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5)
      .setDepth(8);
    const fechar = () => {
      this.scene.resume(origem, {});
      this.scene.stop();
    };
    const voltar = new Botao(this, { x: 84, y: 84, icone: 'icone-voltar', cor: CORES.lilas, aoTocar: fechar }).setDepth(20);
    const som = criarBotaoSom(this).setDepth(20);
    new NavegacaoTeclado(this).usar([voltar, som]);
    this.input.keyboard?.on('keydown-ESC', fechar);
    demonstracao.mostrar('vaivem', () => {});
    entrar(this);
  }

  /** Lembrete dos três gestos, embaixo. */
  private mostrarSimbolos(): void {
    const desenho = this.add.graphics();
    for (const { feitico, gesto, x } of SIMBOLOS) {
      // Pequeno, o vaivém precisa abrir as passadas para não virar um borrão.
      const abre = gesto === 'vaivem' ? 2.3 : 1;
      const simbolo = caminhoDe(gesto, { x: x - 74, y: 0 }, 27).map((p) => new Phaser.Math.Vector2(p.x, 654 + abre * p.y));
      desenho.fillStyle(CORES.creme, 0.92).fillRoundedRect(x - 130, 610, 260, 88, 30);
      desenho.lineStyle(5, CORES.roxoEscuro).strokeRoundedRect(x - 130, 610, 260, 88, 30);
      desenho.lineStyle(gesto === 'vaivem' ? 4 : 7, CORES.roxoEscuro).strokePoints(simbolo, false);
      this.add
        .text(x + 38, 655, textos.feiticos[feitico].nome, { fontFamily: FONTES.forte, fontSize: 38, color: CORES.textoEscuro })
        .setOrigin(0.5);
    }
  }
}
