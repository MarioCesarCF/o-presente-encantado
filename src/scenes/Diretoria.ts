import Phaser from 'phaser';
import dadosFalas from '../data/falas-capitulo1.json';
import { juntar } from '../systems/aventura';
import { buscarFalas, heroinaDePe } from '../systems/falas';
import { salvamento } from '../systems/salvamento';
import { BarraAventura } from '../ui/BarraAventura';
import { Conversa } from '../ui/Conversa';
import { criarMao } from '../ui/mao';
import { NavegacaoTeclado } from '../ui/teclado';
import { TELA } from '../ui/tema';
import { entrar, irPara } from '../ui/transicao';
import type { RespostaBolsinha } from './Bolsinha';
import { CENAS } from './cenas';

const falaDe = buscarFalas(dadosFalas);
const MEIO = TELA.largura / 2;

/** O castigo, o trato e a primeira vez em que a jogadora usa a bolsinha. */
export class Diretoria extends Phaser.Scene {
  constructor() {
    super(CENAS.diretoria);
  }

  create(): void {
    const { itens } = salvamento.lerPartida();
    // O bilhete é preciso aqui, então a cena garante que ele está na bolsinha.
    salvamento.gravarProgresso({
      cena: CENAS.diretoria,
      fala: 0,
      itens: juntar(itens, 'bilhete'),
      objetivo: 'mostrar-bilhete',
    });
    this.add.image(MEIO, TELA.altura / 2, 'diretoria');
    this.add.image(MEIO, 244, 'diretor').setDisplaySize(240, 208);
    this.add.image(MEIO, 400, 'mesa-diretor').setDisplaySize(400, 150);
    const heroina = this.add.image(370, 462, heroinaDePe('preocupada')).setOrigin(0.5, 0.95).setDisplaySize(153, 230);
    this.add.image(920, 462, 'rabugildo-pintado').setOrigin(0.5, 0.95).setDisplaySize(154, 270).setFlipX(true);

    const conversa = new Conversa(this);
    conversa.aoMostrar = ({ expressao }) => heroina.setTexture(heroinaDePe(expressao));
    const barra = new BarraAventura(this);
    const navegacao = new NavegacaoTeclado(this);
    const falas = (...numeros: number[]) => numeros.map((n) => falaDe(`diretoria-0${n}`));

    conversa.dizer(falas(1, 2, 3, 4, 5), () => {
      barra.anunciar('mostrar-bilhete');
      barra.pedido = 'bilhete';
      barra.pulsarBolsinha(true);
      const { x, y } = barra.posicaoBolsinha;
      const mao = criarMao(this, x, y + 40).setDepth(25);
      navegacao.usar(barra.botoes);

      const conferir = (_sistemas: Phaser.Scenes.Systems, resposta?: RespostaBolsinha) => {
        if (resposta?.mostrou !== 'bilhete') return;
        this.events.off(Phaser.Scenes.Events.RESUME, conferir);
        barra.pedido = null;
        barra.pulsarBolsinha(false);
        mao.destroy();
        navegacao.usar([]);
        salvamento.gravarProgresso({ pistas: juntar(salvamento.lerPartida().pistas, 'magia-antiga') });
        conversa.dizer(falas(6, 7, 8), () => {
          barra.anunciar('descobrir-culpado');
          conversa.dizer(falas(9), () => {
            salvamento.gravarProgresso({ cena: CENAS.aulaFeiticos, fala: 0 });
            irPara(this, CENAS.aulaFeiticos);
          });
        });
      };
      this.events.on(Phaser.Scenes.Events.RESUME, conferir);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, conferir));
    });
    entrar(this);
  }
}
