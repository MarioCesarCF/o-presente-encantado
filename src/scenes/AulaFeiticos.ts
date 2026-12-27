import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import dadosFalas from '../data/falas-aula-feiticos.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { juntar } from '../systems/aventura';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import type { Abanada } from '../systems/spells/abanada';
import { Dificuldade } from '../systems/spells/dificuldade';
import type { Gesto, Ponto } from '../systems/spells/reconhecedor';
import { BarraAventura } from '../ui/BarraAventura';
import { Botao } from '../ui/Botao';
import { Conversa } from '../ui/Conversa';
import { EfeitosFeiticos } from '../ui/efeitosFeiticos';
import { criarMao } from '../ui/mao';
import { abrirPainel } from '../ui/Painel';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, TELA } from '../ui/tema';
import { TentativaFeitico } from '../ui/tentativaFeitico';
import { entrar, irPara } from '../ui/transicao';
import type { RespostaBolsinha } from './Bolsinha';
import { CENAS } from './cenas';
import { montarSalaDosFeiticos, type SalaDosFeiticos } from './salaDosFeiticos';

const A = ajustes.feiticos.aula;
const MEIO = TELA.largura / 2;
const falaDe = buscarFalas(dadosFalas);

const PARTES = [
  { feitico: 'luz', gesto: 'circulo' },
  { feitico: 'escudo', gesto: 'triangulo' },
  { feitico: 'vento', gesto: 'vaivem' },
] as const satisfies { feitico: string; gesto: Gesto }[];

/** Luz, Escudo e, por último, o Vento com o leque. */
export class AulaFeiticos extends Phaser.Scene {
  private sala!: SalaDosFeiticos;
  private efeitos!: EfeitosFeiticos;
  private tentativa!: TentativaFeitico;
  private conversa!: Conversa;
  private barra!: BarraAventura;
  private navegacao!: NavegacaoTeclado;
  private escuro!: Phaser.GameObjects.Rectangle;
  private dificuldade!: Dificuldade;
  private parte = 0;
  private feitos = 0;

  constructor() {
    super(CENAS.aulaFeiticos);
  }

  create(): void {
    const { cena, fala } = salvamento.lerPartida();
    const parte = cena === CENAS.aulaFeiticos && fala <= PARTES.length ? fala : 0;
    this.dificuldade = new Dificuldade();
    this.sala = montarSalaDosFeiticos(this, false);
    this.efeitos = new EfeitosFeiticos(this, this.sala.heroina);
    this.escuro = this.add
      .rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, 0x140c33)
      .setAlpha(0)
      .setDepth(3);
    this.tentativa = new TentativaFeitico(this, this.dificuldade, {
      aoAcertar: (ponto) => this.acertar(ponto),
      aoErrar: (ponto) => this.errar(ponto),
      aoAbanar: (abanada, ponto) => this.abanar(abanada, ponto),
      aoVentar: (continua) => this.ventar(continua),
      aoRepetir: () => this.tentar(),
    });
    this.conversa = new Conversa(this);
    this.conversa.aoMostrar = ({ expressao }) => this.sala.heroina.setTexture(heroinaDePe(expressao));
    this.barra = new BarraAventura(this);
    this.navegacao = new NavegacaoTeclado(this);

    if (parte === 0) {
      this.dizer(['chegada-01'], () => {
        this.barra.anunciar('aprender-feiticos');
        this.comecarParte(0);
      });
    } else if (parte < PARTES.length) {
      this.comecarParte(parte);
    } else {
      this.oferecerTreino();
    }
    entrar(this);
  }

  private dizer(ids: string[], aoTerminar: () => void): void {
    this.navegacao.usar([]);
    this.conversa.dizer(
      ids.map((id) => falaDe(`aula-${id}`)),
      aoTerminar,
    );
  }

  private comecarParte(parte: number): void {
    this.parte = parte;
    this.feitos = 0;
    salvamento.gravarProgresso({ cena: CENAS.aulaFeiticos, fala: parte, objetivo: 'aprender-feiticos' });
    const { feitico } = PARTES[parte]!;
    if (feitico === 'luz') {
      tocarSom(this.game, 'tropeco');
      this.tweens.add({ targets: this.escuro, alpha: 0.8, duration: 500 });
      this.criarVelas();
      this.time.delayedCall(600, () => this.dizer(['luz-01'], () => this.preparar()));
    } else if (feitico === 'escudo') {
      this.dizer(['escudo-01'], () => this.preparar());
    } else {
      this.dizer(['vento-01', 'vento-02'], () => this.pedirLeque());
    }
  }

  private preparar(): void {
    const { feitico, gesto } = PARTES[this.parte]!;
    this.tentativa.preparar(gesto, A.acertos[feitico]);
    this.navegacao.usar(this.barra.botoes);
    this.tentar();
  }

  /** Mostra o gesto e espera o desenho. */
  private tentar(): void {
    this.sala.heroina.setTexture(heroinaDePe('decidida'));
    this.tentativa.ensinar(textos.feiticos[PARTES[this.parte]!.feitico].instrucao);
  }

  private errar(ponto: Ponto): void {
    this.dificuldade.errar();
    this.efeitos.fumacinha(ponto);
    this.sala.heroina.setTexture(heroinaDePe('surpresa'));
    this.time.delayedCall(A.erroMs, () => this.tentar());
  }

  private marcarAcerto(): void {
    const { feitico } = PARTES[this.parte]!;
    this.dificuldade.acertar();
    this.tentativa.acenderEstrela(this.feitos++);
    this.tentativa.escrever(`${textos.feiticos[feitico].nome}!`);
    this.sala.heroina.setTexture('heroina-ri');
  }

  private get parteCompleta(): boolean {
    return this.feitos >= A.acertos[PARTES[this.parte]!.feitico];
  }

  private acertar(ponto: Ponto): void {
    this.marcarAcerto();
    if (PARTES[this.parte]!.feitico === 'luz') this.iluminar(ponto);
    else this.efeitos.escudo(this.sala.espirrar());
    this.time.delayedCall(A.efeitoMs, () => (this.parteCompleta ? this.terminarParte() : this.tentar()));
  }

  private abanar(abanada: Abanada, ponto: Ponto): void {
    this.efeitos.rajada(abanada, ponto);
    this.sala.voadores.empurrar(abanada.direcao, abanada.forca);
  }

  /** Papéis, depois chapéus e, por fim, a peruca. */
  private ventar(continua: boolean): void {
    const { voadores, papeis, chapeus, peruca } = this.sala;
    this.marcarAcerto();
    this.cameras.main.shake(180, 0.004);
    const levar = [papeis, chapeus, [peruca]][this.feitos - 1] ?? [];
    voadores.soltar(levar);
    voadores.empurrar({ x: this.feitos % 2 ? 1 : -1, y: -0.3 }, 1);
    if (this.parteCompleta) {
      this.tentativa.parar();
      this.time.delayedCall(A.efeitoMs, () => this.terminarParte());
    } else if (!continua) {
      this.time.delayedCall(A.erroMs, () => this.tentar());
    }
  }

  private terminarParte(): void {
    const { feitico } = PARTES[this.parte]!;
    this.tentativa.terminar();
    if (feitico === 'luz') this.dizer(['luz-02', 'luz-03'], () => this.comecarParte(1));
    else if (feitico === 'escudo') this.dizer(['escudo-02'], () => this.comecarParte(2));
    else this.dizer(['vento-04', 'fim-01', 'fim-02'], () => this.oferecerTreino());
  }

  private velas: { chama: Phaser.GameObjects.Image; brilho: Phaser.GameObjects.Container }[] = [];

  private criarVelas(): void {
    this.velas = [
      [440, 356],
      [868, 284],
      [1040, 356],
    ].map(([x, y]) => {
      this.add.image(x!, y!, 'vela').setOrigin(0.5, 0.92).setDisplaySize(52, 78);
      // Círculos fraquinhos, um dentro do outro, para a luz não ter borda.
      const aneis = Array.from({ length: 12 }, (_, i) => this.add.circle(0, 0, 14 * (i + 1), CORES.douradoClaro, 0.045));
      const brilho = this.add.container(x!, y! - 60, aneis).setScale(0).setDepth(4);
      const chama = this.add.image(x!, y! - 54, 'chama').setOrigin(0.5, 1).setDisplaySize(27, 36).setDepth(4).setVisible(false);
      return { chama, brilho };
    });
  }

  /** A primeira Luz acende as velas; a segunda clareia tudo e mostra os brigadeiros. */
  private iluminar(ponto: Ponto): void {
    this.efeitos.clarao(ponto);
    if (!this.parteCompleta) {
      this.tweens.add({ targets: this.escuro, alpha: 0.5, duration: 700 });
      this.velas.forEach(({ chama, brilho }, i) => {
        this.time.delayedCall(200 + i * 180, () => {
          chama.setVisible(true);
          this.tweens.add({ targets: chama, angle: { from: -6, to: 6 }, duration: 240, yoyo: true, repeat: -1 });
          this.tweens.add({ targets: brilho, scale: 1, duration: 500, ease: 'Back.out' });
        });
      });
      return;
    }
    this.tweens.add({ targets: this.escuro, alpha: 0, duration: 700 });
    this.tweens.add({ targets: this.velas.map((v) => v.brilho), alpha: 0, duration: 700 });
    // Na mão levantada do esqueleto, como um garçom.
    const brigadeiros = this.add.image(812, 196, 'brigadeiros').setDisplaySize(80, 58).setDepth(2);
    const escala = brigadeiros.scale;
    brigadeiros.setScale(0);
    this.tweens.add({ targets: brigadeiros, scale: escala, delay: 500, duration: 500, ease: 'Back.out' });
    this.time.delayedCall(700, () => this.tentativa.area.rastro.brilhar(brigadeiros, 14));
  }

  /** Igual ao bilhete na diretoria: ela abre a bolsinha e escolhe o leque. */
  private pedirLeque(): void {
    salvamento.gravarProgresso({ itens: juntar(salvamento.lerPartida().itens, 'leque') });
    this.barra.pedido = 'leque';
    this.barra.pulsarBolsinha(true);
    this.tentativa.escrever(textos.pegueLeque);
    const { x, y } = this.barra.posicaoBolsinha;
    const mao = criarMao(this, x, y + 40).setDepth(25);
    this.navegacao.usar(this.barra.botoes);
    const conferir = (_sistemas: Phaser.Scenes.Systems, resposta?: RespostaBolsinha) => {
      if (resposta?.mostrou !== 'leque') return;
      this.events.off(Phaser.Scenes.Events.RESUME, conferir);
      this.barra.pedido = null;
      this.barra.pulsarBolsinha(false);
      mao.destroy();
      this.tentativa.escrever('');
      tocarSom(this.game, 'guardar');
      this.dizer(['vento-03'], () => this.preparar());
    };
    this.events.on(Phaser.Scenes.Events.RESUME, conferir);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, conferir));
  }

  private oferecerTreino(): void {
    salvamento.gravarProgresso({ cena: CENAS.aulaFeiticos, fala: PARTES.length, objetivo: 'descobrir-culpado' });
    const brincar = new Botao(this, {
      x: MEIO - 215,
      y: 590,
      largura: 390,
      icone: 'leque',
      texto: textos.brincar,
      aoTocar: () => abrirPainel(this, CENAS.treinoLivre),
    });
    const seguir = new Botao(this, {
      x: MEIO + 215,
      y: 590,
      largura: 390,
      icone: 'icone-jogar',
      texto: textos.continuar,
      cor: CORES.lilas,
      aoTocar: () => irPara(this, CENAS.aulaTransformacao),
    });
    this.navegacao.usar([brincar, seguir, ...this.barra.botoes]);
  }
}
