import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import dadosFalas from '../data/falas-reconciliacao.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Botao } from '../ui/Botao';
import { ControleCaminhada, criarAjudaAndar } from '../ui/controleCaminhada';
import { Conversa } from '../ui/Conversa';
import { Rastro } from '../ui/rastro';
import { NavegacaoTeclado } from '../ui/teclado';
import { TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';
import { CHAO, criarPessoa, mobiliar } from './quartoDaVioleta';

const falaDe = buscarFalas(dadosFalas);
const { velocidade, pixelsPorPasso, olharDistancia } = ajustes.pazes;
/** De onde a heroína sai, como no fim do duelo, e onde ela para. */
const PARTIDA = 330;
const HEROINA = 735;
/** Passos calmos, com o rosto preocupado. */
const PASSOS = ['heroina-anda-1', 'heroina-preocupada', 'heroina-anda-2', 'heroina-preocupada'];
const VIOLETA = 865;

/** A jogadora leva a heroína até a Violeta. As duas pedem desculpas e terminam de mãos dadas. */
export class Reconciliacao extends Phaser.Scene {
  private heroina!: Phaser.GameObjects.Image;
  private violeta!: Phaser.GameObjects.Image;
  private barra!: BarraAventura;
  private conversa!: Conversa;
  private controle!: ControleCaminhada;
  private ajuda: Phaser.GameObjects.Container | null = null;
  private andando = false;

  constructor() {
    super(CENAS.reconciliacao);
  }

  create(): void {
    // A parte 0 é a caminhada; a 1, a conversa.
    const { cena, fala } = salvamento.lerPartida();
    const chegou = cena === CENAS.reconciliacao && fala === 1;
    salvamento.gravarProgresso({ cena: CENAS.reconciliacao, fala: chegou ? 1 : 0, objetivo: 'fazer-pazes' });
    this.add.image(0, 0, 'quarto').setOrigin(0);
    mobiliar(this);
    this.violeta = criarPessoa(this, VIOLETA, chegou ? 'violeta-olha' : 'violeta-sentada').setFlipX(true);
    this.heroina = criarPessoa(this, chegou ? HEROINA : PARTIDA, heroinaDePe('preocupada'));

    this.conversa = new Conversa(this);
    this.conversa.aoMostrar = ({ quem, expressao }) => {
      this.heroina.setTexture(heroinaDePe(expressao));
      if (quem !== 'heroina') this.mudarVioleta(quem);
    };
    this.barra = new BarraAventura(this);
    this.controle = new ControleCaminhada(this);
    this.controle.ligado = !chegou;
    this.andando = !chegou;
    this.ajuda = null;
    if (chegou) this.time.delayedCall(500, () => this.conversar());
    else {
      this.barra.anunciar('fazer-pazes');
      this.ajuda = criarAjudaAndar(this);
    }
    entrar(this);
  }

  /** Ela anda só enquanto a jogadora segura. Não há tempo nem erro. */
  override update(_agora: number, ms: number): void {
    if (!this.andando) return;
    this.controle.atualizar();
    if (!this.controle.segurando) {
      this.heroina.setTexture(heroinaDePe('preocupada'));
      return;
    }
    this.ajuda?.destroy();
    this.ajuda = null;
    const x = Math.min(HEROINA, this.heroina.x + (velocidade * ms) / 1000);
    this.heroina.setX(x).setTexture(PASSOS[Math.floor((x - PARTIDA) / pixelsPorPasso) % PASSOS.length] ?? 'heroina-preocupada');
    // Quando a heroína chega perto, a Violeta levanta os olhos.
    if (HEROINA - x < olharDistancia) this.violeta.setTexture('violeta-olha');
    if (x === HEROINA) this.chegar();
  }

  private chegar(): void {
    this.andando = false;
    this.controle.ligado = false;
    this.heroina.setTexture(heroinaDePe('triste'));
    salvamento.gravarProgresso({ fala: 1 });
    this.time.delayedCall(600, () => this.conversar());
  }

  private conversar(): void {
    this.conversa.dizer(dadosFalas.map(({ id }) => falaDe(id)), () => this.darAsMaos());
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
