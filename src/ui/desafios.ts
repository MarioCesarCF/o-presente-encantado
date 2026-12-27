import type Phaser from 'phaser';
import dadosCoruja from '../data/fase-coruja-aula.json';
import dadosGata from '../data/fase-gata-aula.json';
import dadosPeixe from '../data/fase-peixe-aula.json';
import textos from '../data/textos.json';
import type { Animal } from '../systems/animais';
import { lerFasePeixe } from '../systems/nado';
import { lerFaseGata } from '../systems/plataforma';
import { lerFaseCoruja } from '../systems/voo';
import { VOAR } from './controlesCoruja';
import { DIREITA, PULAR } from './controlesGata';
import { PercursoCoruja } from './percursoCoruja';
import { PercursoGata } from './percursoGata';
import { PercursoPeixe } from './percursoPeixe';

/** O que a aula precisa saber de um percurso, seja qual for o bicho. */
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

interface Desafio {
  fundo: string;
  /** Quanto o fundo anda junto com o cenário. */
  paralaxe: number;
  /** Pontos seguros em que dá para recomeçar, sem contar a chegada. */
  pontos: number;
  montar(cena: Phaser.Scene, ponto: number, avisos: Avisos): { percurso: Percurso; instrucoes: Instrucao[] };
}

const PROFESSORA = [168, 280] as const;
const gata = lerFaseGata(dadosGata);
const coruja = lerFaseCoruja(dadosCoruja);
const peixe = lerFasePeixe(dadosPeixe);

/** O desafio de cada bicho na aula, com a professora esperando na chegada. */
export const DESAFIOS: Record<Animal, Desafio> = {
  gata: {
    fundo: 'sala-transformacao',
    paralaxe: 0.4,
    pontos: gata.plataformas.filter((p) => p.seguro).length,
    montar(cena, seguro, { aoSalvar, aoChegar }) {
      const chegada = gata.plataformas.at(-1)!;
      // Primeira borda com vão: a mãozinha ensina a pular um pouco antes dela.
      const primeiroVao = gata.plataformas[1]!.x + gata.plataformas[1]!.largura;
      let pulou = false;
      const percurso = new PercursoGata(cena, gata, {
        seguro,
        aoAcontecer: (evento) => {
          if (evento.tipo === 'pulou') pulou = percurso.gata.x > primeiroVao - 330;
          if (evento.tipo === 'seguro') aoSalvar(evento.indice);
          if (evento.tipo !== 'chegou') return;
          percurso.gata.lado = 1; // olhando para a professora
          aoChegar();
        },
      });
      percurso.destino = chegada.x + 110;
      percurso.acrescentar(
        cena.add.image(chegada.x + 480, chegada.y + 4, 'caldeirao').setOrigin(0.5, 1).setDisplaySize(130, 130),
        professora(cena, 'miau', chegada.x + 345, chegada.y + 4),
      );
      return {
        percurso,
        instrucoes: [
          { texto: textos.segureParaAndar, lugar: DIREITA, feita: () => percurso.gata.x > primeiroVao - 330 },
          { texto: textos.toqueParaPular, lugar: PULAR, feita: () => pulou },
        ],
      };
    },
  },
  coruja: {
    fundo: 'sala-transformacao',
    paralaxe: 0.4,
    pontos: coruja.poleiros.length - 1,
    montar(cena, poleiro, { aoSalvar, aoChegar }) {
      const chegada = coruja.poleiros.at(-1)!;
      const percurso = new PercursoCoruja(cena, coruja, {
        poleiro,
        aoAcontecer: (evento) => {
          if (evento.tipo === 'pousou' && !percurso.coruja.chegou) aoSalvar(evento.indice);
          if (evento.tipo === 'chegou') aoChegar();
        },
      });
      const chao = 480;
      const tapete = cena.add.image(chegada.x + 120, chao - 3, 'movel-tapete').setOrigin(0).setDisplaySize(560, 400);
      percurso.acrescentar(
        tapete,
        cena.add.image(chegada.x + 480, chao + 4, 'caldeirao').setOrigin(0.5, 1).setDisplaySize(130, 130),
        professora(cena, 'miau-coruja', chegada.x + 310, chao + 4),
      );
      const instrucao = { texto: textos.segureParaVoar, lugar: VOAR, feita: () => percurso.coruja.estado !== 'poleiro' };
      return { percurso, instrucoes: [instrucao] };
    },
  },
  peixe: {
    fundo: 'fundo-pocao',
    paralaxe: 0.3,
    pontos: peixe.anemonas.length - 1,
    montar(cena, anemona, { aoSalvar, aoChegar }) {
      const chegada = peixe.anemonas.at(-1)!;
      const inicio = peixe.anemonas[0]!;
      const percurso = new PercursoPeixe(cena, peixe, {
        anemona,
        aoAcontecer: (evento) => {
          if (evento.tipo === 'abrigou' && !percurso.peixe.chegou) aoSalvar(evento.indice);
          if (evento.tipo === 'chegou') aoChegar();
        },
      });
      const miau = professora(cena, 'miau-peixe', chegada.x + 290, chegada.y + peixe.celula / 2 + 4);
      percurso.acrescentar(miau);
      const nadou = () => Math.hypot(percurso.peixe.x - inicio.x, percurso.peixe.y - inicio.y) > 90;
      return { percurso, instrucoes: [{ texto: textos.segureParaNadar, lugar: { x: 620, y: 250 }, feita: nadou }] };
    },
  },
};

function professora(cena: Phaser.Scene, imagem: string, x: number, y: number): Phaser.GameObjects.Image {
  const miau = cena.add.image(x, y, imagem).setOrigin(0.5, 0.985).setDisplaySize(...PROFESSORA);
  cena.tweens.add({ targets: miau, angle: { from: -1.5, to: 1.5 }, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  return miau;
}
