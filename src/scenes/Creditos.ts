import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import creditos from '../data/creditos.json';
import dadosFalas from '../data/falas-final.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { aplicarNome, buscarFalas } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { Botao } from '../ui/Botao';
import { criarBotaoSom } from '../ui/botaoSom';
import { Conversa } from '../ui/Conversa';
import { soltarPetalas } from '../ui/petalas';
import { NavegacaoTeclado } from '../ui/teclado';
import { CORES, FONTES, TELA } from '../ui/tema';
import { aoTocarNaTela } from '../ui/toqueNaTela';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';
import { criarPessoa, mobiliar } from './quartoDaVioleta';

const falaDe = buscarFalas(dadosFalas);
const MEIO = TELA.largura / 2;
/** Onde as xícaras param, e quanto o quarto cresce, na última imagem. */
const PERTO = { escala: 2.3, y: 470 } as const;

/** O chá no quarto da Violeta e os créditos. A última imagem é a das duas xícaras usadas. */
export class Creditos extends Phaser.Scene {
  private rolagem: Phaser.GameObjects.Container | null = null;
  private alturaRolagem = 0;
  private apressadoAte = 0;

  constructor() {
    super(CENAS.creditos);
  }

  create(): void {
    this.rolagem = null;
    this.apressadoAte = 0;
    // A história já acabou aqui: fechar o jogo nos créditos não tira os capítulos dela.
    salvamento.gravarProgresso({ cena: CENAS.creditos, fala: 0, terminou: true });

    const fundo = this.add.image(0, 0, 'quarto').setOrigin(0);
    const moveis = mobiliar(this);
    const xicaras = moveis.get('xicaras')!;
    xicaras.setTexture('xicaras-usadas').setDisplaySize(190, 89);
    const heroina = criarPessoa(this, 592, 'heroina-parada');
    const violeta = criarPessoa(this, 908, 'violeta-feliz').setFlipX(true);
    const quarto = this.add.container(0, 0, [fundo, ...moveis.values(), heroina, violeta]);

    aoTocarNaTela(this, [' ', 'Enter', 'ArrowDown'], () => {
      this.apressadoAte = this.time.now + ajustes.creditos.pressaMs;
    });
    const conversa = new Conversa(this);
    const som = criarBotaoSom(this).setDepth(20);
    const navegacao = new NavegacaoTeclado(this);
    navegacao.usar([som]);

    this.time.delayedCall(900, () =>
      conversa.dizer([falaDe('cha-01')], () => {
        heroina.setTexture('heroina-ri');
        violeta.setTexture('violeta-ri');
        tocarSom(this.game, 'risada');
        this.tweens.add({
          targets: quarto,
          scale: PERTO.escala,
          x: MEIO - xicaras.x * PERTO.escala,
          y: PERTO.y - xicaras.y * PERTO.escala,
          delay: 900,
          duration: ajustes.creditos.aproximarMs,
          ease: 'Sine.inOut',
          onComplete: () => this.rolar(),
        });
      }),
    );
    this.events.once('acabou', () => this.mostrarFim(navegacao, som));
    entrar(this);
  }

  override update(_tempo: number, ms: number): void {
    if (!this.rolagem) return;
    const pressa = this.input.activePointer.isDown || this.time.now < this.apressadoAte ? ajustes.creditos.pressa : 1;
    this.rolagem.y -= (ajustes.creditos.pixelsPorSegundo * pressa * ms) / 1000;
    if (this.rolagem.y > -this.alturaRolagem) return;
    this.rolagem.destroy();
    this.rolagem = null;
    this.events.emit('acabou');
  }

  private rolar(): void {
    const sombra = this.add.rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro, 0.62).setAlpha(0);
    this.tweens.add({ targets: sombra, alpha: 1, duration: 600 });
    this.events.once('acabou', () => this.tweens.add({ targets: sombra, alpha: 0, duration: 900 }));

    const { nome } = salvamento.lerPartida();
    const { titulo, linha } = ajustes.creditos.letras;
    const partes: Phaser.GameObjects.Text[] = [];
    let y = 0;
    const escrever = (texto: string, tamanho: number, fonte: string, color: string) => {
      const escrito = this.add
        .text(MEIO, y, aplicarNome(texto, nome), { fontFamily: fonte, fontSize: tamanho, color, stroke: CORES.textoEscuro, strokeThickness: 10 })
        .setOrigin(0.5, 0);
      partes.push(escrito);
      y += escrito.height + 4;
    };
    for (const bloco of creditos.rolagem) {
      escrever(bloco.titulo, titulo, FONTES.forte, '#ffc93c');
      for (const texto of bloco.linhas) escrever(texto, linha, FONTES.normal, CORES.textoClaro);
      y += 70;
    }
    this.alturaRolagem = y;
    this.rolagem = this.add.container(0, TELA.altura, partes);
  }

  /** A dedicatória em cima das duas xícaras, até ela querer voltar. */
  private mostrarFim(navegacao: NavegacaoTeclado, som: Botao): void {
    // Daqui em diante não há mais nada para continuar: o título oferece os capítulos.
    salvamento.gravarProgresso({ fala: 1 });
    soltarPetalas(this);
    const cartao = this.add.graphics();
    cartao.fillStyle(CORES.creme, 0.96).fillRoundedRect(MEIO - 440, 56, 880, 226, 40);
    cartao.lineStyle(6, CORES.roxoEscuro).strokeRoundedRect(MEIO - 440, 56, 880, 226, 40);
    const estilo = { color: CORES.textoEscuro, align: 'center' };
    const { largura, tamanho } = ajustes.creditos.dedicatoria;
    const fim = this.add.text(MEIO, 112, textos.fim, { ...estilo, fontFamily: FONTES.forte, fontSize: 76 }).setOrigin(0.5);
    const dedicatoria = this.add
      .text(MEIO, 210, creditos.dedicatoria, { ...estilo, fontFamily: FONTES.normal, fontSize: tamanho, wordWrap: { width: largura } })
      .setOrigin(0.5);
    const painel = this.add.container(0, 0, [cartao, fim, dedicatoria]).setAlpha(0);
    this.tweens.add({ targets: painel, alpha: 1, duration: 900 });
    tocarSom(this.game, 'luz');
    const voltar = new Botao(this, {
      x: MEIO,
      y: 640,
      largura: 340,
      icone: 'icone-inicio',
      texto: textos.inicio,
      aoTocar: () => irPara(this, CENAS.titulo),
    });
    navegacao.usar([voltar, som]);
  }
}
