import type Phaser from 'phaser';
import dados from '../data/sala.json';
import { TELA } from '../ui/tema';

/** Todos pisam acima da caixa de fala, para ninguém ficar escondido durante a conversa. */
const CHAO = 458;
const MESA_HEROINA = 500;

/** Onde fica o professor quando entra na sala. */
export const PROFESSOR = { x: 668, y: CHAO + 4, largura: 146, altura: 256 } as const;

export interface ObjetoSala {
  imagem: Phaser.GameObjects.Image;
  fala: string;
  reacao: string;
}

export interface SalaMontada {
  objetos: ObjetoSala[];
  heroina: Phaser.GameObjects.Image;
  presente: Phaser.GameObjects.Image;
}

/** Desenha a sala de aula, limpa ou depois da explosão de tinta. */
export function montarSala(cena: Phaser.Scene, pintada: boolean): SalaMontada {
  const meio = [TELA.largura / 2, TELA.altura / 2] as const;
  cena.add.image(...meio, 'sala');
  const objetos = dados.objetos.map(({ imagem, x, y, largura, altura, fala, reacao }) => ({
    imagem: cena.add
      .image(x, y, pintada && imagem === 'esqueleto' ? 'esqueleto-pintado' : imagem)
      .setDisplaySize(largura, altura),
    fala,
    reacao,
  }));
  if (pintada) cena.add.image(...meio, 'sala-tinta');
  for (const { imagem, x } of dados.alunos) {
    cena.add
      .image(x, CHAO - 30, pintada ? `${imagem}-pintado` : imagem)
      .setOrigin(0.5, 0.95)
      .setDisplaySize(118, 177);
    mesa(cena, x, CHAO);
  }
  const heroina = cena.add.image(350, CHAO + 4, 'heroina-parada').setOrigin(0.5, 0.95).setDisplaySize(147, 220);
  mesa(cena, MESA_HEROINA, CHAO);
  const presente = cena.add
    .image(MESA_HEROINA, CHAO - 90, pintada ? 'presente-aberto' : 'presente')
    .setOrigin(0.5, 0.94)
    .setDisplaySize(104, 104);
  return { objetos, heroina, presente };
}

function mesa(cena: Phaser.Scene, x: number, y: number): void {
  cena.add.image(x, y, 'mesa').setOrigin(0.5, 1).setDisplaySize(160, 104);
}
