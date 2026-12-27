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
  aulaFeiticos: 'aula-feiticos' satisfies CenaSalva,
  aulaTransformacao: 'aula-transformacao' satisfies CenaSalva,
  salao: 'salao' satisfies CenaSalva,
  caminhoParede: 'caminho-parede' satisfies CenaSalva,
  fimCapitulo3: 'fim-capitulo-3' satisfies CenaSalva,
  bolsinha: 'bolsinha',
  caderno: 'caderno',
  treinoLivre: 'treino-livre',
  instalar: 'instalar',
} as const;
