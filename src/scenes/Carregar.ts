import Phaser from 'phaser';
import { aplicarSomSalvo } from '../systems/audio';
import { FONTES, TELA } from '../ui/tema';
import { CENAS } from './cenas';
import { CORREDOR } from './corredor';

const ICONES = ['jogar', 'continuar', 'voltar', 'inicio', 'som-ligado', 'som-desligado'];
const PESSOAS = [
  'heroina-acena',
  'heroina-parada',
  'heroina-corre-1',
  'heroina-corre-2',
  'heroina-corre-3',
  'heroina-pula',
  'heroina-ri',
  'violeta-espera',
  'violeta-susto',
  'aluno-1',
  'aluno-2',
  'aluno-3',
];

export class Carregar extends Phaser.Scene {
  constructor() {
    super(CENAS.carregar);
  }

  preload(): void {
    this.load.setBaseURL(`${import.meta.env.BASE_URL}assets/`);
    this.load.font(FONTES.normal, 'fontes/baloo2-500.woff2', 'woff2');
    this.load.font(FONTES.forte, 'fontes/baloo2-700.woff2', 'woff2');
    this.load.svg('fundo-escola', 'imagens/fundo-escola.svg', { width: TELA.largura, height: TELA.altura });
    this.load.svg('corredor', 'imagens/corredor.svg', { width: CORREDOR.largura, height: CORREDOR.altura });
    for (const pessoa of PESSOAS) this.load.svg(pessoa, `imagens/${pessoa}.svg`, { width: 260, height: 390 });
    for (const fantasma of ['bartolomeu', 'bartolomeu-ri']) {
      this.load.svg(fantasma, `imagens/${fantasma}.svg`, { width: 320, height: 400 });
    }
    for (const objeto of ['balde', 'livros', 'sino', 'bolsinha']) {
      this.load.svg(objeto, `imagens/${objeto}.svg`, { width: 250, height: 250 });
    }
    this.load.svg('caderno-roxo', 'imagens/caderno-roxo.svg', { width: 104, height: 128 });
    this.load.svg('mao', 'imagens/mao.svg', { width: 200, height: 240 });
    for (const quem of ['heroina', 'bartolomeu', 'diretor']) {
      this.load.svg(`retrato-${quem}`, `imagens/retrato-${quem}.svg`, { width: 340, height: 340 });
    }
    for (const icone of ICONES) {
      this.load.svg(`icone-${icone}`, `imagens/icone-${icone}.svg`, { width: 104, height: 104 });
    }
  }

  create(): void {
    aplicarSomSalvo(this.game);
    this.scene.start(CENAS.titulo);
  }
}
