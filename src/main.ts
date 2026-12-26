import Phaser from 'phaser';
import './estilo.css';
import visoes from './data/visoes-fantasma.json';
import { Apresentacao } from './scenes/Apresentacao';
import { Carregar } from './scenes/Carregar';
import { CENAS } from './scenes/cenas';
import { CorridaCorredor } from './scenes/CorridaCorredor';
import { EncontroFantasma } from './scenes/EncontroFantasma';
import { EscolherNome } from './scenes/EscolherNome';
import { Titulo } from './scenes/Titulo';
import { UmAnoDepois } from './scenes/UmAnoDepois';
import { TELA } from './ui/tema';

const jogo = new Phaser.Game({
  type: Phaser.AUTO,
  backgroundColor: '#2b1d52',
  banner: false,
  disableContextMenu: true,
  scale: {
    parent: 'jogo',
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: TELA.largura,
    height: TELA.altura,
  },
  dom: { createContainer: true }, // para o campo do nome
  scene: [
    Carregar,
    Titulo,
    EscolherNome,
    Apresentacao,
    CorridaCorredor,
    new EncontroFantasma(CENAS.encontro, visoes.heroina),
    UmAnoDepois,
  ],
});

// Na vertical, o CSS mostra "Vire o aparelho" por cima e o jogo espera.
const vertical = matchMedia('(orientation: portrait)');
const conferirOrientacao = () => {
  if (jogo.input.keyboard) jogo.input.keyboard.enabled = !vertical.matches;
  if (vertical.matches) jogo.pause();
  else jogo.resume();
};
jogo.events.once(Phaser.Core.Events.READY, () => {
  conferirOrientacao();
  vertical.addEventListener('change', conferirOrientacao);
});

// O Safari ignora `user-scalable=no`, então o gesto de zoom é barrado aqui.
document.addEventListener('gesturestart', (evento) => evento.preventDefault());
