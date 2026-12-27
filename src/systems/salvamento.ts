// Progresso e preferência de som, guardados só no aparelho.
// As chaves levam o nome do jogo porque os jogos do GitHub Pages dividem o mesmo localStorage.
import config from '../data/config.json';
import { type Animal, ehAnimal } from './animais';
import { ehItem, ehObjetivo, ehPista, type ItemId, type ObjetivoId, type PistaId } from './aventura';
import { nomeValido } from './nome';

const CHAVE_PROGRESSO = 'presente-encantado:progresso';
const CHAVE_SOM = 'presente-encantado:som';
const VERSAO = 10;

/** Cenas em que o jogo pode ser retomado. */
export const CENAS_SALVAS = [
  'apresentacao',
  'corrida',
  'encontro',
  'um-ano-depois',
  'sala',
  'sala-pintada',
  'diretoria',
  'aula-feiticos',
  'aula-transformacao',
  'salao',
  'caminho-parede',
  'torre',
  'quarto-secreto',
  'diario',
  'duelo',
  'reconciliacao',
  'busca',
  'biblioteca',
  'confissao',
  'pocao',
  'final',
  'creditos',
] as const;
export type CenaSalva = (typeof CENAS_SALVAS)[number];

export interface Progresso {
  /** Nome da heroína, escolhido pela jogadora. */
  nome: string;
  cena: CenaSalva;
  /** Posição da fala atual dentro da cena ou, nas aulas, a parte em que ela está. */
  fala: number;
  /** Libera a cena do fantasma para o diário da Violeta. */
  prologoVisto: boolean;
  /** O que está na bolsinha. */
  itens: ItemId[];
  /** O que está no caderno de pistas. */
  pistas: PistaId[];
  /** O que a jogadora precisa fazer agora. */
  objetivo: ObjetivoId | null;
  /** Bicho escolhido na aula de transformação. */
  animal: Animal | null;
  /** Já viu o fim da história. */
  terminou: boolean;
}

const INICIO: Progresso = {
  nome: config.nomePadrao,
  cena: 'apresentacao',
  fala: 0,
  prologoVisto: false,
  itens: [],
  pistas: [],
  objetivo: null,
  animal: null,
  terminou: false,
};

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
    const progresso = { ...this.lerPartida(), ...mudancas };
    this.aberto = progresso;
    this.tentar((a) => a.setItem(CHAVE_PROGRESSO, JSON.stringify({ versao: VERSAO, ...progresso })));
  }

  apagarProgresso(): void {
    this.aberto = null;
    this.tentar((a) => a.removeItem(CHAVE_PROGRESSO));
  }

  /** O progresso, ou o começo do jogo se não há nenhum. */
  lerPartida(): Progresso {
    return this.lerProgresso() ?? INICIO;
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
  const { versao, nome, cena, fala, prologoVisto, itens, pistas, objetivo, animal, terminou } = converter(dado as Record<string, unknown>);
  if (versao !== VERSAO) return null;
  if (typeof nome !== 'string' || !nomeValido(nome)) return null;
  const cenaSalva = CENAS_SALVAS.find((c) => c === cena);
  if (cenaSalva === undefined) return null;
  if (typeof fala !== 'number' || !Number.isInteger(fala) || fala < 0) return null;
  if (typeof prologoVisto !== 'boolean') return null;
  if (!Array.isArray(itens) || !itens.every(ehItem)) return null;
  if (!Array.isArray(pistas) || !pistas.every(ehPista)) return null;
  if (objetivo !== null && !ehObjetivo(objetivo)) return null;
  if (animal !== null && !ehAnimal(animal)) return null;
  if (typeof terminou !== 'boolean') return null;
  return { nome, cena: cenaSalva, fala, prologoVisto, itens, pistas, objetivo, animal, terminou };
}

/** Traz os jogos guardados nas fases anteriores, uma versão de cada vez. */
function converter(dado: Record<string, unknown>): Record<string, unknown> {
  // A Fase 1 ainda não tinha bolsinha nem caderno.
  if (dado.versao === 2) return converter({ ...dado, versao: 3, itens: [], pistas: [], objetivo: null });
  // A Fase 2 terminava em uma cena que não existe mais: a história segue para a aula.
  if (dado.versao === 3) {
    return converter({ ...dado, versao: 4, cena: dado.cena === 'fim-capitulo-1' ? 'aula-feiticos' : dado.cena });
  }
  // A Fase 3 parava depois da aula de feitiços: a história segue para a aula de transformação.
  if (dado.versao === 4) {
    return converter({ ...dado, versao: 5, ...(dado.cena === 'fim-aula' && { cena: 'aula-transformacao', fala: 0 }) });
  }
  // Antes da escolha, todas viravam gata. Quem ainda não tinha virado pode escolher.
  if (dado.versao === 5) {
    const virou = dado.cena === 'fim-capitulo-2' || (dado.cena === 'aula-transformacao' && dado.fala !== 0);
    return converter({ ...dado, versao: 6, animal: virou ? 'gata' : null });
  }
  // A Fase 4 parava depois da aula de transformação: a história segue para o almoço com os fantasmas.
  if (dado.versao === 6) {
    return converter({ ...dado, versao: 7, ...(dado.cena === 'fim-capitulo-2' && { cena: 'salao', fala: 0 }) });
  }
  // A Fase 5 parava na frente da parede: a história segue para a subida da torre.
  if (dado.versao === 7) {
    return converter({ ...dado, versao: 8, ...(dado.cena === 'fim-capitulo-3' && { cena: 'torre', fala: 0 }) });
  }
  // A Fase 6 parava no barulho atrás da estante: a história segue para o duelo.
  if (dado.versao === 8) {
    return converter({ ...dado, versao: 9, ...(dado.cena === 'fim-capitulo-4' && { cena: 'duelo', fala: 0 }) });
  }
  // A Fase 7 parava depois das pazes: a história segue para a busca pelo Seu Bartolomeu.
  if (dado.versao === 9) {
    return { ...dado, versao: 10, terminou: false, ...(dado.cena === 'fim-capitulo-5' && { cena: 'busca', fala: 0 }) };
  }
  return dado;
}

export const salvamento = new Salvamento(() => localStorage);
