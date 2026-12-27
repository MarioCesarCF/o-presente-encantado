import dados from '../data/capitulos.json';
import { ehItem, ehObjetivo, ehPista } from './aventura';
import { CENAS_SALVAS, type Progresso } from './salvamento';

export interface Capitulo {
  numero: string;
  nome: string;
  imagem: string;
  /** O que a partida passa a ter. O nome, o bicho e o fim já visto continuam. */
  comeco: Pick<Progresso, 'cena' | 'fala' | 'itens' | 'pistas' | 'objetivo'>;
}

/** Confere os dados do JSON: um capítulo errado aparece na hora, e não como salvamento estragado depois. */
export const CAPITULOS: readonly Capitulo[] = dados.map(({ numero, nome, imagem, cena, objetivo, ...resto }) => {
  const itens: string[] = resto.itens;
  const pistas: string[] = resto.pistas;
  const cenaSalva = CENAS_SALVAS.find((c) => c === cena);
  if (!cenaSalva) throw new Error(`${numero}: cena desconhecida "${cena}"`);
  if (!itens.every(ehItem) || !pistas.every(ehPista)) throw new Error(`${numero}: item ou pista desconhecida`);
  if (objetivo !== null && !ehObjetivo(objetivo)) throw new Error(`${numero}: objetivo desconhecido "${objetivo}"`);
  return { numero, nome, imagem, comeco: { cena: cenaSalva, fala: 0, itens, pistas, objetivo } };
});
