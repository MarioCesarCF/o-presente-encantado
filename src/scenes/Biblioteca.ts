import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import dadosFalas from '../data/falas-busca.json';
import textos from '../data/textos.json';
import { tocarNotaDaEscala, tocarSom } from '../systems/audio';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Botao } from '../ui/Botao';
import { Conversa } from '../ui/Conversa';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';
import { CHAO, criarPessoa } from './quartoDaVioleta';

const falaDe = buscarFalas(dadosFalas);
const falas = (...numeros: number[]) => numeros.map((n) => falaDe(`biblioteca-0${n}`));
const X = { heroina: 200, violeta: 330, coragem: 560, perto: 680, fantasma: 850 } as const;
/** O que o fantasma conta, em desenhos. */
const HISTORIAS = ['pista-magia', 'coruja-parada', 'feitico-luz'];

/** Desta vez a heroína espera, e a Violeta conversa com o Seu Bartolomeu. */
export class Biblioteca extends Phaser.Scene {
  private violeta!: Phaser.GameObjects.Image;
  private fantasma!: Phaser.GameObjects.Image;
  private conversa!: Conversa;
  private barra!: BarraAventura;

  constructor() {
    super(CENAS.biblioteca);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: CENAS.biblioteca, fala: 0, objetivo: 'buscar-bartolomeu' });
    this.add.image(0, 0, 'biblioteca').setOrigin(0);
    this.fantasma = this.add.image(X.fantasma, CHAO - 8, 'bartolomeu').setOrigin(0.5, 1).setDisplaySize(204, 255).setAlpha(0.88);
    this.tweens.add({ targets: this.fantasma, y: '-=14', duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const heroina = criarPessoa(this, X.heroina, heroinaDePe());
    this.violeta = criarPessoa(this, X.violeta, 'violeta-susto');

    this.conversa = new Conversa(this);
    this.conversa.aoMostrar = ({ quem, expressao }) => {
      heroina.setTexture(heroinaDePe(expressao));
      // As imagens da Violeta têm o mesmo nome de quem fala.
      if (quem.startsWith('violeta')) this.violeta.setTexture(quem === 'violeta' ? 'violeta-espera' : quem);
    };
    this.barra = new BarraAventura(this);
    this.time.delayedCall(700, () => this.conversar());
    entrar(this);
  }

  private conversar(): void {
    this.conversa.dizer(falas(1, 2), () =>
      this.andar(X.coragem, () =>
        this.conversa.dizer(falas(3, 4), () =>
          this.andar(X.perto, () =>
            this.conversa.dizer(falas(5), () => this.contarHistorias(() => this.conversa.dizer(falas(6, 7, 8), () => this.concluir()))),
          ),
        ),
      ),
    );
  }

  /** A Violeta chega mais perto, devagarinho. */
  private andar(x: number, depois: () => void): void {
    const passos = 3;
    this.tweens.add({ targets: this.violeta, y: CHAO - 9, duration: ajustes.busca.coragemMs / passos / 2, yoyo: true, repeat: passos - 1, ease: 'Quad.out' });
    this.tweens.add({ targets: this.violeta, x, duration: ajustes.busca.coragemMs, ease: 'Sine.inOut', onComplete: depois });
  }

  /** As histórias sobem em bolhas, uma de cada vez. */
  private contarHistorias(depois: () => void): void {
    this.fantasma.setTexture('bartolomeu-ri');
    this.violeta.setTexture('violeta-feliz');
    const { historiaMs } = ajustes.busca;
    HISTORIAS.forEach((desenho, i) => {
      this.time.delayedCall(i * historiaMs, () => {
        tocarNotaDaEscala(this.game, i * 2 + 1);
        const fundo = this.add.circle(0, 0, 66, CORES.creme, 0.95).setStrokeStyle(5, CORES.roxoEscuro);
        const imagem = this.add.image(0, 0, desenho);
        imagem.setScale(92 / Math.max(imagem.width, imagem.height));
        const bolha = this.add.container(X.fantasma, 230, [fundo, imagem]).setScale(0);
        this.tweens.add({ targets: bolha, x: 480 + i * 160, y: 140, scale: 1, duration: 600, ease: 'Back.out' });
        this.tweens.add({ targets: bolha, alpha: 0, delay: (HISTORIAS.length - i) * historiaMs, duration: 500 });
      });
    });
    this.time.delayedCall((HISTORIAS.length + 0.6) * historiaMs, () => {
      this.fantasma.setTexture('bartolomeu');
      depois();
    });
  }

  private concluir(): void {
    tocarSom(this.game, 'guardar');
    this.barra.anunciar('ir-diretor');
    const seguir = new Botao(this, {
      x: TELA.largura / 2,
      y: 600,
      largura: 390,
      icone: 'icone-jogar',
      texto: textos.continuar,
      aoTocar: () => irPara(this, CENAS.continuaEmBreve),
    });
    new NavegacaoTeclado(this).usar([seguir, ...this.barra.botoes]);
  }
}
