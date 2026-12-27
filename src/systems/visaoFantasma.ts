import type { CenaSalva } from './salvamento';

/** O que acontece na cena do fantasma. É igual para quem quer que esteja contando. */
export const MOMENTOS = ['atravessa', 'caderno', 'acalma', 'fantasma-sai', 'heroina-sai'] as const;
export type Momento = (typeof MOMENTOS)[number];

/** Ponto do cenário que fica no meio da tela. */
export interface Enquadramento {
  x: number;
  y: number;
  zoom: number;
}

export interface Passo {
  /** Com fala, acontece junto dela. Sem fala, a cena espera acabar e segue sozinha. */
  momento?: Momento;
  /** Identificador em `falas-encontro.json`. */
  fala?: string;
  /** A câmera desliza até aqui durante o passo. Sem ele, fica onde está. */
  enquadramento?: Enquadramento;
  /** De perto, dá para ver o rosto da Violeta mudar. */
  violeta?: 'triste';
}

/** Um jeito de contar a cena: para onde a câmera olha, o que se ouve e para onde a história vai. */
export interface Visao {
  /** Onde a câmera começa. */
  enquadramento: Enquadramento;
  passos: Passo[];
  proxima: CenaSalva;
  /** Parte em que a próxima cena começa. Sem ela, começa do início. */
  proximaParte?: number;
}

interface DadosVisao {
  enquadramento: Enquadramento;
  passos: { momento?: string; fala?: string; enquadramento?: Enquadramento; violeta?: string }[];
  proxima: string;
  proximaParte?: number;
}

/** Confere os dados do JSON e devolve com os tipos certos. */
export function lerVisao(dados: DadosVisao, falas: ReadonlySet<string>, cenas: readonly CenaSalva[]): Visao {
  const proxima = cenas.find((c) => c === dados.proxima);
  if (!proxima) throw new Error(`Cena desconhecida: "${dados.proxima}"`);
  const passos = dados.passos.map((passo): Passo => {
    const momento = MOMENTOS.find((m) => m === passo.momento);
    if (passo.momento !== undefined && !momento) throw new Error(`Momento desconhecido: "${passo.momento}"`);
    if (passo.fala !== undefined && !falas.has(passo.fala)) throw new Error(`Fala desconhecida: "${passo.fala}"`);
    if (passo.violeta !== undefined && passo.violeta !== 'triste') throw new Error(`Rosto desconhecido: "${passo.violeta}"`);
    const { fala, enquadramento, violeta } = passo;
    if (!momento && !fala && !enquadramento) throw new Error('Passo vazio');
    return { momento, fala, enquadramento, violeta };
  });
  return { enquadramento: dados.enquadramento, passos, proxima, proximaParte: dados.proximaParte };
}
