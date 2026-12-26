/** Medidas do cenário do corredor, usado na corrida e na cena do fantasma. */
export const CORREDOR = {
  largura: 1280,
  altura: 900,
  /** Onde pisa quem está perto de nós. */
  chaoFrente: 616,
  /** Onde pisam os alunos ao fundo, encostados na parede. */
  chaoFundo: 546,
  tamanhoFrente: [154, 231],
  tamanhoFundo: [98, 147],
} as const;
