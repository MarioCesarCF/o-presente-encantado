import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import dadosFalas from '../data/falas-parede.json';
import textos from '../data/textos.json';
import type { Animal } from '../systems/animais';
import { tocarSom } from '../systems/audio';
import { juntar } from '../systems/aventura';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { ANDAR, ControleCaminhada } from '../ui/controleCaminhada';
import { Conversa } from '../ui/Conversa';
import { criarMao } from '../ui/mao';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';
import { CORREDOR } from './corredor';

const falaDe = buscarFalas(dadosFalas);
const { velocidade, pixelsPorPasso } = ajustes.caminhada;
const PASSOS = ['heroina-corre-1', 'heroina-corre-2', 'heroina-corre-3', 'heroina-corre-2'];
const X_HEROINA = 330;
/** Dona Filó vai sempre um pouco na frente. */
const DISTANCIA_FILO = 230;
/** O cenário sobe para os pés ficarem acima da caixa de fala. */
export const SUBIR = 150;
/** Onde a caminhada para. Na primeira parada, a Dona Filó está bem na frente de uma porta do corredor. */
const PORTA_ERRADA = 1555;
const PAREDE = 2950;
/** Onde a caminhada recomeça em cada parte guardada: o começo, depois da porta errada e a parede. */
const INICIOS = [X_HEROINA, PORTA_ERRADA, PAREDE] as const;
/** Lugar de cada passagem no desenho da parede. */
export const PASSAGENS: Record<Animal, { x: number; y: number; raio: number }> = {
  gata: { x: 930, y: 494, raio: 62 },
  coruja: { x: 790, y: 262, raio: 92 },
  peixe: { x: 1130, y: 400, raio: 100 },
};

/** A heroína segue a Dona Filó até a parede sem porta e descobre por onde o bicho dela passa. */
export class CaminhoParede extends Phaser.Scene {
  private parte = 0;
  private x: number = X_HEROINA;
  private fundo!: Phaser.GameObjects.TileSprite;
  private andando!: Phaser.GameObjects.Container;
  private heroina!: Phaser.GameObjects.Image;
  private filo!: Phaser.GameObjects.Image;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private controle!: ControleCaminhada;
  private ajuda: Phaser.GameObjects.Container | null = null;
  private conversando = true;

  constructor() {
    super(CENAS.caminhoParede);
  }

  create(): void {
    const { cena, fala } = salvamento.lerPartida();
    this.parte = cena === CENAS.caminhoParede && fala < INICIOS.length ? fala : 0;
    this.x = INICIOS[this.parte] ?? X_HEROINA;
    this.ajuda = null;
    this.conversando = true;
    salvamento.gravarProgresso({ cena: CENAS.caminhoParede, fala: this.parte, objetivo: 'seguir-filo' });

    this.montarPalco();
    this.conversa = new Conversa(this);
    this.conversa.aoMostrar = ({ expressao }) => this.heroina.setTexture(heroinaDePe(expressao));
    this.barra = new BarraAventura(this);
    this.controle = new ControleCaminhada(this);
    this.controle.ligado = false;
    this.posicionar();

    if (this.parte === 0) {
      this.dizer(['caminho-01'], () => {
        this.barra.anunciar('seguir-filo');
        this.andar();
        this.ajuda = this.criarAjuda();
      });
    } else if (this.parte === 1) this.andar();
    else this.chegar();
    entrar(this);
  }

  override update(_agora: number, ms: number): void {
    this.controle.atualizar();
    if (this.conversando) return;
    const anda = this.controle.segurando;
    // Quando a jogadora solta, a Dona Filó espera, virada para ela.
    this.filo.setFlipX(!anda);
    if (!anda) {
      this.heroina.setTexture('heroina-parada');
      return;
    }
    this.ajuda?.destroy();
    this.ajuda = null;
    const destino = INICIOS[this.parte + 1] ?? PAREDE;
    this.x = Math.min(destino, this.x + (velocidade * ms) / 1000);
    this.heroina.setTexture(PASSOS[Math.floor(this.x / pixelsPorPasso) % PASSOS.length] ?? 'heroina-corre-1');
    this.posicionar();
    if (this.x < destino) return;
    this.parte++;
    if (this.parte === 1) this.errarPorta();
    else {
      this.gravarParte();
      this.chegar();
    }
  }

  private montarPalco(): void {
    const { altura, chaoFrente, chaoFundo, tamanhoFrente, tamanhoFundo } = CORREDOR;
    this.fundo = this.add.tileSprite(0, 0, TELA.largura, altura, 'corredor').setOrigin(0);
    const figurante = (x: number, imagem: string) =>
      this.add.image(x, chaoFundo, imagem).setOrigin(0.5, 1).setDisplaySize(...tamanhoFundo);
    this.andando = this.add.container(0, 0, [
      figurante(960, 'aluno-1-pintado'),
      figurante(1050, 'aluno-2-pintado').setFlipX(true),
      figurante(2240, 'aluno-3-pintado'),
      this.add.image(PAREDE - X_HEROINA, 0, 'parede-torre').setOrigin(0),
    ]);
    this.heroina = this.add
      .image(X_HEROINA, chaoFrente, 'heroina-parada')
      .setOrigin(0.5, 0.95)
      .setDisplaySize(...tamanhoFrente);
    this.filo = this.add
      .image(X_HEROINA + DISTANCIA_FILO, chaoFrente - 12, 'filo')
      .setOrigin(0.5, 1)
      .setDisplaySize(180, 225)
      .setFlipX(true);
    this.tweens.add({ targets: this.filo, y: '-=14', duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.container(0, -SUBIR, [this.fundo, this.andando, this.filo, this.heroina]);
  }

  private posicionar(): void {
    const deslocado = this.x - X_HEROINA;
    this.fundo.tilePositionX = deslocado;
    this.andando.x = -deslocado;
  }

  private gravarParte(): void {
    salvamento.gravarProgresso({ fala: this.parte });
  }

  private andar(): void {
    this.conversando = false;
    this.controle.ligado = true;
  }

  private parar(): void {
    this.conversando = true;
    this.controle.ligado = false;
    this.heroina.setTexture('heroina-parada');
    this.filo.setFlipX(true);
  }

  private dizer(ids: string[], aoTerminar: () => void): void {
    this.conversa.dizer(ids.map(falaDe), aoTerminar);
  }

  /** Mãozinha no botão de andar. */
  private criarAjuda(): Phaser.GameObjects.Container {
    const texto = this.add
      .text(TELA.largura / 2, 190, textos.segureParaAndar, {
        fontFamily: FONTES.forte,
        fontSize: 60,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 14,
      })
      .setOrigin(0.5);
    // Vem de cima e de lado, porque embaixo do botão não há espaço para ela.
    return this.add.container(0, 0, [texto, criarMao(this, ANDAR.x, ANDAR.y).setAngle(135)]).setDepth(16);
  }

  /** Ela atravessa a porta cheia de certeza e volta espirrando. */
  private errarPorta(): void {
    this.parar();
    this.dizer(['caminho-errou-01'], () => {
      tocarSom(this.game, 'pulo');
      this.filo.setFlipX(false);
      this.tweens.add({
        targets: this.filo,
        alpha: 0,
        duration: 500,
        hold: 900,
        yoyo: true,
        onYoyo: () => {
          tocarSom(this.game, 'espirro');
          this.cameras.main.shake(180, 0.004);
          this.filo.setFlipX(true);
        },
        onComplete: () =>
          this.dizer(['caminho-errou-02', 'caminho-errou-03'], () => {
            this.gravarParte();
            this.andar();
          }),
      });
    });
  }

  // --- A parede sem porta ---

  private chegar(): void {
    this.parar();
    this.dizer(['parede-01', 'parede-02', 'parede-03'], () => {
      tocarSom(this.game, 'risada');
      this.filo.setFlipX(false);
      this.tweens.add({ targets: this.filo, x: '+=170', alpha: 0, duration: 1100, ease: 'Quad.in', onComplete: () => this.notar() });
    });
  }

  /** Só a passagem do bicho dela brilha. */
  private notar(): void {
    const animal = salvamento.lerPartida().animal ?? 'gata';
    const { x, y, raio } = PASSAGENS[animal];
    const brilho = this.add.circle(x, y - SUBIR, raio).setStrokeStyle(12, CORES.dourado);
    this.tweens.add({ targets: brilho, scale: { from: 0.9, to: 1.12 }, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    tocarSom(this.game, 'luz');
    salvamento.gravarProgresso({ pistas: juntar(salvamento.lerPartida().pistas, 'aluna-escondida') });
    this.barra.anunciar('passar-parede');
    this.dizer([`parede-${animal}`], () => irPara(this, CENAS.torre));
  }
}
