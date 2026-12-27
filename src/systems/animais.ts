/** Bichos em que a heroína pode se transformar. A escolha é feita na aula e vale até o fim do jogo. */
export const ANIMAIS = ['gata', 'coruja', 'peixe'] as const;
export type Animal = (typeof ANIMAIS)[number];

export function ehAnimal(valor: unknown): valor is Animal {
  return ANIMAIS.some((animal) => animal === valor);
}
