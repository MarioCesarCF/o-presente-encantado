import type Phaser from 'phaser';
import { itemDe, type ItemId, linhasDoItem, MEDIDAS_AVENTURA } from '../systems/aventura';
import { salvamento } from '../systems/salvamento';
import { CORES, FONTES } from './tema';

/** Item ampliado, com o texto que está escrito nele. */
export function criarCartaoItem(cena: Phaser.Scene, x: number, y: number, item: ItemId): Phaser.GameObjects.Container {
  const papel = cena.add.graphics();
  papel.fillStyle(CORES.roxoEscuro, 0.3).fillRoundedRect(-372, -152, 760, 320, 14);
  papel.fillStyle(CORES.creme).fillRoundedRect(-380, -160, 760, 320, 14);
  papel.lineStyle(6, CORES.roxoEscuro).strokeRoundedRect(-380, -160, 760, 320, 14);
  const comDesenho = item === 'leque'; // o bilhete é só o papel escrito
  const texto = cena.add
    .text(0, comDesenho ? 104 : 0, linhasDoItem(item, salvamento.lerPartida().nome), {
      fontFamily: FONTES.normal,
      fontSize: MEDIDAS_AVENTURA.item.tamanho,
      color: CORES.tintaRoxa,
      align: 'center',
    })
    .setOrigin(0.5);
  const cartao = cena.add.container(x, y, [papel, texto]).setAngle(-2);
  if (comDesenho) cartao.add(cena.add.image(0, -40, itemDe(item).imagem).setDisplaySize(290, 200));
  return cartao;
}
