import Phaser from 'phaser';
import dadosFalas from '../data/falas-quarto.json';
import dados from '../data/quarto.json';
import type { Animal } from '../systems/animais';
import { tocarSom } from '../systems/audio';
import { juntar } from '../systems/aventura';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { criarBicho, criarBolha } from '../ui/bichoParado';
import { Conversa } from '../ui/Conversa';
import { criarMao } from '../ui/mao';
import { type Escolhivel, NavegacaoTeclado } from '../ui/teclado';
import { mexer, tornarTocavel } from '../ui/tocavel';
import { transformar } from '../ui/transformacao';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const falaDe = buscarFalas(dadosFalas);
/** Ela pisa acima da caixa de fala. */
const CHAO = 462;
const LUGAR_HEROINA = 390;
/** Por onde cada bicho entra no quarto: o buraquinho, a janela e o aquário. */
const ENTRADAS: Record<Animal, { x: number; y: number }> = {
  gata: { x: 66, y: 404 },
  coruja: { x: 200, y: 330 },
  peixe: { x: 1195, y: 330 },
};
const PARTE = { chegada: 0, explorar: 1, diario: 2, depois: 3 } as const;

type Objeto = (typeof dados.objetos)[number];

/** O quarto da Violeta. O diário só abre depois que ela vê a tinta e as xícaras. */
export class QuartoSecreto extends Phaser.Scene {
  private heroina!: Phaser.GameObjects.Image;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private navegacao!: NavegacaoTeclado;
  private escolhas: Escolhivel[] = [];
  private readonly faltam = new Set<string>();
  private liberado = false;

  constructor() {
    super(CENAS.quartoSecreto);
  }

  create(): void {
    const { cena, fala, itens, animal } = salvamento.lerPartida();
    const parte = cena === CENAS.quartoSecreto && fala <= PARTE.depois ? fala : PARTE.chegada;
    this.liberado = false;
    this.faltam.clear();
    for (const { imagem, necessario } of dados.objetos) if (necessario) this.faltam.add(imagem);
    // O bilhete é preciso para comparar a letra.
    salvamento.gravarProgresso({ cena: CENAS.quartoSecreto, fala: parte, itens: juntar(itens, 'bilhete') });

    this.add.image(0, 0, 'quarto').setOrigin(0);
    const imagens = dados.objetos.map((objeto) => ({ objeto, imagem: this.desenhar(objeto) }));
    const diario = this.desenhar(dados.diario);
    this.heroina = this.add
      .image(LUGAR_HEROINA, CHAO, 'heroina-parada')
      .setOrigin(0.5, 0.95)
      .setDisplaySize(147, 220);
    const palco = this.add.container(0, 0, [this.heroina]);

    this.conversa = new Conversa(this);
    this.conversa.aoMostrar = ({ expressao }) => this.heroina.setTexture(heroinaDePe(expressao));
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);
    this.escolhas = [
      ...this.barra.botoes,
      ...imagens.map(({ objeto, imagem }) => tornarTocavel(this, imagem, () => this.olhar(objeto, imagem))),
      tornarTocavel(this, diario, () => this.tocarNoDiario(diario)),
    ];

    if (parte === PARTE.chegada) this.chegar(palco, animal ?? 'gata');
    else if (parte === PARTE.explorar) this.explorar();
    else if (parte === PARTE.diario) this.liberarDiario();
    else {
      const estante = imagens.find(({ objeto }) => objeto.imagem === 'estante-quarto')!.imagem;
      this.depoisDoDiario(diario, estante);
    }
    entrar(this);
  }

  private desenhar({ imagem, x, y, largura, altura }: typeof dados.diario): Phaser.GameObjects.Image {
    return this.add.image(x, y, imagem).setDisplaySize(largura, altura);
  }

  private dizer(ids: string[], aoTerminar: () => void): void {
    this.navegacao.usar([]);
    this.conversa.dizer(ids.map(falaDe), aoTerminar);
  }

  /** O bicho sai da passagem dele, cresce e volta a ser menina. */
  private chegar(palco: Phaser.GameObjects.Container, animal: Animal): void {
    this.input.enabled = false;
    this.heroina.setVisible(false);
    const bicho = criarBicho(palco, animal, LUGAR_HEROINA, CHAO);
    const { x, y, scaleX, scaleY } = bicho;
    bicho.setPosition(ENTRADAS[animal].x, ENTRADAS[animal].y).setScale(scaleX * 0.3, scaleY * 0.3);
    tocarSom(this.game, 'pulo');
    this.tweens.add({
      targets: bicho,
      x: { value: x, ease: 'Sine.inOut' },
      y: { value: y, ease: 'Back.in' },
      scaleX,
      scaleY,
      delay: 400,
      duration: 1000,
      onComplete: () => {
        const bolha = criarBolha(animal, bicho);
        this.time.delayedCall(500, () => {
          if (bolha) this.tweens.killTweensOf([bicho, bolha]);
          bolha?.destroy();
          transformar(this, bicho, this.heroina, () => {
            this.input.enabled = true;
            this.dizer(['quarto-chegada-01', 'quarto-chegada-02'], () => {
              salvamento.gravarProgresso({ fala: PARTE.explorar });
              this.explorar();
            });
          });
        });
      },
    });
  }

  private explorar(): void {
    this.barra.anunciar('explorar-quarto');
    this.navegacao.usar(this.escolhas);
  }

  private olhar({ imagem: nome, fala, reacao }: Objeto, imagem: Phaser.GameObjects.Image): void {
    tocarSom(this.game, 'pulo');
    mexer(imagem, reacao);
    this.faltam.delete(nome);
    this.dizer([fala], () => {
      if (this.liberado || this.faltam.size > 0) this.navegacao.usar(this.escolhas);
      else this.dizer(['quarto-pronto'], () => this.liberarDiario());
    });
  }

  private liberarDiario(): void {
    this.liberado = true;
    salvamento.gravarProgresso({ fala: PARTE.diario });
    this.barra.anunciar('comparar-letra');
    const { x, y } = dados.diario;
    criarMao(this, x + 6, y + 10);
    this.navegacao.usar(this.escolhas);
  }

  private tocarNoDiario(diario: Phaser.GameObjects.Image): void {
    tocarSom(this.game, 'pulo');
    mexer(diario, 'balanca');
    if (this.liberado) this.dizer(['quarto-diario'], () => irPara(this, CENAS.compararLetras));
    else this.dizer(['quarto-diario-cedo'], () => this.navegacao.usar(this.escolhas));
  }

  /** Ela entende o que fez. O barulho atrás da estante é a Violeta chegando, na próxima fase. */
  private depoisDoDiario(diario: Phaser.GameObjects.Image, estante: Phaser.GameObjects.Image): void {
    diario.setPosition(LUGAR_HEROINA + 62, CHAO - 72).setDisplaySize(48, 59).setAngle(8);
    this.children.bringToTop(diario);
    this.dizer(['quarto-depois-01', 'quarto-depois-02', 'quarto-depois-03'], () => {
      this.barra.anunciar('pedir-desculpas');
      this.time.delayedCall(1400, () => {
        tocarSom(this.game, 'toc');
        this.tweens.add({ targets: estante, x: '+=5', duration: 70, yoyo: true, repeat: 5 });
        this.heroina.setTexture(heroinaDePe('surpresa'));
        this.time.delayedCall(1000, () => this.dizer(['quarto-barulho'], () => irPara(this, CENAS.fimCapitulo4)));
      });
    });
  }
}
