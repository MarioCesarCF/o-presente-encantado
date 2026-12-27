import dados from '../data/salao.json';
import type { Personagem } from './falas';

/** O que cada pista descreve. As três se veem no desenho e nenhuma depende de cor. */
export const MARCAS = ['cabeca', 'mao', 'bolinhas'] as const;
export type Marca = (typeof MARCAS)[number];

export interface Fantasma {
  id: Personagem;
  /** Lugar no salão. */
  x: number;
  marcas: string[];
}

export interface PistaSalao {
  marca: Marca;
  quemConta: Personagem;
}

export const FANTASMAS = dados.fantasmas as Fantasma[];
/** Na ordem em que a jogadora ouve. */
export const PISTAS_SALAO = dados.pistas as PistaSalao[];

export const combina = (fantasma: Fantasma, { marca }: PistaSalao): boolean => fantasma.marcas.includes(marca);

/** Quem ainda pode ser depois destas pistas. */
export function quemFica(pistas: readonly PistaSalao[]): Fantasma[] {
  return FANTASMAS.filter((fantasma) => pistas.every((pista) => combina(fantasma, pista)));
}
