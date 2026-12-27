import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import dadosFalas from '../data/falas-aula-transformacao.json';
import dadosFase from '../data/fase-gata-aula.json';
import textos from '../data/textos.json';
import { juntar } from '../systems/aventura';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { type EventoGata, lerFaseGata } from '../systems/plataforma';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Botao } from '../ui/Botao';
import { Conversa } from '../ui/Conversa';
import { DIREITA, PULAR } from '../ui/controlesGata';
import { criarMao } from '../ui/mao';
import { PercursoGata } from '../ui/percursoGata';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { transformar } from '../ui/transformacao';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const MEIO = TELA.largura / 2;
const falaDe = buscarFalas(dadosFalas);
const fase = lerFaseGata(dadosFase);
const SEGUROS = fase.plataformas.filter((p) => p.seguro).length;
const CHEGADA = fase.plataformas.at(-1)!;
/** Primeira borda com vão: a mãozinha ensina a pular um pouco antes dela. */
const PRIMEIRO_VAO = fase.plataformas[1]!.x + fase.plataformas[1]!.largura;

// O salvamento guarda a parte: 0 é a chegada, de 1 em diante o ponto seguro, e a última é a conversa final.
const PARTE_FINAL = SEGUROS + 1;

/** A heroína vira gata, atravessa a sala pelos móveis e ganha a pista dos fantasmas. */
export class AulaTransformacao extends Phaser.Scene {
  private percurso!: PercursoGata;
  private parede!: Phaser.GameObjects.TileSprite;
  private heroina!: Phaser.GameObjects.Image;
  private miau!: Phaser.GameObjects.Image;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private navegacao!: NavegacaoTeclado;
  private instrucao!: Phaser.GameObjects.Text;
  private mao: Phaser.GameObjects.Container | null = null;
  private ensinando: 'andar' | 'pular' | null = null;

  constructor() {
    super(CENAS.aulaTransformacao);
  }

  create(): void {
    const { cena, fala } = salvamento.lerPartida();
    const parte = cena === CENAS.aulaTransformacao && fala <= PARTE_FINAL ? fala : 0;
    this.mao = null;
    this.ensinando = null;
    this.parede = this.add.tileSprite(0, 0, TELA.largura, TELA.altura, 'sala-transformacao').setOrigin(0);
    this.percurso = new PercursoGata(this, fase, {
      seguro: Math.max(0, Math.min(parte, SEGUROS) - 1),
      aoAcontecer: (evento) => this.reagir(evento),
    });
    this.percurso.controles.ligados = false;
    const { x, y } = CHEGADA;
    const caldeirao = this.add.image(x + 480, y + 4, 'caldeirao').setOrigin(0.5, 1).setDisplaySize(130, 130);
    this.miau = this.add.image(x + 345, y + 4, 'miau').setOrigin(0.5, 0.985).setDisplaySize(168, 280);
    this.heroina = this.add.image(0, 0, 'heroina-parada').setOrigin(0.5, 0.965).setDisplaySize(166, 249).setVisible(false);
    this.percurso.acrescentar(caldeirao, this.miau, this.heroina);
    this.tweens.add({ targets: this.miau, angle: { from: -1.5, to: 1.5 }, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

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
    this.conversa.aoMostrar = ({ expressao }) => this.heroina.setTexture(heroinaDePe(expressao));
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);

    if (parte === 0) {
      this.chegar();
    } else if (parte < PARTE_FINAL) {
      this.atravessar(parte);
    } else {
      // Já perto da professora: pisar na chegada continua a história.
      Object.assign(this.percurso.gata, { x: x + 100, y });
      this.percurso.enquadrar();
    }
    entrar(this);
  }

  override update(_agora: number, ms: number): void {
    this.percurso.atualizar(ms);
    this.parede.tilePositionX = this.percurso.deslocado.x * 0.4;
    this.ensinar();
  }

  private dizer(ids: string[], aoTerminar: () => void): void {
    this.navegacao.usar([]);
    this.conversa.dizer(
      ids.map((id) => falaDe(`gata-${id}`)),
      aoTerminar,
    );
  }

  private gravar(parte: number): void {
    salvamento.gravarProgresso({ cena: CENAS.aulaTransformacao, fala: parte, objetivo: 'atravessar-sala' });
  }

  /** A câmera começa na professora, do outro lado da sala, e passeia até a heroína. */
  private chegar(): void {
    salvamento.gravarProgresso({ cena: CENAS.aulaTransformacao, fala: 0 });
    const { gata, imagem } = this.percurso;
    imagem.setVisible(false);
    this.heroina.setPosition(gata.x, gata.y).setVisible(true);
    const foco = { x: this.miau.x };
    this.percurso.foco = foco;
    this.percurso.enquadrar();
    this.dizer(['chegada-01'], () => {
      this.tweens.add({
        targets: foco,
        x: gata.x,
        duration: ajustes.gata.passeioMs,
        ease: 'Sine.inOut',
        onComplete: () => {
          this.percurso.foco = null;
          this.dizer(['chegada-02', 'chegada-03', 'patinha-01'], () => this.pedirPatinha());
        },
      });
    });
  }

  private pedirPatinha(): void {
    const { imagem } = this.percurso;
    const lugar = { x: MEIO, y: 350 };
    const brilho = this.add.circle(lugar.x, lugar.y, 130, CORES.douradoClaro, 0.55);
    this.tweens.add({ targets: brilho, scale: { from: 0.8, to: 1.25 }, alpha: 0.2, duration: 700, yoyo: true, repeat: -1 });
    this.instrucao.setText(textos.toqueNaPatinha);
    const patinha: Botao = new Botao(this, {
      ...lugar,
      icone: 'patinha',
      lado: 170,
      cor: CORES.creme,
      aoTocar: () => {
        for (const peca of [brilho, patinha, mao]) peca.destroy();
        this.navegacao.usar([]);
        this.instrucao.setText('');
        transformar(this, this.heroina, imagem, () => this.dizer(['virou-01'], () => this.atravessar(1)));
      },
    });
    const mao = criarMao(this, lugar.x + 30, lugar.y + 40);
    this.navegacao.usar([patinha, ...this.barra.botoes]);
  }

  private atravessar(parte: number): void {
    this.gravar(parte);
    this.barra.anunciar('atravessar-sala');
    this.navegacao.usar([]);
    this.percurso.controles.ligados = true;
    if (parte !== 1) return;
    this.ensinando = 'andar';
    this.apontar(textos.segureParaAndar, DIREITA);
  }

  /** Mostra andar e, perto do primeiro vão, pular. */
  private ensinar(): void {
    const { gata } = this.percurso;
    if (this.ensinando === 'andar' && gata.x > PRIMEIRO_VAO - 330) {
      this.ensinando = 'pular';
      this.apontar(textos.toqueParaPular, PULAR);
    }
  }

  private apontar(texto: string, { x, y }: { x: number; y: number }): void {
    this.mao?.destroy();
    this.instrucao.setText(texto);
    // Vem de cima e de lado, porque embaixo do botão não há espaço para a mão.
    this.mao = criarMao(this, x, y).setDepth(16).setAngle(x < MEIO ? -135 : 135);
  }

  private reagir(evento: EventoGata): void {
    if (evento.tipo === 'pulou' && this.ensinando === 'pular') this.pararDeEnsinar();
    if (evento.tipo === 'seguro') this.gravar(evento.indice + 1);
    if (evento.tipo === 'chegou') this.terminar();
  }

  private pararDeEnsinar(): void {
    this.ensinando = null;
    this.mao?.destroy();
    this.mao = null;
    this.instrucao.setText('');
  }

  private terminar(): void {
    this.pararDeEnsinar();
    this.gravar(PARTE_FINAL);
    const { percurso } = this;
    percurso.controles.ligados = false;
    percurso.gata.lado = 1; // olhando para a professora
    percurso.destino = CHEGADA.x + 110;
    this.time.delayedCall(900, () =>
      this.dizer(['chegou-01'], () => {
        this.heroina.setPosition(percurso.gata.x, percurso.gata.y);
        transformar(this, percurso.imagem, this.heroina, () =>
          this.dizer(['volta-01', 'pista-01'], () => this.guardarPista()),
        );
      }),
    );
  }

  private guardarPista(): void {
    salvamento.gravarProgresso({ pistas: juntar(salvamento.lerPartida().pistas, 'fantasmas-antigos') });
    this.barra.anunciar('falar-fantasmas');
    this.dizer(['fim-01'], () => irPara(this, CENAS.fimCapitulo2));
  }
}
