import dados from '../data/aventura.json';
import { aplicarNome, medirTexto, quebrarLinhas } from './falas';

export type ItemId = keyof typeof dados.itens;
export type PistaId = keyof typeof dados.pistas;
export type ObjetivoId = keyof typeof dados.objetivos;

/** Medidas dos textos da bolsinha e do caderno, na base de 1280 × 720. */
export const MEDIDAS_AVENTURA = {
  objetivo: { tamanho: 36, largura: 640 },
  pista: { tamanho: 32, largura: 860 },
  item: { tamanho: 48, largura: 640, maximoLinhas: 4 },
} as const;

export const ehItem = (id: unknown): id is ItemId => typeof id === 'string' && Object.hasOwn(dados.itens, id);
export const ehPista = (id: unknown): id is PistaId => typeof id === 'string' && Object.hasOwn(dados.pistas, id);
export const ehObjetivo = (id: unknown): id is ObjetivoId =>
  typeof id === 'string' && Object.hasOwn(dados.objetivos, id);

export const itemDe = (id: ItemId) => dados.itens[id];
export const pistaDe = (id: PistaId) => dados.pistas[id];
export const objetivoDe = (id: ObjetivoId): string => dados.objetivos[id];

/** Acrescenta no fim, sem repetir. */
export function juntar<T>(lista: readonly T[], novo: T): T[] {
  return lista.includes(novo) ? [...lista] : [...lista, novo];
}

export function linhasDoItem(id: ItemId, heroina: string): string[] {
  const { largura, tamanho } = MEDIDAS_AVENTURA.item;
  return quebrarLinhas(aplicarNome(itemDe(id).texto, heroina), largura, (t) => medirTexto(t, tamanho, 'normal'));
}
