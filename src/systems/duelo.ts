import dados from '../data/duelo.json';
import { Dificuldade } from './spells/dificuldade';
import type { Gesto } from './spells/reconhecedor';

export type NomeAtaque = 'tinta' | 'sombra' | 'fumaca';
export type NomeFeitico = 'escudo' | 'luz' | 'vento';

/** O feitiço que protege de cada ataque. */
const CONTRA: Record<NomeAtaque, NomeFeitico> = { tinta: 'escudo', sombra: 'luz', fumaca: 'vento' };
export const GESTO_DE: Record<NomeFeitico, Gesto> = { escudo: 'triangulo', luz: 'circulo', vento: 'vaivem' };

export interface Rodada {
  ataque: NomeAtaque;
  feitico: NomeFeitico;
  acertos: number;
  falas: string[];
}

/** Confere os dados do JSON e devolve com os tipos certos. */
export function lerRodadas(lista: { ataque: string; feitico: string; acertos: number; falas: string[] }[]): Rodada[] {
  return lista.map(({ ataque, feitico, acertos, falas }) => {
    if (!Object.hasOwn(CONTRA, ataque)) throw new Error(`Ataque desconhecido: "${ataque}"`);
    const certo = CONTRA[ataque as NomeAtaque];
    if (feitico !== certo) throw new Error(`Contra ${ataque}, o feitiço é ${certo}, não "${feitico}"`);
    if (!Number.isInteger(acertos) || acertos < 1) throw new Error(`A rodada de ${ataque} precisa de pelo menos 1 acerto`);
    return { ataque: ataque as NomeAtaque, feitico: certo, acertos, falas };
  });
}

export const RODADAS = lerRodadas(dados.rodadas);

/** Em que ponto o duelo está. Só anda para a frente: errar dá mais ajuda e nunca tira nada. */
export class EstadoDuelo {
  readonly dificuldade = new Dificuldade();
  feitos = 0;

  constructor(
    public numero = 0,
    private readonly rodadas: readonly Rodada[] = RODADAS,
  ) {}

  get rodada(): Rodada {
    return this.rodadas[this.numero]!;
  }

  get rodadaCompleta(): boolean {
    return this.feitos >= this.rodada.acertos;
  }

  acertar(): void {
    this.dificuldade.acertar();
    this.feitos++;
  }

  errar(): void {
    this.dificuldade.errar();
  }

  /** Vai para a próxima rodada. Devolve false quando o duelo acabou. */
  avancar(): boolean {
    if (this.numero === this.rodadas.length - 1) return false;
    this.numero++;
    this.feitos = 0;
    return true;
  }
}
