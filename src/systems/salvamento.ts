// Progresso e preferência de som, guardados só no aparelho.
// As chaves levam o nome do jogo porque os jogos do GitHub Pages dividem o mesmo localStorage.

const CHAVE_PROGRESSO = 'presente-encantado:progresso';
const CHAVE_SOM = 'presente-encantado:som';
const VERSAO = 1;

/** Cenas em que o jogo pode ser retomado. */
export const CENAS_SALVAS = ['dialogo-teste'] as const;
export type CenaSalva = (typeof CENAS_SALVAS)[number];

export interface Progresso {
  cena: CenaSalva;
  /** Posição da fala atual dentro da cena. */
  fala: number;
}

export type Armazem = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export class Salvamento {
  /** Recebe uma função porque só de ler `localStorage` alguns navegadores já dão erro. */
  constructor(private readonly armazem: () => Armazem) {}

  /** Devolve null se não há progresso ou se ele está estragado. */
  lerProgresso(): Progresso | null {
    try {
      const texto = this.armazem().getItem(CHAVE_PROGRESSO);
      return texto === null ? null : validar(JSON.parse(texto));
    } catch {
      return null;
    }
  }

  gravarProgresso(progresso: Progresso): void {
    this.tentar((a) => a.setItem(CHAVE_PROGRESSO, JSON.stringify({ versao: VERSAO, ...progresso })));
  }

  apagarProgresso(): void {
    this.tentar((a) => a.removeItem(CHAVE_PROGRESSO));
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
  const { versao, cena, fala } = dado as Record<string, unknown>;
  if (versao !== VERSAO) return null;
  const cenaSalva = CENAS_SALVAS.find((c) => c === cena);
  if (cenaSalva === undefined) return null;
  if (typeof fala !== 'number' || !Number.isInteger(fala) || fala < 0) return null;
  return { cena: cenaSalva, fala };
}

export const salvamento = new Salvamento(() => localStorage);
