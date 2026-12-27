import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import dadosFalas from '../data/falas-busca.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import {
  CHARADAS,
  type Charada,
  EstadoCharada,
  LUGARES,
  type Lugar,
  linhasDaCharada,
  lugarDe,
  lugarDeSaida,
  MEDIDAS_CHARADA,
  momentoDe,
  parteDaVisita,
  parteDoMapa,
  type Visita,
} from '../systems/busca';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Conversa } from '../ui/Conversa';
import { criarMao } from '../ui/mao';
import { Rastro } from '../ui/rastro';
import { type Escolhivel, NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { tornarTocavel } from '../ui/tocavel';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';
import { criarPessoa } from './quartoDaVioleta';

const falaDe = buscarFalas(dadosFalas);
const MEIO = TELA.largura / 2;
const ICONE = { largura: 180, altura: 126 } as const;
const CARTAO = { x: 90, y: 502, largura: 1100, altura: 180 } as const;
/** As duas ficam ao lado do desenho do lugar, sem cobrir o nome dele. */
const LADO_DUPLA = 122;

/**
 * As duas seguem as pistas do caderno da Violeta. No mapa, a jogadora toca no lugar de que a charada fala.
 * No lugar certo, o rastro gelado do fantasma traz a charada seguinte.
 */
export class Busca extends Phaser.Scene {
  private numero = 0;
  private estado!: EstadoCharada;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private navegacao!: NavegacaoTeclado;
  private cartao!: Phaser.GameObjects.Container;
  private dupla!: Phaser.GameObjects.Image;
  private escolhas: Escolhivel[] = [];
  /** Durante a caminhada pelo mapa e as falas, os lugares não respondem. */
  private podeEscolher = false;
  private mao: Phaser.GameObjects.Container | null = null;

  constructor() {
    super(CENAS.busca);
  }

  create(): void {
    const { cena, fala } = salvamento.lerPartida();
    const parte = cena === CENAS.busca ? fala : 0;
    const { numero, visitando } = momentoDe(parte);
    this.numero = numero;
    this.escolhas = [];
    this.podeEscolher = false;
    this.mao = null;
    salvamento.gravarProgresso({
      cena: CENAS.busca,
      fala: visitando ? parteDaVisita(numero) : parteDoMapa(numero),
      objetivo: 'buscar-bartolomeu',
    });
    const charada = CHARADAS[numero]!;
    if (visitando && charada.visita) this.montarVisita(charada, charada.visita);
    else this.montarMapa(charada);
    entrar(this);
  }

  // --- No mapa ---

  private montarMapa(charada: Charada): void {
    this.estado = new EstadoCharada(charada);
    this.add.image(0, 0, 'mapa').setOrigin(0);
    this.escolhas = LUGARES.map((lugar) => this.criarLugar(lugar));
    const saida = lugarDeSaida(this.numero);
    this.dupla = this.add.image(saida.x + LADO_DUPLA, saida.y + 24, 'maos-dadas').setDisplaySize(97, 90);
    this.cartao = this.criarCartao(charada).setVisible(false);
    this.conversa = new Conversa(this);
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);
    if (this.numero > 0) this.liberar();
    else {
      this.time.delayedCall(ajustes.transicaoMs, () =>
        this.dizer(['busca-01', 'busca-02'], () => {
          this.barra.anunciar('buscar-bartolomeu');
          this.liberar();
        }),
      );
    }
  }

  private criarLugar(lugar: Lugar): Escolhivel {
    const imagem = this.add.image(lugar.x, lugar.y, lugar.imagem).setDisplaySize(ICONE.largura, ICONE.altura);
    this.add
      .text(lugar.x, lugar.y + 82, lugar.nome, {
        fontFamily: FONTES.forte,
        fontSize: 30,
        color: CORES.textoEscuro,
        stroke: CORES.textoClaro,
        strokeThickness: 8,
      })
      .setOrigin(0.5);
    return tornarTocavel(this, imagem, () => this.irAte(lugar));
  }

  /** A charada fica à vista, com o desenho e o número dela, e só sai para dar lugar à caixa de fala. */
  private criarCartao(charada: Charada): Phaser.GameObjects.Container {
    const { x, y, largura, altura } = CARTAO;
    const papel = this.add.graphics();
    papel.fillStyle(CORES.roxoEscuro, 0.3).fillRoundedRect(x + 6, y + 8, largura, altura, 30);
    papel.fillStyle(CORES.creme).fillRoundedRect(x, y, largura, altura, 30);
    papel.lineStyle(6, CORES.roxoEscuro).strokeRoundedRect(x, y, largura, altura, 30);
    const desenho = this.add.image(x + 140, y + altura / 2, charada.desenho).setDisplaySize(214, 150);
    this.tweens.add({ targets: desenho, angle: { from: -3, to: 3 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const numero = textos.pistaNumero
      .replace('{numero}', String(this.numero + 1))
      .replace('{total}', String(CHARADAS.length));
    const titulo = this.add.text(x + 280, y + 14, numero, { fontFamily: FONTES.forte, fontSize: 30, color: CORES.textoEscuro });
    const texto = this.add
      .text(x + 280, y + 112, linhasDaCharada(charada), {
        fontFamily: FONTES.normal,
        fontSize: MEDIDAS_CHARADA.tamanho,
        color: CORES.tintaRoxa,
        lineSpacing: 4,
      })
      .setOrigin(0, 0.5);
    return this.add.container(0, 0, [papel, desenho, titulo, texto]);
  }

  private dizer(ids: string[], aoTerminar: () => void): void {
    this.navegacao.usar([]);
    this.conversa.dizer(ids.map(falaDe), aoTerminar);
  }

  private liberar(): void {
    this.podeEscolher = true;
    this.cartao.setVisible(true);
    this.navegacao.usar([...this.escolhas, ...this.barra.botoes]);
  }

  private irAte(lugar: Lugar): void {
    if (!this.podeEscolher) return;
    this.podeEscolher = false;
    this.navegacao.usar([]);
    this.mao?.destroy();
    this.mao = null;
    tocarSom(this.game, 'pulo');
    const x = lugar.x + LADO_DUPLA;
    const y = lugar.y + 24;
    const distancia = Math.hypot(x - this.dupla.x, y - this.dupla.y);
    this.tweens.add({ targets: this.dupla, angle: { from: -6, to: 6 }, duration: 110, yoyo: true, repeat: -1 });
    this.tweens.add({
      targets: this.dupla,
      x,
      y,
      duration: Math.max(300, (distancia / ajustes.busca.velocidadeMapa) * 1000),
      ease: 'Sine.inOut',
      onComplete: () => {
        this.tweens.killTweensOf(this.dupla);
        this.dupla.setAngle(0);
        this.chegar(lugar);
      },
    });
  }

  private chegar(lugar: Lugar): void {
    if (this.estado.tentar(lugar.id)) {
      tocarSom(this.game, 'plim');
      const { visita } = this.estado.charada;
      if (visita) this.irParaParte(parteDaVisita(this.numero));
      else irPara(this, CENAS.biblioteca);
      return;
    }
    const { comAjuda } = this.estado;
    this.cartao.setVisible(false);
    this.dizer([`busca-errou-${lugar.id}`, comAjuda ? 'busca-ajuda' : 'busca-de-novo'], () => {
      if (comAjuda) this.apontar(lugarDe(this.estado.charada.lugar));
      this.liberar();
    });
  }

  private apontar({ x, y }: Lugar): void {
    this.mao = criarMao(this, x, y + 10).setDepth(5);
  }

  /** O mapa e as visitas são a mesma cena: ela recomeça na parte guardada. */
  private irParaParte(parte: number): void {
    salvamento.gravarProgresso({ fala: parte });
    irPara(this, CENAS.busca);
  }

  // --- No lugar certo ---

  private montarVisita({ lugar }: Charada, visita: Visita): void {
    for (const fundo of visita.fundo) this.add.image(0, 0, fundo).setOrigin(0).setDisplaySize(TELA.largura, TELA.altura);
    for (const { imagem, x, y, largura, altura } of visita.enfeites) {
      const enfeite = this.add.image(x, y, imagem).setDisplaySize(largura, altura);
      this.tweens.add({ targets: enfeite, angle: { from: -2, to: 2 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    const heroina = criarPessoa(this, 340, heroinaDePe('surpresa'));
    const violeta = criarPessoa(this, 480, 'violeta-feliz');

    const { x, y } = visita.rastro;
    const rastro = this.add.image(x, y, 'rastro-gelado').setDisplaySize(190, 190);
    const escolha = tornarTocavel(this, rastro, () => seguir());
    this.tweens.add({ targets: rastro, alpha: { from: 1, to: 0.6 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const mao = this.numero === 0 ? criarMao(this, x + 20, y + 20) : null;
    const dica = this.add
      .text(MEIO, 600, textos.toqueNoRastro, {
        fontFamily: FONTES.forte,
        fontSize: 56,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5);
    const brilhos = new Rastro(this, 5);
    this.conversa = new Conversa(this);
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);
    this.navegacao.usar([escolha, ...this.barra.botoes]);

    const seguir = () => {
      rastro.disableInteractive();
      this.navegacao.usar([]);
      mao?.destroy();
      dica.destroy();
      tocarSom(this.game, 'risada');
      brilhos.brilhar({ x, y }, 24);
      for (const pessoa of [heroina, violeta]) {
        this.tweens.add({ targets: pessoa, y: '-=16', duration: 150, yoyo: true, repeat: 1, ease: 'Quad.out' });
      }
      this.dizer([`rastro-${lugar}`], () => {
        // O rastro voa para a frente, a caminho da próxima pista.
        this.tweens.killTweensOf(rastro);
        this.tweens.add({ targets: rastro, x: TELA.largura + 200, y: 120, duration: 900, ease: 'Quad.in' });
        this.time.delayedCall(700, () => this.irParaParte(parteDoMapa(this.numero + 1)));
      });
    };
  }
}
