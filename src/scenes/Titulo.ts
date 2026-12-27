import Phaser from 'phaser';
import textos from '../data/textos.json';
import { abrirConvite, acompanharInstalacao, comoInstalar, permitirAtualizacao, quandoProntoOffline } from '../systems/pwa';
import { salvamento } from '../systems/salvamento';
import { Botao } from '../ui/Botao';
import { criarBotaoSom } from '../ui/botaoSom';
import { abrirPainel } from '../ui/Painel';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const MEIO = TELA.largura / 2;

export class Titulo extends Phaser.Scene {
  private navegacao!: NavegacaoTeclado;
  private menu: Botao[] = [];
  private perguntando = false;

  constructor() {
    super(CENAS.titulo);
  }

  create(): void {
    this.add.image(MEIO, TELA.altura / 2, 'fundo-escola');
    this.add
      .text(MEIO, 130, textos.titulo, {
        fontFamily: FONTES.forte,
        fontSize: 92,
        color: '#ffc93c',
        stroke: CORES.textoEscuro,
        strokeThickness: 16,
      })
      .setOrigin(0.5);

    const progresso = salvamento.lerProgresso();
    this.menu = [];
    this.perguntando = false;
    const capitulos = progresso?.terminou ?? false;
    // Quem já viu a última imagem não tem o que continuar: escolhe um capítulo.
    if (progresso && !(progresso.cena === CENAS.creditos && progresso.fala > 0)) {
      this.menu.push(
        new Botao(this, {
          x: MEIO,
          y: capitulos ? 318 : 440,
          largura: 400,
          icone: 'icone-continuar',
          texto: textos.continuar,
          aoTocar: () => irPara(this, progresso.cena),
        }),
      );
    }
    if (capitulos) {
      this.menu.push(
        new Botao(this, {
          x: MEIO,
          y: 442,
          largura: 400,
          icone: 'icone-caderno',
          texto: textos.capitulos,
          cor: this.menu.length > 0 ? CORES.verde : CORES.dourado,
          aoTocar: () => irPara(this, CENAS.capitulos),
        }),
      );
    }
    this.menu.push(
      new Botao(this, {
        x: MEIO,
        y: progresso ? 566 : 500,
        largura: 400,
        icone: 'icone-jogar',
        texto: textos.jogar,
        cor: progresso ? CORES.lilas : CORES.dourado,
        aoTocar: () => (progresso ? this.perguntarRecomeco(capitulos) : this.comecar()),
      }),
      criarBotaoSom(this),
    );
    this.navegacao = new NavegacaoTeclado(this);
    this.criarBotaoInstalar();
    this.usarMenu();

    this.mostrarAvisoOffline();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, permitirAtualizacao());
    entrar(this);
  }

  /** Só os botões que estão aparecendo. */
  private usarMenu(): void {
    this.navegacao.usar(this.menu.filter((botao) => botao.visible));
  }

  private criarBotaoInstalar(): void {
    const botao = new Botao(this, {
      x: TELA.largura - 200,
      y: 630,
      largura: 310,
      icone: 'icone-instalar',
      texto: textos.instalar,
      cor: CORES.verde,
      aoTocar: () => {
        const modo = comoInstalar();
        if (modo === 'convite') abrirConvite();
        else if (modo) abrirPainel(this, CENAS.instalar, { modo });
      },
    });
    botao.setVisible(comoInstalar() !== null);
    this.menu.push(botao);
    // O convite do navegador costuma chegar depois que a tela já abriu.
    const parar = acompanharInstalacao(() => {
      botao.setVisible(comoInstalar() !== null);
      if (!this.perguntando) this.usarMenu();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, parar);
  }

  private comecar(): void {
    // O jogo guardado só é trocado quando ela confirma o nome.
    irPara(this, CENAS.escolherNome);
  }

  private perguntarRecomeco(capitulos: boolean): void {
    this.perguntando = true;
    const sombra = this.add
      .rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.75)
      .setInteractive(); // segura os toques que iriam para o menu
    const cartao = this.add.graphics();
    cartao.fillStyle(CORES.creme).fillRoundedRect(MEIO - 440, 170, 880, 380, 40);
    cartao.lineStyle(6, CORES.roxoEscuro).strokeRoundedRect(MEIO - 440, 170, 880, 380, 40);
    const estilo = { color: CORES.textoEscuro };
    const pergunta = this.add
      .text(MEIO, 246, textos.recomecarPergunta, { ...estilo, fontFamily: FONTES.forte, fontSize: 56 })
      .setOrigin(0.5);
    const aviso = this.add
      .text(MEIO, 330, capitulos ? textos.recomecarAvisoCapitulos : textos.recomecarAviso, { ...estilo, align: 'center', fontFamily: FONTES.normal, fontSize: 38 })
      .setOrigin(0.5);

    const fechar = () => {
      for (const parte of [sombra, cartao, pergunta, aviso, voltar, sim]) parte.destroy();
      this.perguntando = false;
      this.usarMenu();
    };
    const voltar: Botao = new Botao(this, {
      x: MEIO - 205,
      y: 450,
      largura: 370,
      icone: 'icone-voltar',
      texto: textos.recomecarNao,
      aoTocar: fechar,
    });
    const sim: Botao = new Botao(this, {
      x: MEIO + 205,
      y: 450,
      largura: 370,
      icone: 'icone-jogar',
      texto: textos.recomecarSim,
      cor: CORES.lilas,
      aoTocar: () => this.comecar(),
    });
    this.navegacao.usar([voltar, sim]);
  }

  private mostrarAvisoOffline(): void {
    // Criado já no lugar, escondido, para ficar na frente do cenário e atrás da pergunta.
    const aviso = this.add
      .text(MEIO, 676, `✓ ${textos.offline}`, {
        fontFamily: FONTES.normal,
        fontSize: 30,
        color: CORES.textoClaro,
        stroke: CORES.textoEscuro,
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setVisible(false);
    void quandoProntoOffline(() => {
      if (aviso.active) aviso.setVisible(true);
    });
  }
}
