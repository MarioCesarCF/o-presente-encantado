import Phaser from 'phaser';
import dadosFalas from '../data/falas-capitulo1.json';
import { tocarSom } from '../systems/audio';
import { juntar } from '../systems/aventura';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Conversa } from '../ui/Conversa';
import { dissiparFumaca } from '../ui/fumaca';
import { criarMao } from '../ui/mao';
import { NavegacaoTeclado } from '../ui/teclado';
import { entrar, irPara, ligarControles } from '../ui/transicao';
import { CENAS } from './cenas';
import { montarSala, PROFESSOR } from './salaDeAula';

const falaDe = buscarFalas(dadosFalas);

/** Todo mundo pintado, menos a heroína. Antes de sair, ela pega o bilhete. */
export class SalaPintada extends Phaser.Scene {
  constructor() {
    super(CENAS.salaPintada);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: CENAS.salaPintada, fala: 0, objetivo: 'pegar-bilhete' });
    const { heroina } = montarSala(this, true);
    heroina.setTexture(heroinaDePe('surpresa')); // antes da primeira fala, enquanto a fumaça some
    const professor = this.add
      .image(PROFESSOR.x, PROFESSOR.y, 'rabugildo-pintado')
      .setOrigin(0.5, 0.95)
      .setDisplaySize(PROFESSOR.largura, PROFESSOR.altura)
      .setFlipX(true);
    this.tweens.add({ targets: professor, angle: { from: -2, to: 2 }, duration: 180, yoyo: true, repeat: -1 });
    const bilhete = this.add.image(556, 356, 'bilhete').setDisplaySize(88, 60);

    const conversa = new Conversa(this);
    conversa.aoMostrar = ({ expressao }) => heroina.setTexture(heroinaDePe(expressao));
    const barra = new BarraAventura(this);
    const navegacao = new NavegacaoTeclado(this);
    const falas = ['pintada-01', 'pintada-02', 'pintada-03', 'pintada-04'].map(falaDe);
    dissiparFumaca(this, () =>
      conversa.dizer(falas, () => {
        barra.anunciar('pegar-bilhete');
        this.oferecer(bilhete, barra, navegacao);
      }),
    );
    entrar(this, false);
  }

  private oferecer(bilhete: Phaser.GameObjects.Image, barra: BarraAventura, navegacao: NavegacaoTeclado): void {
    const mao = criarMao(this, bilhete.x + 20, bilhete.y + 20);
    this.tweens.add({ targets: bilhete, scale: '*=1.12', duration: 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const pegar = () => {
      ligarControles(this, false);
      mao.destroy();
      this.tweens.killTweensOf(bilhete);
      tocarSom(this.game, 'guardar');
      const { itens, pistas } = salvamento.lerPartida();
      salvamento.gravarProgresso({
        cena: CENAS.diretoria,
        itens: juntar(itens, 'bilhete'),
        pistas: juntar(pistas, 'tinta-roxa'),
        objetivo: 'mostrar-bilhete',
      });
      bilhete.setDepth(30);
      this.tweens.add({
        targets: bilhete,
        ...barra.posicaoBolsinha,
        scale: 0.1,
        angle: 360,
        duration: 750,
        ease: 'Quad.in',
        onComplete: () => {
          bilhete.setVisible(false);
          this.time.delayedCall(350, () => irPara(this, CENAS.diretoria));
        },
      });
    };
    // Área maior que o papel, para o dedo acertar fácil.
    this.add
      .zone(bilhete.x, bilhete.y, 180, 150)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.POINTER_DOWN, pegar);
    navegacao.usar([{ acionar: pegar, destacar: () => {} }, ...barra.botoes]);
  }
}
