import type { CenaSalva } from './salvamento';

/** O que acontece na cena do fantasma. É igual para quem quer que esteja contando. */
export const MOMENTOS = ['atravessa', 'caderno', 'acalma', 'fantasma-sai', 'heroina-sai'] as const;
export type Momento = (typeof MOMENTOS)[number];

export interface Passo {
  /** Com fala, acontece junto dela. Sem fala, a cena espera acabar e segue sozinha. */
  momento?: Momento;
  /** Identificador em `falas-encontro.json`. */
  fala?: string;
}

/** Um jeito de contar a cena: para onde a câmera olha, o que se ouve e para onde a história vai. */
export interface Visao {
  /** Ponto do cenário que fica no meio da tela. */
  enquadramento: { x: number; y: number; zoom: number };
  passos: Passo[];
  proxima: CenaSalva;
}

interface DadosVisao {
  enquadramento: Visao['enquadramento'];
  passos: { momento?: string; fala?: string }[];
  proxima: string;
}

/** Confere os dados do JSON e devolve com os tipos certos. */
export function lerVisao(dados: DadosVisao, falas: ReadonlySet<string>, cenas: readonly CenaSalva[]): Visao {
  const proxima = cenas.find((c) => c === dados.proxima);
  if (!proxima) throw new Error(`Cena desconhecida: "${dados.proxima}"`);
  const passos = dados.passos.map((passo): Passo => {
    const momento = MOMENTOS.find((m) => m === passo.momento);
    if (passo.momento !== undefined && !momento) throw new Error(`Momento desconhecido: "${passo.momento}"`);
    if (passo.fala !== undefined && !falas.has(passo.fala)) throw new Error(`Fala desconhecida: "${passo.fala}"`);
    if (!momento && !passo.fala) throw new Error('Passo sem momento e sem fala');
    return { momento, fala: passo.fala };
  });
  return { enquadramento: dados.enquadramento, passos, proxima };
}
