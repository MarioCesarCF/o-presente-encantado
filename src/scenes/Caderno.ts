import textos from '../data/textos.json';
import { MEDIDAS_AVENTURA, objetivoDe, pistaDe } from '../systems/aventura';
import { salvamento } from '../systems/salvamento';
import { CARTAO, type DadosPainel, Painel } from '../ui/Painel';
import { CORES, FONTES } from '../ui/tema';
import { CENAS } from './cenas';

/** O objetivo de agora e as pistas já encontradas. */
export class Caderno extends Painel {
  constructor() {
    super(CENAS.caderno);
  }

  create({ origem }: DadosPainel): void {
    this.montar(origem, textos.caderno, CORES.verde);
    const { objetivo, pistas } = salvamento.lerPartida();
    const estilo = { fontFamily: FONTES.normal, color: CORES.textoEscuro };
    const { x, y, largura } = CARTAO;
    if (objetivo) {
      this.add.graphics().fillStyle(CORES.douradoClaro).fillRoundedRect(x + 30, y + 128, largura - 60, 100, 28);
      this.add.image(x + 84, y + 178, 'alvo').setDisplaySize(66, 66);
      this.add
        .text(x + 136, y + 178, objetivoDe(objetivo), { ...estilo, fontSize: MEDIDAS_AVENTURA.objetivo.tamanho })
        .setOrigin(0, 0.5);
    }
    const linha = (i: number) => y + 280 + i * 72;
    pistas.forEach((id, i) => {
      const pista = pistaDe(id);
      this.add.image(x + 76, linha(i), pista.imagem).setDisplaySize(76, 52);
      this.add
        .text(x + 124, linha(i), pista.texto, { ...estilo, fontSize: MEDIDAS_AVENTURA.pista.tamanho })
        .setOrigin(0, 0.5);
    });
    if (pistas.length === 0) {
      this.add
        .text(x + largura / 2, linha(1), textos.cadernoVazio, { ...estilo, fontSize: 36 })
        .setOrigin(0.5)
        .setAlpha(0.7);
    }
    this.navegacao.usar([this.botaoFechar]);
  }
}
