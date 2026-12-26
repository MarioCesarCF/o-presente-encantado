import Phaser from 'phaser';
import { TELA } from './tema';

/** Toque em qualquer lugar ou tecla. Chame antes de criar os botões, que ficam por cima. */
export function aoTocarNaTela(cena: Phaser.Scene, teclas: string[], acao: () => void): Phaser.GameObjects.Zone {
  const zona = cena.add
    .zone(0, 0, TELA.largura, TELA.altura)
    .setOrigin(0)
    .setInteractive()
    .on(Phaser.Input.Events.POINTER_DOWN, acao);
  cena.input.keyboard?.on('keydown', (evento: KeyboardEvent) => {
    if (evento.repeat || !teclas.includes(evento.key)) return;
    evento.preventDefault();
    acao();
  });
  return zona;
}
