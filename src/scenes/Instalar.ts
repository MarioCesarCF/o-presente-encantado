import textos from '../data/textos.json';
import type { ModoInstalar } from '../systems/instalacao';
import { CARTAO, type DadosPainel, Painel } from '../ui/Painel';
import { CORES, FONTES } from '../ui/tema';
import { CENAS } from './cenas';

interface DadosInstalar extends DadosPainel {
  modo: Exclude<ModoInstalar, 'convite'>;
}

const PASSOS = {
  'passos-android': textos.instalacao.passosAndroid,
  'passos-ios': textos.instalacao.passosIos,
};

/** Passo a passo para os navegadores que não deixam o jogo abrir a janela de instalar. */
export class Instalar extends Painel {
  constructor() {
    super(CENAS.instalar);
  }

  create({ origem, modo }: DadosInstalar): void {
    this.montar(origem, textos.instalacao.titulo, CORES.verde);
    const { x, y, largura } = CARTAO;
    PASSOS[modo].forEach(({ icone, texto }, i) => {
      const meio = y + 238 + i * 236;
      this.add
        .graphics()
        .fillStyle(CORES.douradoClaro)
        .fillRoundedRect(x + 30, meio - 100, largura - 60, 200, 28)
        .fillStyle(CORES.branco)
        .fillRoundedRect(x + 126, meio - 66, 132, 132, 28);
      this.add
        .text(x + 80, meio, `${i + 1}`, { fontFamily: FONTES.forte, fontSize: 72, color: CORES.textoEscuro })
        .setOrigin(0.5);
      this.add.image(x + 192, meio, icone).setDisplaySize(92, 92);
      this.add
        .text(x + 292, meio, texto, { fontFamily: FONTES.normal, fontSize: 40, color: CORES.textoEscuro })
        .setOrigin(0, 0.5);
    });
    this.navegacao.usar([this.botaoFechar]);
  }
}
