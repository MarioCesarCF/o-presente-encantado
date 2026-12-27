import Phaser from 'phaser';
import dadosFalas from '../data/falas-confissao.json';
import textos from '../data/textos.json';
import { tocarSom } from '../systems/audio';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Botao } from '../ui/Botao';
import { Conversa } from '../ui/Conversa';
import { NavegacaoTeclado } from '../ui/teclado';
import { TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import { CENAS } from './cenas';
import { criarPessoa } from './quartoDaVioleta';

const falaDe = buscarFalas(dadosFalas);
const MEIO = TELA.largura / 2;
const FALAS = dadosFalas.filter(({ id }) => id.startsWith('confissao-')).map(({ id }) => falaDe(id));

/** A Violeta conta a verdade ao diretor por vontade própria, e o castigo da heroína acaba. */
export class Confissao extends Phaser.Scene {
  constructor() {
    super(CENAS.confissao);
  }

  create(): void {
    salvamento.gravarProgresso({ cena: CENAS.confissao, fala: 0, objetivo: 'ir-diretor' });
    this.add.image(MEIO, TELA.altura / 2, 'diretoria');
    this.add.image(MEIO, 244, 'diretor').setDisplaySize(240, 208);
    this.add.image(MEIO, 400, 'mesa-diretor').setDisplaySize(400, 150);
    const heroina = criarPessoa(this, 220, heroinaDePe());
    const violeta = criarPessoa(this, 350, 'violeta-espera');

    const conversa = new Conversa(this);
    conversa.aoMostrar = ({ id, quem, expressao }) => {
      heroina.setTexture(heroinaDePe(expressao));
      // As imagens da Violeta têm o mesmo nome de quem fala.
      if (quem.startsWith('violeta')) violeta.setTexture(quem);
      if (id === 'confissao-05') {
        tocarSom(this.game, 'plim');
        this.tweens.add({ targets: heroina, y: '-=26', duration: 170, yoyo: true, repeat: 1, ease: 'Quad.out' });
      }
    };
    const barra = new BarraAventura(this);
    this.time.delayedCall(700, () =>
      conversa.dizer(FALAS, () => {
        barra.anunciar('fazer-pocao');
        const seguir = new Botao(this, {
          x: MEIO,
          y: 600,
          largura: 390,
          icone: 'icone-jogar',
          texto: textos.continuar,
          aoTocar: () => irPara(this, CENAS.pocao),
        });
        new NavegacaoTeclado(this).usar([seguir, ...barra.botoes]);
      }),
    );
    entrar(this);
  }
}
