// Progresso e preferência de som, guardados só no aparelho.
// As chaves levam o nome do jogo porque os jogos do GitHub Pages dividem o mesmo localStorage.
import config from '../data/config.json';
import { nomeValido } from './nome';

const CHAVE_PROGRESSO = 'presente-encantado:progresso';
const CHAVE_SOM = 'presente-encantado:som';
const VERSAO = 2;

/** Cenas em que o jogo pode ser retomado. */
export const CENAS_SALVAS = ['apresentacao', 'corrida', 'encontro', 'um-ano-depois'] as const;
export type CenaSalva = (typeof CENAS_SALVAS)[number];

export interface Progresso {
  /** Nome da heroína, escolhido pela jogadora. */
  nome: string;
  cena: CenaSalva;
  /** Posição da fala atual dentro da cena. */
  fala: number;
  /** Libera a cena do fantasma para o diário da Violeta. */
  prologoVisto: boolean;
}

const INICIO: Progresso = { nome: config.nomePadrao, cena: 'apresentacao', fala: 0, prologoVisto: false };

export type Armazem = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export class Salvamento {
  /** Cópia da partida aberta: sem ela, o nome se perderia quando o navegador não deixa guardar. */
  private aberto: Progresso | null = null;

  /** Recebe uma função porque só de ler `localStorage` alguns navegadores já dão erro. */
  constructor(private readonly armazem: () => Armazem) {}

  /** Devolve null se não há progresso ou se ele está estragado. */
  lerProgresso(): Progresso | null {
    if (this.aberto) return this.aberto;
    try {
      const texto = this.armazem().getItem(CHAVE_PROGRESSO);
      return texto === null ? null : validar(JSON.parse(texto));
    } catch {
      return null;
    }
  }

  /** Apaga a partida anterior e começa outra com este nome. */
  comecar(nome: string): void {
    this.apagarProgresso();
    this.gravarProgresso({ nome });
  }

  /** Muda só o que foi passado e mantém o resto da partida. */
  gravarProgresso(mudancas: Partial<Progresso>): void {
    const progresso = { ...(this.lerProgresso() ?? INICIO), ...mudancas };
    this.aberto = progresso;
    this.tentar((a) => a.setItem(CHAVE_PROGRESSO, JSON.stringify({ versao: VERSAO, ...progresso })));
  }

  apagarProgresso(): void {
    this.aberto = null;
    this.tentar((a) => a.removeItem(CHAVE_PROGRESSO));
  }

  /** Nome para as falas. */
  lerNome(): string {
    return (this.lerProgresso() ?? INICIO).nome;
  }

  lerSomLigado(): boolean {
    try {
      return this.armazem().getItem(CHAVE_SOM) !== 'desligado';
    } catch {
      return true;
    }
  }

  gravarSomLigado(ligado: boolean): void {
    this.tentar((a) => a.setItem(CHAVE_SOM, ligado ? 'ligado' : 'desligado'));
  }

  /** Sem espaço ou sem permissão, o jogo continua, só não guarda. */
  private tentar(acao: (armazem: Armazem) => void): void {
    try {
      acao(this.armazem());
    } catch {
      // Nada a fazer: quem joga não consegue resolver isso.
    }
  }
}

function validar(dado: unknown): Progresso | null {
  if (typeof dado !== 'object' || dado === null) return null;
  const { versao, nome, cena, fala, prologoVisto } = dado as Record<string, unknown>;
  if (versao !== VERSAO) return null;
  if (typeof nome !== 'string' || !nomeValido(nome)) return null;
  const cenaSalva = CENAS_SALVAS.find((c) => c === cena);
  if (cenaSalva === undefined) return null;
  if (typeof fala !== 'number' || !Number.isInteger(fala) || fala < 0) return null;
  if (typeof prologoVisto !== 'boolean') return null;
  return { nome, cena: cenaSalva, fala, prologoVisto };
}

export const salvamento = new Salvamento(() => localStorage);
