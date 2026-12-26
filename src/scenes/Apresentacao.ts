import Phaser from 'phaser';
import dados from '../data/falas-apresentacao.json';
import { tocarSom } from '../systems/audio';
import { type Fala, lerFalas } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { criarBotaoInicio } from '../ui/botaoInicio';
import { criarBotaoSom } from '../ui/botaoSom';
import { Conversa } from '../ui/Conversa';
import { TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

/** A heroína se apresenta na frente da escola. */
export class Apresentacao extends Phaser.Scene {
  private readonly falas: Fala[] = lerFalas(dados);
  private conversa!: Conversa;
  private desenho!: Phaser.GameObjects.Image;
  private atual = 0;

  constructor() {
    super(CENAS.apresentacao);
  }

  create(): void {
    this.add.image(TELA.largura / 2, TELA.altura / 2, 'fundo-escola');
    const heroina = this.add.image(310, 460, 'heroina-acena').setOrigin(0.5, 0.95).setDisplaySize(240, 360);
    this.tweens.add({ targets: heroina, scaleY: '*=1.02', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.desenho = this.add.image(860, 270, 'sino').setVisible(false);
    this.conversa = new Conversa(this, () => this.avancar());
    criarBotaoInicio(this);
    criarBotaoSom(this);

    const salva = salvamento.lerProgresso()?.fala ?? 0;
    this.mostrar(salva < this.falas.length ? salva : 0);
    entrar(this);
  }

  private avancar(): void {
    if (this.atual + 1 < this.falas.length) this.mostrar(this.atual + 1);
    else irPara(this, CENAS.corrida);
  }

  private mostrar(indice: number): void {
    const fala = this.falas[indice];
    if (!fala) return;
    this.atual = indice;
    salvamento.gravarProgresso({ cena: CENAS.apresentacao, fala: indice });
    this.conversa.mostrar(fala);
    this.mostrarDesenho(fala.desenho);
  }

  private mostrarDesenho(imagem?: string): void {
    this.tweens.killTweensOf(this.desenho);
    this.desenho.setVisible(imagem !== undefined);
    if (!imagem) return;
    this.desenho.setTexture(imagem).setDisplaySize(250, 250).setAngle(0);
    const escala = this.desenho.scale;
    this.desenho.setScale(0);
    this.tweens.add({ targets: this.desenho, scale: escala, duration: 450, ease: 'Back.out' });
    if (imagem === 'sino') {
      tocarSom(this.game, 'sino');
      this.desenho.setAngle(-14);
      this.tweens.add({ targets: this.desenho, angle: 14, duration: 280, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  }
}
