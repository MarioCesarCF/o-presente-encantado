import type Phaser from 'phaser';
import { itemDe, type ItemId, linhasDoItem, MEDIDAS_AVENTURA } from '../systems/aventura';
import { salvamento } from '../systems/salvamento';
import { CORES, FONTES } from './tema';

/** Desenhinhos que a Violeta faz em volta do que escreve. No bilhete e no diário, são os mesmos. */
export const MARCAS = ['coracao', 'caracol', 'estrela'] as const;
export type LugarDasMarcas = Record<(typeof MARCAS)[number], { x: number; y: number }>;
const LADO_MARCA = 52;
/** Nos cantos do papel, fora da área do texto. */
const MARCAS_BILHETE: LugarDasMarcas = {
  coracao: { x: -347, y: -124 },
  caracol: { x: 347, y: -124 },
  estrela: { x: 347, y: 124 },
};

/** As três marcas, na ordem de `MARCAS`. Cada uma leva o nome dela, para a cena achar o par. */
export function criarMarcas(cena: Phaser.Scene, lugares: LugarDasMarcas): Phaser.GameObjects.Image[] {
  return MARCAS.map((nome) => {
    const { x, y } = lugares[nome];
    return cena.add.image(x, y, `marca-${nome}`).setDisplaySize(LADO_MARCA, LADO_MARCA).setName(nome);
  });
}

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
  if (item === 'bilhete') cartao.add(criarMarcas(cena, MARCAS_BILHETE));
  if (comDesenho) cartao.add(cena.add.image(0, -40, itemDe(item).imagem).setDisplaySize(290, 200));
  return cartao;
}
