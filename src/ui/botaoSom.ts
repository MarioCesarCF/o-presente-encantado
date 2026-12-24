import type Phaser from 'phaser';
import { alternarSom, somLigado } from '../systems/audio';
import { Botao } from './Botao';
import { CORES, TELA } from './tema';

const icone = () => (somLigado() ? 'icone-som-ligado' : 'icone-som-desligado');

export function criarBotaoSom(cena: Phaser.Scene): Botao {
  const botao: Botao = new Botao(cena, {
    x: TELA.largura - 84,
    y: 84,
    icone: icone(),
    cor: CORES.lilas,
    aoTocar: () => {
      alternarSom(cena.game);
      botao.trocarIcone(icone());
    },
  });
  return botao;
}
