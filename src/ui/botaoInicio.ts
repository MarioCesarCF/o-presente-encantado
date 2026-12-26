import type Phaser from 'phaser';
import { CENAS } from '../scenes/cenas';
import { Botao } from './Botao';
import { CORES } from './tema';
import { irPara } from './transicao';

export function criarBotaoInicio(cena: Phaser.Scene): Botao {
  return new Botao(cena, {
    x: 84,
    y: 84,
    icone: 'icone-inicio',
    cor: CORES.lilas,
    aoTocar: () => irPara(cena, CENAS.titulo),
  });
}
