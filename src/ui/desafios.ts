import type Phaser from 'phaser';
import corujaAula from '../data/fase-coruja-aula.json';
import corujaTorre from '../data/fase-coruja-torre.json';
import gataAula from '../data/fase-gata-aula.json';
import gataTorre1 from '../data/fase-gata-torre-1.json';
import gataTorre2 from '../data/fase-gata-torre-2.json';
import gataTorre3 from '../data/fase-gata-torre-3.json';
import peixeAula from '../data/fase-peixe-aula.json';
import peixeTorre from '../data/fase-peixe-torre.json';
import textos from '../data/textos.json';
import type { Animal } from '../systems/animais';
import { type FasePeixe, lerFasePeixe } from '../systems/nado';
import { type FaseGata, lerFaseGata } from '../systems/plataforma';
import { type FaseCoruja, lerFaseCoruja } from '../systems/voo';
import { VOAR } from './controlesCoruja';
import { DIREITA, PULAR } from './controlesGata';
import { PercursoCoruja } from './percursoCoruja';
import { PercursoGata } from './percursoGata';
import { PercursoPeixe } from './percursoPeixe';
import { COBRE, type CoresPedra } from './pedras';
import { TELA } from './tema';

/** O que a cena precisa saber de um percurso, seja qual for o bicho. */
export interface Percurso {
  readonly controles: { ligados: boolean };
  readonly deslocado: { x: number; y: number };
  atualizar(ms: number): void;
}

/** Texto com a mãozinha apontando, até a jogadora fazer o que ele pede. */
export interface Instrucao {
  texto: string;
  lugar: { x: number; y: number };
  feita: () => boolean;
}

interface Avisos {
  /** Passou por um ponto seguro novo. O primeiro, da partida, é o 0. */
  aoSalvar: (ponto: number) => void;
  aoChegar: () => void;
}

interface Montado {
  percurso: Percurso;
  instrucoes: Instrucao[];
  /** Ponto em que a história continua depois da chegada. */
  fim: number;
  /** Cantinho opcional, fora do caminho. */
  desvio?: { entrou: () => boolean; voltar: () => void };
}

export interface Desafio {
  fundo: string;
  /** Onde o fundo fica quando o cenário anda. */
  moverFundo: (deslocado: { x: number; y: number }) => { x: number; y: number };
  /** Pontos seguros em que dá para recomeçar, sem contar a chegada. */
  pontos: number;
  montar(cena: Phaser.Scene, ponto: number, avisos: Avisos): Montado;
}

const PROFESSORA = [168, 280] as const;
const BURAQUINHO = [150, 169] as const;
/** Distância da borda da última tábua até o buraquinho por onde a gata sai. */
const ATE_O_BURACO = 380;
/** Quanto do fundo da torre fica para baixo enquanto a coruja sobe. */
const SUBIDA_DO_FUNDO = 1080;
const segurosDe = ({ plataformas }: FaseGata) => plataformas.filter((p) => p.seguro).length;

const aula = { gata: lerFaseGata(gataAula), coruja: lerFaseCoruja(corujaAula), peixe: lerFasePeixe(peixeAula) };
const torre = {
  /** Um corredor depois do outro, ligados por buraquinhos. */
  gata: [gataTorre1, gataTorre2, gataTorre3].map(lerFaseGata),
  coruja: lerFaseCoruja(corujaTorre),
  peixe: lerFasePeixe(peixeTorre),
};

/** O desafio de cada bicho na aula, com a professora esperando na chegada. */
export const DESAFIOS_AULA: Record<Animal, Desafio> = {
  gata: {
    fundo: 'sala-transformacao',
    moverFundo: ({ x }) => ({ x: x * 0.4, y: 0 }),
    pontos: segurosDe(aula.gata),
    montar(cena, seguro, avisos) {
      const { plataformas } = aula.gata;
      const chegada = plataformas.at(-1)!;
      // Primeira borda com vão: a mãozinha ensina a pular um pouco antes dela.
      const primeiroVao = plataformas[1]!.x + plataformas[1]!.largura;
      let pulou = false;
      const percurso = montarGata(cena, aula.gata, seguro, 0, avisos, () => {
        pulou = percurso.gata.x > primeiroVao - 330;
      });
      percurso.destino = chegada.x + 110;
      percurso.acrescentar(
        cena.add.image(chegada.x + 480, chegada.y + 4, 'caldeirao').setOrigin(0.5, 1).setDisplaySize(130, 130),
        professora(cena, 'miau', chegada.x + 345, chegada.y + 4),
      );
      return {
        percurso,
        fim: segurosDe(aula.gata),
        instrucoes: [
          { texto: textos.segureParaAndar, lugar: DIREITA, feita: () => percurso.gata.x > primeiroVao - 330 },
          { texto: textos.toqueParaPular, lugar: PULAR, feita: () => pulou },
        ],
      };
    },
  },
  coruja: {
    fundo: 'sala-transformacao',
    moverFundo: ({ x }) => ({ x: x * 0.4, y: 0 }),
    pontos: aula.coruja.poleiros.length - 1,
    montar(cena, poleiro, avisos) {
      const chegada = aula.coruja.poleiros.at(-1)!;
      const percurso = montarCoruja(cena, aula.coruja, poleiro, 'espuma', avisos);
      const chao = 480;
      const tapete = cena.add.image(chegada.x + 120, chao - 3, 'movel-tapete').setOrigin(0).setDisplaySize(560, 400);
      percurso.acrescentar(
        tapete,
        cena.add.image(chegada.x + 480, chao + 4, 'caldeirao').setOrigin(0.5, 1).setDisplaySize(130, 130),
        professora(cena, 'miau-coruja', chegada.x + 310, chao + 4),
      );
      const instrucao = { texto: textos.segureParaVoar, lugar: VOAR, feita: () => percurso.coruja.estado !== 'poleiro' };
      return { percurso, instrucoes: [instrucao], fim: this.pontos };
    },
  },
  peixe: {
    fundo: 'fundo-pocao',
    moverFundo: ({ x }) => ({ x: x * 0.3, y: 0 }),
    pontos: aula.peixe.anemonas.length - 1,
    montar(cena, anemona, avisos) {
      const chegada = aula.peixe.anemonas.at(-1)!;
      const inicio = aula.peixe.anemonas[0]!;
      const percurso = montarPeixe(cena, aula.peixe, anemona, avisos);
      percurso.acrescentar(professora(cena, 'miau-peixe', chegada.x + 290, chegada.y + aula.peixe.celula / 2 + 4));
      const nadou = () => Math.hypot(percurso.peixe.x - inicio.x, percurso.peixe.y - inicio.y) > 90;
      const instrucao = { texto: textos.segureParaNadar, lugar: { x: 620, y: 250 }, feita: nadou };
      return { percurso, instrucoes: [instrucao], fim: this.pontos };
    },
  },
};

/** O caminho de cada bicho até o quarto secreto. Ela já sabe se mover, então não há instruções. */
export const DESAFIOS_TORRE: Record<Animal, Desafio> = {
  gata: {
    fundo: 'parede-dentro',
    moverFundo: ({ x }) => ({ x: x * 0.4, y: 0 }),
    pontos: torre.gata.reduce((soma, fase) => soma + segurosDe(fase), 0),
    montar(cena, ponto, avisos) {
      let corredor = 0;
      let antes = 0;
      while (ponto >= antes + segurosDe(torre.gata[corredor]!)) antes += segurosDe(torre.gata[corredor++]!);
      const fase = torre.gata[corredor]!;
      const [inicio, chegada] = [fase.plataformas[0]!, fase.plataformas.at(-1)!];
      const percurso = montarGata(cena, fase, ponto - antes, antes, avisos);
      percurso.destino = chegada.x + ATE_O_BURACO;
      const ultimo = corredor === torre.gata.length - 1;
      percurso.acrescentar(
        buraquinho(cena, 'buraquinho', inicio.x + inicio.largura / 2, inicio.y),
        buraquinho(cena, ultimo ? 'buraquinho-luz' : 'buraquinho', percurso.destino, chegada.y),
      );
      const montado: Montado = { percurso, instrucoes: [], fim: antes + segurosDe(fase) };
      if (corredor !== 1) return montado;

      const cantinho = buraquinho(cena, 'buraquinho-luz', 130, inicio.y);
      percurso.acrescentar(cantinho);
      cena.tweens.add({ targets: cantinho, scaleX: '*=1.06', scaleY: '*=1.06', duration: 600, yoyo: true, repeat: -1 });
      return {
        ...montado,
        desvio: {
          entrou: () => percurso.gata.x < 145 && !percurso.gata.noAr,
          voltar: () => {
            percurso.gata.x = 270;
            percurso.gata.lado = 1;
          },
        },
      };
    },
  },
  coruja: {
    fundo: 'fundo-torre',
    moverFundo: ({ x }) => ({ x: x * 0.1, y: SUBIDA_DO_FUNDO * (1 - x / (torre.coruja.largura - TELA.largura)) }),
    pontos: torre.coruja.poleiros.length - 1,
    montar(cena, poleiro, avisos) {
      const percurso = montarCoruja(cena, torre.coruja, poleiro, 'nuvens', avisos);
      percurso.acrescentar(cena.add.image(torre.coruja.largura + 5, 0, 'torre-janela').setOrigin(1, 0));
      return { percurso, instrucoes: [], fim: this.pontos };
    },
  },
  peixe: {
    fundo: 'fundo-cano',
    moverFundo: ({ x, y }) => ({ x: x * 0.3, y: y * 0.3 }),
    pontos: torre.peixe.anemonas.length - 1,
    montar(cena, anemona, avisos) {
      const { x, y } = torre.peixe.anemonas.at(-1)!;
      const percurso = montarPeixe(cena, torre.peixe, anemona, avisos, COBRE);
      percurso.acrescentar(cena.add.image(x - 80, y - 60, 'saida-cano').setDisplaySize(170, 170));
      return { percurso, instrucoes: [], fim: this.pontos };
    },
  },
};

/** `antes` são os pontos dos corredores que já ficaram para trás. */
function montarGata(
  cena: Phaser.Scene,
  fase: FaseGata,
  seguro: number,
  antes: number,
  { aoSalvar, aoChegar }: Avisos,
  aoPular?: () => void,
): PercursoGata {
  const percurso: PercursoGata = new PercursoGata(cena, fase, {
    seguro,
    aoAcontecer: (evento) => {
      if (evento.tipo === 'pulou') aoPular?.();
      if (evento.tipo === 'seguro') aoSalvar(antes + evento.indice);
      if (evento.tipo !== 'chegou') return;
      percurso.gata.lado = 1; // olhando para a chegada
      aoChegar();
    },
  });
  return percurso;
}

function montarCoruja(
  cena: Phaser.Scene,
  fase: FaseCoruja,
  poleiro: number,
  chao: 'espuma' | 'nuvens',
  { aoSalvar, aoChegar }: Avisos,
): PercursoCoruja {
  const percurso: PercursoCoruja = new PercursoCoruja(cena, fase, {
    poleiro,
    chao,
    aoAcontecer: (evento) => {
      if (evento.tipo === 'pousou' && !percurso.coruja.chegou) aoSalvar(evento.indice);
      if (evento.tipo === 'chegou') aoChegar();
    },
  });
  return percurso;
}

function montarPeixe(
  cena: Phaser.Scene,
  fase: FasePeixe,
  anemona: number,
  { aoSalvar, aoChegar }: Avisos,
  pedras?: CoresPedra,
): PercursoPeixe {
  const percurso: PercursoPeixe = new PercursoPeixe(cena, fase, {
    anemona,
    pedras,
    aoAcontecer: (evento) => {
      if (evento.tipo === 'abrigou' && !percurso.peixe.chegou) aoSalvar(evento.indice);
      if (evento.tipo === 'chegou') aoChegar();
    },
  });
  return percurso;
}

function buraquinho(cena: Phaser.Scene, imagem: string, x: number, chao: number): Phaser.GameObjects.Image {
  return cena.add.image(x, chao + 2, imagem).setOrigin(0.5, 1).setDisplaySize(...BURAQUINHO);
}

function professora(cena: Phaser.Scene, imagem: string, x: number, y: number): Phaser.GameObjects.Image {
  const miau = cena.add.image(x, y, imagem).setOrigin(0.5, 0.985).setDisplaySize(...PROFESSORA);
  cena.tweens.add({ targets: miau, angle: { from: -1.5, to: 1.5 }, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  return miau;
}
