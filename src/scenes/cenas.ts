import type { CenaSalva } from '../systems/salvamento';

export const CENAS = {
  carregar: 'carregar',
  titulo: 'titulo',
  escolherNome: 'escolher-nome',
  apresentacao: 'apresentacao' satisfies CenaSalva,
  corrida: 'corrida' satisfies CenaSalva,
  encontro: 'encontro' satisfies CenaSalva,
  umAnoDepois: 'um-ano-depois' satisfies CenaSalva,
} as const;
