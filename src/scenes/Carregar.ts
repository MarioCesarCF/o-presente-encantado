import Phaser from 'phaser';
import { aplicarSomSalvo } from '../systems/audio';
import { FONTES, TELA } from '../ui/tema';
import { CENAS } from './cenas';

const ICONES = ['jogar', 'continuar', 'voltar', 'inicio', 'som-ligado', 'som-desligado'];

export class Carregar extends Phaser.Scene {
  constructor() {
    super(CENAS.carregar);
  }

  preload(): void {
    this.load.setBaseURL(`${import.meta.env.BASE_URL}assets/`);
    this.load.font(FONTES.normal, 'fontes/baloo2-500.woff2', 'woff2');
    this.load.font(FONTES.forte, 'fontes/baloo2-700.woff2', 'woff2');
    this.load.svg('fundo-escola', 'imagens/fundo-escola.svg', { width: TELA.largura, height: TELA.altura });
    for (const quem of ['heroina', 'diretor']) {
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
