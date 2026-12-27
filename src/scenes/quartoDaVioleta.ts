import type Phaser from 'phaser';
import dados from '../data/quarto.json';

/** Onde as pessoas pisam no quarto, acima da caixa de fala. */
export const CHAO = 462;

/** Os móveis e o diário na mesa, pelo nome da imagem. */
export function mobiliar(cena: Phaser.Scene): Map<string, Phaser.GameObjects.Image> {
  return new Map(
    [...dados.objetos, dados.diario].map(({ imagem, x, y, largura, altura }) => [
      imagem,
      cena.add.image(x, y, imagem).setDisplaySize(largura, altura),
    ]),
  );
}

export function criarPessoa(cena: Phaser.Scene, x: number, imagem: string): Phaser.GameObjects.Image {
  return cena.add.image(x, CHAO, imagem).setOrigin(0.5, 0.95).setDisplaySize(147, 220);
}
