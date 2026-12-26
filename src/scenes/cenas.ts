import type { CenaSalva } from '../systems/salvamento';

export const CENAS = {
  carregar: 'carregar',
  titulo: 'titulo',
  escolherNome: 'escolher-nome',
  apresentacao: 'apresentacao' satisfies CenaSalva,
  corrida: 'corrida' satisfies CenaSalva,
  encontro: 'encontro' satisfies CenaSalva,
  umAnoDepois: 'um-ano-depois' satisfies CenaSalva,
  sala: 'sala' satisfies CenaSalva,
  salaPintada: 'sala-pintada' satisfies CenaSalva,
  diretoria: 'diretoria' satisfies CenaSalva,
  fimCapitulo1: 'fim-capitulo-1' satisfies CenaSalva,
  bolsinha: 'bolsinha',
  caderno: 'caderno',
} as const;
