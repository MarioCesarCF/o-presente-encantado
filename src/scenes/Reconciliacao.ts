import Phaser from 'phaser';
import dadosFalas from '../data/falas-reconciliacao.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Botao } from '../ui/Botao';
import { Conversa } from '../ui/Conversa';
import { Rastro } from '../ui/rastro';
import { NavegacaoTeclado } from '../ui/teclado';
import { TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';
import { CHAO, criarPessoa, mobiliar } from './quartoDaVioleta';

const falaDe = buscarFalas(dadosFalas);
const HEROINA = 735;
const VIOLETA = 865;

/** As duas pedem desculpas e terminam de mãos dadas. */
export class Reconciliacao extends Phaser.Scene {
  private heroina!: Phaser.GameObjects.Image;
  private violeta!: Phaser.GameObjects.Image;
  private barra!: BarraAventura;

  constructor() {
    super(CENAS.reconciliacao);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: CENAS.reconciliacao, fala: 0 });
    this.add.image(0, 0, 'quarto').setOrigin(0);
    mobiliar(this);
    this.violeta = criarPessoa(this, VIOLETA, 'violeta-olha').setFlipX(true);
    this.heroina = criarPessoa(this, HEROINA, heroinaDePe('triste'));

    const conversa = new Conversa(this);
    conversa.aoMostrar = ({ quem, expressao }) => {
      this.heroina.setTexture(heroinaDePe(expressao));
      if (quem !== 'heroina') this.mudarVioleta(quem);
    };
    this.barra = new BarraAventura(this);
    this.time.delayedCall(500, () => conversa.dizer(dadosFalas.map(({ id }) => falaDe(id)), () => this.darAsMaos()));
    entrar(this);
  }

  /** Na primeira fala dela, ela se levanta. As imagens têm o mesmo nome de quem fala. */
  private mudarVioleta(imagem: string): void {
    if (this.violeta.texture.key === 'violeta-olha') {
      tocarSom(this.game, 'pulo');
      this.tweens.add({ targets: this.violeta, y: CHAO - 14, duration: 160, yoyo: true, ease: 'Quad.out' });
    }
    this.violeta.setTexture(imagem);
  }

  private darAsMaos(): void {
    this.heroina.destroy();
    this.violeta.destroy();
    const meio = (HEROINA + VIOLETA) / 2;
    const dupla = this.add.image(meio, CHAO, 'maos-dadas').setOrigin(0.5, 0.95).setDisplaySize(238, 220);
    tocarSom(this.game, 'puf');
    this.tweens.add({ targets: dupla, y: CHAO - 26, duration: 230, yoyo: true, repeat: 2, ease: 'Quad.out' });
    const rastro = new Rastro(this, 5);
    for (let i = 0; i < 3; i++) this.time.delayedCall(i * 300, () => rastro.brilhar({ x: meio, y: CHAO - 85 }, 12));
    this.barra.anunciar('buscar-bartolomeu');
    this.time.delayedCall(1500, () => {
      const seguir = new Botao(this, {
        x: TELA.largura / 2,
        y: 600,
        largura: 390,
        icone: 'icone-jogar',
        texto: textos.continuar,
        aoTocar: () => irPara(this, CENAS.fimCapitulo5),
      });
      new NavegacaoTeclado(this).usar([seguir, ...this.barra.botoes]);
    });
  }
}
