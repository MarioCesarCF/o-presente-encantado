import Phaser from 'phaser';
import './estilo.css';
import visoes from './data/visoes-fantasma.json';
import { Apresentacao } from './scenes/Apresentacao';
import { AulaFeiticos } from './scenes/AulaFeiticos';
import { AulaTransformacao } from './scenes/AulaTransformacao';
import { Biblioteca } from './scenes/Biblioteca';
import { Bolsinha } from './scenes/Bolsinha';
import { Busca } from './scenes/Busca';
import { Caderno } from './scenes/Caderno';
import { CaminhoParede } from './scenes/CaminhoParede';
import { Carregar } from './scenes/Carregar';
import { CENAS } from './scenes/cenas';
import { Capitulos } from './scenes/Capitulos';
import { CompararLetras } from './scenes/CompararLetras';
import { Confissao } from './scenes/Confissao';
import { CorridaCorredor } from './scenes/CorridaCorredor';
import { Creditos } from './scenes/Creditos';
import { Diretoria } from './scenes/Diretoria';
import { Duelo } from './scenes/Duelo';
import { EncontroFantasma } from './scenes/EncontroFantasma';
import { EscolherNome } from './scenes/EscolherNome';
import { FinalFutebol } from './scenes/FinalFutebol';
import { Instalar } from './scenes/Instalar';
import { Pocao } from './scenes/Pocao';
import { QuartoSecreto } from './scenes/QuartoSecreto';
import { Reconciliacao } from './scenes/Reconciliacao';
import { Salao } from './scenes/Salao';
import { Sala } from './scenes/Sala';
import { SalaPintada } from './scenes/SalaPintada';
import { Titulo } from './scenes/Titulo';
import { Torre } from './scenes/Torre';
import { TreinoLivre } from './scenes/TreinoLivre';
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
  input: { activePointers: 3 }, // a gata anda e pula com dois dedos ao mesmo tempo
  scene: [
    Carregar,
    Titulo,
    EscolherNome,
    Apresentacao,
    CorridaCorredor,
    new EncontroFantasma(CENAS.encontro, visoes.heroina),
    UmAnoDepois,
    Sala,
    SalaPintada,
    Diretoria,
    AulaFeiticos,
    AulaTransformacao,
    Salao,
    CaminhoParede,
    Torre,
    QuartoSecreto,
    CompararLetras,
    new EncontroFantasma(CENAS.diario, visoes.violeta),
    Duelo,
    Reconciliacao,
    Busca,
    Biblioteca,
    Confissao,
    Pocao,
    FinalFutebol,
    Creditos,
    Capitulos,
    // Os painéis abrem por cima das outras cenas, por isso vêm por último.
    Bolsinha,
    Caderno,
    TreinoLivre,
    Instalar,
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
