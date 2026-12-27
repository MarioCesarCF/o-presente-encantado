import type Phaser from 'phaser';
import type { Animal } from '../systems/animais';

/** A heroína já transformada, parada. O peixinho fica no ar, dentro de uma bolha de água. */
const BICHOS: Record<Animal, { imagem: string; largura: number; altura: number; base: number; subir: number }> = {
  gata: { imagem: 'gata-parada', largura: 165, altura: 123, base: 0.985, subir: 0 },
  coruja: { imagem: 'coruja-parada', largura: 165, altura: 150, base: 0.93, subir: 0 },
  peixe: { imagem: 'peixe-nada-1', largura: 150, altura: 116, base: 1, subir: 70 },
};

export function criarBicho(
  palco: Phaser.GameObjects.Container,
  animal: Animal,
  x: number,
  chao: number,
): Phaser.GameObjects.Image {
  const { imagem, largura, altura, base, subir } = BICHOS[animal];
  const bicho = palco.scene.add.image(x, chao - subir, imagem).setOrigin(0.5, base).setDisplaySize(largura, altura);
  palco.add(bicho);
  return bicho;
}

/** Bolha de água em volta do peixinho, que está fora da água. Os outros bichos não precisam. */
export function criarBolha(animal: Animal, bicho: Phaser.GameObjects.Image): Phaser.GameObjects.Image | null {
  if (animal !== 'peixe') return null;
  const { scene: cena, parentContainer: palco } = bicho;
  const bolha = cena.add.image(bicho.x, bicho.y - bicho.displayHeight / 2, 'bolha').setDisplaySize(210, 210);
  palco.add(bolha);
  cena.tweens.add({ targets: [bicho, bolha], y: '-=14', duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  return bolha;
}
