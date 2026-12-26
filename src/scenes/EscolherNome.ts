import Phaser from 'phaser';
import textos from '../data/textos.json';
import { escolherNome, filtrarNome, TAMANHO_NOME } from '../systems/nome';
import { salvamento } from '../systems/salvamento';
import { Botao } from '../ui/Botao';
import { criarBotaoInicio } from '../ui/botaoInicio';
import { criarBotaoSom } from '../ui/botaoSom';
import { CORES, FONTES, TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';

const MEIO = TELA.largura / 2;

/** Tudo o que importa fica no alto, porque o teclado do celular cobre a parte de baixo. */
export class EscolherNome extends Phaser.Scene {
  constructor() {
    super(CENAS.escolherNome);
  }

  create(): void {
    this.add.image(MEIO, TELA.altura / 2, 'fundo-escola');
    const cartao = this.add.graphics();
    cartao.fillStyle(CORES.creme, 0.97).fillRoundedRect(MEIO - 480, 12, 960, 278, 40);
    cartao.lineStyle(6, CORES.roxoEscuro).strokeRoundedRect(MEIO - 480, 12, 960, 278, 40);
    const estilo = { fontFamily: FONTES.normal, fontSize: 32, color: CORES.textoEscuro };
    this.add
      .text(MEIO, 60, textos.nomePergunta, { ...estilo, fontFamily: FONTES.forte, fontSize: 54 })
      .setOrigin(0.5);
    const aviso = this.add.text(MEIO - 440, 232, textos.nomeCurto, estilo);
    const contador = this.add.text(MEIO + 116, 232, '', estilo).setOrigin(1, 0);
    this.add.image(MEIO, 700, 'heroina-acena').setOrigin(0.5, 1).setDisplaySize(260, 390);

    // Campo de verdade do navegador, para o teclado do celular abrir. O formulário trata o "Enter".
    const formulario = document.createElement('form');
    formulario.className = 'nome';
    const campo = document.createElement('input');
    campo.type = 'text';
    campo.name = 'heroina';
    campo.maxLength = TAMANHO_NOME.maximo;
    campo.autocomplete = 'off';
    campo.autocapitalize = 'words';
    campo.spellcheck = false;
    campo.enterKeyHint = 'done';
    campo.setAttribute('aria-label', textos.nomePergunta);
    campo.value = salvamento.lerProgresso()?.nome ?? '';
    formulario.append(campo);
    this.add.dom(MEIO - 160, 162, formulario);

    const confirmar = () => {
      const nome = escolherNome(campo.value);
      if (nome === null) {
        campo.focus();
        return;
      }
      campo.blur();
      campo.disabled = true; // um segundo "Enter" não pode começar de novo
      salvamento.comecar(nome);
      irPara(this, CENAS.apresentacao);
    };
    const pronto = new Botao(this, {
      x: MEIO + 302,
      y: 162,
      largura: 300,
      icone: 'icone-jogar',
      texto: textos.nomePronto,
      aoTocar: confirmar,
    });
    criarBotaoInicio(this);
    criarBotaoSom(this);

    const atualizar = () => {
      contador.setText(`${filtrarNome(campo.value).length}/${TAMANHO_NOME.maximo}`);
      const falta = escolherNome(campo.value) === null;
      aviso.setVisible(falta);
      pronto.setAlpha(falta ? 0.5 : 1);
    };
    const limpar = () => {
      const limpo = filtrarNome(campo.value);
      if (campo.value !== limpo) campo.value = limpo;
      atualizar();
    };
    // No meio de um acento ou de uma sugestão do teclado, mexer no texto atrapalharia a digitação.
    campo.addEventListener('input', (evento) => ((evento as InputEvent).isComposing ? atualizar() : limpar()));
    campo.addEventListener('compositionend', limpar);
    formulario.addEventListener('submit', (evento) => {
      evento.preventDefault();
      if (!campo.disabled) confirmar();
    });
    atualizar();
    entrar(this);
  }
}
