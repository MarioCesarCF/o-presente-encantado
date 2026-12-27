import type Phaser from 'phaser';
import textos from '../data/textos.json';
import { ANIMAIS, type Animal } from '../systems/animais';
import { Botao } from './Botao';
import type { NavegacaoTeclado } from './teclado';
import { CORES, FONTES, TELA } from './tema';

const MEIO = TELA.largura / 2;
const RETRATOS: Record<Animal, string> = { gata: 'gata-parada', coruja: 'coruja-parada', peixe: 'peixe-nada-1' };
const SIMBOLOS: Record<Animal, string> = { gata: 'patinha', coruja: 'pena', peixe: 'bolha' };
const LADO = 236;
const DISTANCIA = 300;
const ALTURA = 300;

/**
 * Três cartões com os bichos. O primeiro toque só escolhe, e um botão confirma: a escolha vale até o fim
 * do jogo, então um toque sem querer não pode decidir.
 */
export function escolherBicho(cena: Phaser.Scene, navegacao: NavegacaoTeclado, aoEscolher: (animal: Animal) => void): void {
  const tudo = cena.add.container().setDepth(9);
  const sombra = cena.add.rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.55);
  const titulo = cena.add
    .text(MEIO, 84, textos.escolhaBicho, {
      fontFamily: FONTES.forte,
      fontSize: 56,
      color: '#ffc93c',
      stroke: CORES.textoEscuro,
      strokeThickness: 14,
    })
    .setOrigin(0.5);
  const marca = cena.add.graphics().setVisible(false);
  marca.lineStyle(12, CORES.dourado).strokeRoundedRect(-LADO / 2 - 10, -LADO / 2 - 10, LADO + 20, LADO + 20, 38);
  tudo.add([sombra.setInteractive(), titulo, marca]);

  let confirmar: Botao | null = null;
  const cartoes = ANIMAIS.map((animal, i) => {
    const x = MEIO + (i - 1) * DISTANCIA;
    const cartao = new Botao(cena, {
      x,
      y: ALTURA,
      icone: RETRATOS[animal],
      lado: LADO,
      tamanhoIcone: LADO * 0.95,
      cor: CORES.creme,
      aoTocar: () => {
        marca.setPosition(x, ALTURA).setVisible(true);
        confirmar?.destroy();
        confirmar = new Botao(cena, {
          x: MEIO,
          y: 590,
          largura: 470,
          icone: SIMBOLOS[animal],
          texto: textos.bichos[animal].virar,
          aoTocar: () => {
            navegacao.usar([]);
            tudo.destroy();
            aoEscolher(animal);
          },
        });
        tudo.add(confirmar);
        navegacao.usar([confirmar, ...cartoes]);
      },
    });
    const nome = cena.add
      .text(x, ALTURA + LADO / 2 + 46, textos.bichos[animal].nome, {
        fontFamily: FONTES.forte,
        fontSize: 44,
        color: CORES.textoClaro,
        stroke: CORES.textoEscuro,
        strokeThickness: 10,
      })
      .setOrigin(0.5);
    tudo.add([cartao, nome]);
    return cartao;
  });
  navegacao.usar(cartoes);
}
