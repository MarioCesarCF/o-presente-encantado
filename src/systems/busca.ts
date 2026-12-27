import dados from '../data/busca.json';
import { medirTexto, quebrarLinhas } from './falas';

export interface Lugar {
  id: string;
  nome: string;
  imagem: string;
  x: number;
  y: number;
}

/** O que aparece no lugar certo. */
export interface Visita {
  fundo: string[];
  enfeites: { imagem: string; x: number; y: number; largura: number; altura: number }[];
  /** Onde está o rastro gelado do fantasma. */
  rastro: { x: number; y: number };
}

export interface Charada {
  texto: string;
  desenho: string;
  lugar: string;
  /** A última não tem: na biblioteca está o próprio fantasma. */
  visita: Visita | null;
}

export const LUGARES: readonly Lugar[] = dados.lugares;
export const CHARADAS: readonly Charada[] = dados.charadas;

/** Medidas do texto da charada, na base de 1280 × 720. */
export const MEDIDAS_CHARADA = { tamanho: 42, largura: 780, maximoLinhas: 2 } as const;

export const linhasDaCharada = ({ texto }: Charada): string[] =>
  quebrarLinhas(texto, MEDIDAS_CHARADA.largura, (t) => medirTexto(t, MEDIDAS_CHARADA.tamanho, 'normal'));

/** O número guardado alterna mapa e visita: 0 é o mapa da primeira charada; 1, a visita dela; e assim por diante. */
export const PARTES_BUSCA = CHARADAS.length * 2 - 1;

export interface Momento {
  numero: number;
  visitando: boolean;
}

export function momentoDe(parte: number): Momento {
  const valida = parte < PARTES_BUSCA ? parte : 0;
  return { numero: Math.floor(valida / 2), visitando: valida % 2 === 1 };
}

export const parteDoMapa = (numero: number): number => numero * 2;
export const parteDaVisita = (numero: number): number => numero * 2 + 1;

export function lugarDe(id: string): Lugar {
  const lugar = LUGARES.find((l) => l.id === id);
  if (!lugar) throw new Error(`Lugar desconhecido: "${id}"`);
  return lugar;
}

/** Onde as duas estão quando o mapa abre: no último lugar que acharam. */
export const lugarDeSaida = (numero: number): Lugar => lugarDe(CHARADAS[numero - 1]?.lugar ?? dados.partida);

/** Uma charada em aberto. Errar só aproxima a ajuda da Violeta. */
export class EstadoCharada {
  private erros = 0;

  constructor(readonly charada: Charada) {}

  get comAjuda(): boolean {
    return this.erros >= dados.errosParaAjudar;
  }

  /** Devolve se é o lugar certo. */
  tentar(lugar: string): boolean {
    if (lugar === this.charada.lugar) return true;
    this.erros++;
    return false;
  }
}
