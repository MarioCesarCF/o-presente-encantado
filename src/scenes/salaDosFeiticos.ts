import Phaser from 'phaser';
import dados from '../data/sala.json';
import { tocarSom } from '../systems/audio';
import type { Ponto } from '../systems/spells/reconhecedor';
import { Voadores } from '../ui/voadores';
import { montarSala, PROFESSOR } from './salaDeAula';

/** Parte da peruca, de cima para baixo, que fica escondida dentro do chapéu. */
const DENTRO_DO_CHAPEU = 0.54;

export interface SalaDosFeiticos {
  heroina: Phaser.GameObjects.Image;
  /** A planta espirra e devolve de onde sai a tinta. */
  espirrar: () => Ponto;
  voadores: Voadores;
  papeis: Phaser.GameObjects.Image[];
  chapeus: Phaser.GameObjects.Image[];
  peruca: Phaser.GameObjects.Image;
}

/** A sala ainda pintada, com o professor e as coisas que o vento leva. */
export function montarSalaDosFeiticos(cena: Phaser.Scene, voltam: boolean): SalaDosFeiticos {
  const { objetos, heroina, presente } = montarSala(cena, true);
  presente.setVisible(false);
  const planta = objetos.find(({ imagem }) => imagem.texture.key === 'planta')?.imagem;
  if (!planta) throw new Error('A sala precisa da planta');

  const { x, y, largura, altura } = PROFESSOR;
  cena.add.image(x, y, 'rabugildo-careca').setOrigin(0.5, 0.95).setDisplaySize(largura, altura).setFlipX(true);
  // A peruca e o chapéu ficam por cima do professor careca, para o vento poder levar.
  const peruca = cena.add.image(x, 284, 'peruca').setDisplaySize(88, 95).setFlipX(true);
  const chapeu = cena.add.image(x, 255, 'chapeu-rabugildo').setDisplaySize(102, 82).setFlipX(true);
  esconderNoChapeu(cena, peruca, chapeu);
  const chapeus = [chapeu];
  for (const aluno of dados.alunos) chapeus.push(cena.add.image(aluno.x, 268, 'chapeu-aluno').setDisplaySize(76, 63));

  const papeis = [
    [100, 352, -8],
    [150, 350, 12],
    [478, 350, -5],
    [530, 351, 9],
    [975, 350, 7],
    [1160, 351, -10],
    [1212, 350, 6],
  ].map(([px, py, angulo]) => cena.add.image(px!, py!, 'papel').setDisplaySize(50, 40).setAngle(angulo!));

  const voadores = new Voadores(cena, voltam);
  for (const imagem of papeis) voadores.juntar(imagem, true);
  for (const imagem of [...chapeus, peruca]) voadores.juntar(imagem, voltam);
  const espirrar = () => {
    if (!cena.tweens.isTweening(planta)) {
      cena.time.delayedCall(150, () => tocarSom(cena.game, 'espirro'));
      cena.tweens.add({ targets: planta, scale: '*=1.18', duration: 220, yoyo: true, ease: 'Back.out' });
    }
    return { x: planta.x - 20, y: planta.y - 40 };
  };
  return { heroina, espirrar, voadores, papeis, chapeus, peruca };
}

/** Com os dois na cabeça, só aparece o cabelo abaixo da aba. Quando um deles voa, a peruca fica inteira. */
function esconderNoChapeu(cena: Phaser.Scene, peruca: Phaser.GameObjects.Image, chapeu: Phaser.GameObjects.Image): void {
  const casas = [peruca, chapeu].map((imagem) => ({ imagem, x: imagem.x, y: imagem.y }));
  const { width, height } = peruca.frame;
  const conferir = () => {
    const naCabeca = casas.every(({ imagem, x, y }) => imagem.x === x && imagem.y === y);
    if (naCabeca === peruca.isCropped) return;
    if (naCabeca) peruca.setCrop(0, height * DENTRO_DO_CHAPEU, width, height * (1 - DENTRO_DO_CHAPEU));
    else peruca.setCrop();
  };
  conferir();
  cena.events.on(Phaser.Scenes.Events.POST_UPDATE, conferir);
  cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => cena.events.off(Phaser.Scenes.Events.POST_UPDATE, conferir));
}
