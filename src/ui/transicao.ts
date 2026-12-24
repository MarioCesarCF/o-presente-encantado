import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';

const COR = [43, 29, 82] as const;

/** Clareia a tela na entrada de uma cena e religa os controles que `irPara` desligou nela. */
export function entrar(cena: Phaser.Scene): void {
  ligarControles(cena, true);
  cena.cameras.main.fadeIn(ajustes.transicaoMs, ...COR);
}

/** Escurece a tela e troca de cena. Toques e teclas ficam desligados até lá. */
export function irPara(cena: Phaser.Scene, destino: string): void {
  ligarControles(cena, false);
  const camera = cena.cameras.main;
  camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => cena.scene.start(destino));
  camera.fadeOut(ajustes.transicaoMs, ...COR);
}

function ligarControles(cena: Phaser.Scene, ligados: boolean): void {
  cena.input.enabled = ligados;
  if (cena.input.keyboard) cena.input.keyboard.enabled = ligados;
}
