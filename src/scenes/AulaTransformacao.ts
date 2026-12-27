import Phaser from 'phaser';
import dadosFalas from '../data/falas-aula-transformacao.json';
import type { Animal } from '../systems/animais';
import { juntar } from '../systems/aventura';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Conversa } from '../ui/Conversa';
import { DESAFIOS, type Instrucao, type Percurso } from '../ui/desafios';
import { escolherBicho } from '../ui/escolhaBicho';
import { criarMao } from '../ui/mao';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { transformar } from '../ui/transformacao';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const MEIO = TELA.largura / 2;
const falaDe = buscarFalas(dadosFalas);
/** Todos pisam acima da caixa de fala. */
const CHAO = 458;
const LUGAR_HEROINA = 420;
const LUGAR_MIAU = 760;

/** A heroína já transformada, parada na sala. O peixinho fica no ar, dentro de uma bolha de água. */
const BICHOS: Record<Animal, { imagem: string; largura: number; altura: number; base: number; subir: number }> = {
  gata: { imagem: 'gata-parada', largura: 165, altura: 123, base: 0.985, subir: 0 },
  coruja: { imagem: 'coruja-parada', largura: 165, altura: 150, base: 0.93, subir: 0 },
  peixe: { imagem: 'peixe-nada-1', largura: 150, altura: 116, base: 1, subir: 70 },
};
const PROFESSORAS: Record<Animal, string> = { gata: 'miau', coruja: 'miau-coruja', peixe: 'miau-peixe' };

/**
 * A heroína escolhe um bicho, atravessa a sala do jeito dele e ganha a pista dos fantasmas.
 * O salvamento guarda a parte: 0 é a chegada, de 1 em diante o ponto seguro, e a última é a conversa final.
 */
export class AulaTransformacao extends Phaser.Scene {
  private percurso: Percurso | null = null;
  private fundo!: Phaser.GameObjects.TileSprite;
  private paralaxe = 0;
  private palco!: Phaser.GameObjects.Container;
  private heroina!: Phaser.GameObjects.Image;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private navegacao!: NavegacaoTeclado;
  private instrucao!: Phaser.GameObjects.Text;
  private instrucoes: Instrucao[] = [];
  private mao: Phaser.GameObjects.Container | null = null;

  constructor() {
    super(CENAS.aulaTransformacao);
  }

  create(): void {
    const { cena, fala, animal } = salvamento.lerPartida();
    const ultima = animal ? DESAFIOS[animal].pontos + 1 : 0;
    const parte = cena === CENAS.aulaTransformacao && fala <= ultima ? fala : 0;
    this.percurso = null;
    this.mao = null;
    this.instrucoes = [];
    this.fundo = this.add.tileSprite(0, 0, TELA.largura, TELA.altura, 'sala-transformacao').setOrigin(0);
    if (animal && parte > 0 && parte < ultima) this.montarDesafio(animal, parte);
    else this.montarSala();

    this.instrucao = this.add
      .text(MEIO, 190, '', {
        fontFamily: FONTES.forte,
        fontSize: 60,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5)
      .setDepth(8);
    this.conversa = new Conversa(this);
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);

    if (this.percurso) this.barra.anunciar('atravessar-sala');
    else {
      this.conversa.aoMostrar = ({ expressao }) => this.heroina.setTexture(heroinaDePe(expressao));
      if (animal && parte > 0) this.despedir(animal);
      else this.chegar();
    }
    entrar(this);
  }

  override update(_agora: number, ms: number): void {
    if (!this.percurso) return;
    this.percurso.atualizar(ms);
    this.fundo.tilePositionX = this.percurso.deslocado.x * this.paralaxe;
    this.ensinar();
  }

  private dizer(ids: string[], aoTerminar: () => void): void {
    this.navegacao.usar([]);
    this.conversa.dizer(ids.map(falaDe), aoTerminar);
  }

  private gravar(parte: number): void {
    salvamento.gravarProgresso({ cena: CENAS.aulaTransformacao, fala: parte });
  }

  // --- A sala, antes e depois do desafio ---

  private montarSala(): void {
    this.palco = this.add.container();
    const caldeirao = this.add.image(1010, CHAO, 'caldeirao').setOrigin(0.5, 1).setDisplaySize(150, 150);
    this.heroina = this.add.image(LUGAR_HEROINA, CHAO, 'heroina-parada').setOrigin(0.5, 0.965).setDisplaySize(166, 249);
    this.palco.add([caldeirao, this.heroina]);
  }

  private professora(imagem: string): Phaser.GameObjects.Image {
    const miau = this.add.image(LUGAR_MIAU, CHAO, imagem).setOrigin(0.5, 0.985).setDisplaySize(168, 280);
    this.palco.add(miau);
    return miau;
  }

  private bicho(animal: Animal): Phaser.GameObjects.Image {
    const { imagem, largura, altura, base, subir } = BICHOS[animal];
    const bicho = this.add.image(LUGAR_HEROINA, CHAO - subir, imagem).setOrigin(0.5, base).setDisplaySize(largura, altura);
    this.palco.add(bicho);
    return bicho;
  }

  /** Bolha de água em volta do peixinho, que está fora do mar. Os outros bichos não precisam. */
  private bolhaDe(animal: Animal, bicho: Phaser.GameObjects.Image): Phaser.GameObjects.Image | null {
    if (animal !== 'peixe') return null;
    const bolha = this.add.image(bicho.x, bicho.y - bicho.displayHeight / 2, 'bolha').setDisplaySize(210, 210);
    this.palco.add(bolha);
    this.tweens.add({ targets: [bicho, bolha], y: '-=14', duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return bolha;
  }

  private chegar(): void {
    salvamento.gravarProgresso({ cena: CENAS.aulaTransformacao, fala: 0, animal: null });
    const miau = this.professora('miau');
    this.dizer(['bicho-chegada-01', 'bicho-chegada-02', 'bicho-chegada-03'], () =>
      escolherBicho(this, this.navegacao, (animal) => this.virar(animal, miau)),
    );
  }

  /** Primeiro ela, depois a professora, que já é meio gata e acompanha os outros bichos. */
  private virar(animal: Animal, miau: Phaser.GameObjects.Image): void {
    const bicho = this.bicho(animal).setVisible(false);
    const desafio = () =>
      this.dizer([`${animal}-desafio-01`], () => {
        salvamento.gravarProgresso({ animal, fala: 1 });
        irPara(this, CENAS.aulaTransformacao);
      });
    transformar(this, this.heroina, bicho, () => {
      this.bolhaDe(animal, bicho);
      this.dizer([`${animal}-virou-01`], () => {
        if (animal === 'gata') desafio();
        else transformar(this, miau, this.professora(PROFESSORAS[animal]).setVisible(false), desafio);
      });
    });
  }

  private despedir(animal: Animal): void {
    const bicho = this.bicho(animal);
    const bolha = this.bolhaDe(animal, bicho);
    const miau = this.professora(PROFESSORAS[animal]);
    this.heroina.setVisible(false);
    this.dizer([`${animal}-chegou-01`], () => {
      if (bolha) this.tweens.killTweensOf([bicho, bolha]);
      bolha?.destroy();
      if (animal !== 'gata') transformar(this, miau, this.professora('miau').setVisible(false), () => {});
      transformar(this, bicho, this.heroina, () =>
        this.dizer(['bicho-volta-01', 'bicho-pista-01'], () => this.guardarPista()),
      );
    });
  }

  private guardarPista(): void {
    salvamento.gravarProgresso({ pistas: juntar(salvamento.lerPartida().pistas, 'fantasmas-antigos') });
    this.barra.anunciar('falar-fantasmas');
    this.dizer(['bicho-fim-01'], () => irPara(this, CENAS.fimCapitulo2));
  }

  // --- O desafio do bicho escolhido ---

  private montarDesafio(animal: Animal, parte: number): void {
    const { fundo, paralaxe, pontos, montar } = DESAFIOS[animal];
    this.fundo.setTexture(fundo);
    this.paralaxe = paralaxe;
    const { percurso, instrucoes } = montar(this, parte - 1, {
      aoSalvar: (ponto) => this.gravar(ponto + 1),
      aoChegar: () => this.terminar(pontos + 1),
    });
    this.percurso = percurso;
    // Quem volta no meio do caminho já sabe se mover.
    if (parte === 1) this.instrucoes = instrucoes;
  }

  private ensinar(): void {
    const atual = this.instrucoes[0];
    if (!atual) return;
    if (atual.feita()) {
      this.instrucoes.shift();
      this.apagarInstrucao();
      return;
    }
    if (this.mao) return;
    const { x, y } = atual.lugar;
    this.instrucao.setText(atual.texto);
    this.mao = criarMao(this, x, y).setDepth(16);
    // Nos botões de baixo ela vem de cima e de lado, porque embaixo deles não há espaço para a mão.
    if (y > 500) this.mao.setAngle(x < MEIO ? -135 : 135);
  }

  private apagarInstrucao(): void {
    this.mao?.destroy();
    this.mao = null;
    this.instrucao.setText('');
  }

  private terminar(parteFinal: number): void {
    this.instrucoes = [];
    this.apagarInstrucao();
    this.gravar(parteFinal);
    if (this.percurso) this.percurso.controles.ligados = false;
    this.time.delayedCall(1600, () => irPara(this, CENAS.aulaTransformacao));
  }
}
