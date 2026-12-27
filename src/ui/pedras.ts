import Phaser from 'phaser';
import type { FasePeixe } from '../systems/nado';

/** Colunas por pedaço: uma imagem só, do mapa inteiro, passaria do limite de alguns celulares. */
const COLUNAS = 10;
const CANTO = 34;

export interface CoresPedra {
  cor: string;
  luz: string;
}
const PEDRA: CoresPedra = { cor: '#8f7bb5', luz: '#a591c9' };
/** O cano por onde o peixinho sobe a torre. */
export const COBRE: CoresPedra = { cor: '#d08a5c', luz: '#e8ae80' };
const CONTORNO = '#4a2f3a';

/** Desenha as pedras do labirinto, com um contorno só em volta das que se encostam. */
export function desenharPedras(
  cena: Phaser.Scene,
  { celula, mapa, altura }: FasePeixe,
  { cor, luz }: CoresPedra = PEDRA,
): Phaser.GameObjects.Image[] {
  const colunas = mapa[0]!.length;
  const pedra = (c: number, l: number) => (mapa[l]?.[c] ?? '#') === '#';
  const imagens: Phaser.GameObjects.Image[] = [];
  for (let inicio = 0; inicio < colunas; inicio += COLUNAS) {
    const largura = Math.min(COLUNAS, colunas - inicio) * celula;
    const chave = `pedras-${inicio}`;
    if (cena.textures.exists(chave)) cena.textures.remove(chave);
    const textura = cena.textures.createCanvas(chave, largura, altura)!;
    const ctx = textura.getContext();
    ctx.translate(-inicio * celula, 0);
    const forma = new Path2D();
    // Uma coluna a mais de cada lado, para os pedaços se emendarem.
    for (let l = 0; l < mapa.length; l++) {
      for (let c = inicio - 1; c <= inicio + COLUNAS; c++) {
        if (!pedra(c, l)) continue;
        // Só arredonda a quina em que os dois vizinhos são água.
        const quina = (dc: number, dl: number) => (pedra(c + dc, l) || pedra(c, l + dl) ? 0 : CANTO);
        forma.roundRect(c * celula, l * celula, celula, celula, [quina(-1, -1), quina(1, -1), quina(1, 1), quina(-1, 1)]);
      }
    }
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = CONTORNO;
    ctx.stroke(forma);
    ctx.fillStyle = cor;
    ctx.fill(forma);
    // O traço de dentro cobre as emendas entre os quadrados.
    ctx.save();
    ctx.clip(forma);
    ctx.fillStyle = luz;
    for (let l = 0; l < mapa.length; l++) {
      for (let c = inicio - 1; c <= inicio + COLUNAS; c++) {
        if (!pedra(c, l)) continue;
        if (!pedra(c, l - 1)) ctx.fillRect(c * celula, l * celula, celula, 16);
        const [x, y] = [(c + 0.2 + ((c * 7 + l * 3) % 5) * 0.12) * celula, (l + 0.35 + ((c * 3 + l * 5) % 4) * 0.12) * celula];
        ctx.beginPath();
        ctx.ellipse(x, y, 15, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    textura.refresh();
    imagens.push(cena.add.image(inicio * celula, 0, chave).setOrigin(0));
    cena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => cena.textures.remove(chave));
  }
  return imagens;
}
