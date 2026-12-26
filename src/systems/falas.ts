import metricas from '../data/metricas-fonte.json';
import personagens from '../data/personagens.json';

export type Personagem = keyof typeof personagens;

/** Rostos da heroína. Sem expressão na fala, ela sorri. */
export const EXPRESSOES = ['surpresa', 'preocupada', 'triste', 'decidida'] as const;
export type Expressao = (typeof EXPRESSOES)[number];

export interface Fala {
  id: string;
  quem: Personagem;
  texto: string;
  /** Imagem que aparece junto com a fala. */
  desenho?: string;
  /** Como a heroína está durante a fala, mesmo quando outra pessoa fala. */
  expressao?: Expressao;
}

/** Medidas da caixa de fala, na base de 1280 × 720. */
export const MEDIDAS_FALA = {
  tamanhoTexto: 38,
  tamanhoNome: 32,
  larguraTexto: 890,
  larguraNome: 420,
  maximoLinhas: 2,
} as const;

/** Confere os dados do JSON e devolve com os tipos certos. */
export function lerFalas(
  dados: { id: string; quem: string; texto: string; desenho?: string; expressao?: string }[],
): Fala[] {
  return dados.map(({ id, quem, texto, desenho, expressao: nome }) => {
    if (!(quem in personagens)) throw new Error(`Fala ${id}: personagem desconhecido "${quem}"`);
    const expressao = EXPRESSOES.find((e) => e === nome);
    if (nome !== undefined && !expressao) throw new Error(`Fala ${id}: expressão desconhecida "${nome}"`);
    return { id, quem: quem as Personagem, texto, desenho, expressao };
  });
}

/** Busca de falas pelo identificador. Um identificador errado aparece na hora, não some em silêncio. */
export function buscarFalas(dados: Parameters<typeof lerFalas>[0]): (id: string) => Fala {
  const falas = new Map(lerFalas(dados).map((f) => [f.id, f]));
  return (id) => {
    const fala = falas.get(id);
    if (!fala) throw new Error(`Fala desconhecida: "${id}"`);
    return fala;
  };
}

export function aplicarNome(texto: string, heroina: string): string {
  return texto.replaceAll('{heroina}', () => heroina);
}

/**
 * Largura do texto pela tabela de medidas da fonte. O jogo e os testes usam a mesma conta,
 * então uma fala que cabe no teste também cabe na tela.
 */
export function medirTexto(texto: string, tamanho: number, peso: keyof typeof metricas): number {
  const larguras: Record<string, number> = metricas[peso];
  let total = 0;
  for (const letra of texto) total += larguras[letra] ?? 1000;
  return (total * tamanho) / 1000;
}

export function quebrarLinhas(texto: string, largura: number, medir: (trecho: string) => number): string[] {
  const linhas: string[] = [];
  let atual = '';
  for (const palavra of texto.split(' ')) {
    const tentativa = atual === '' ? palavra : `${atual} ${palavra}`;
    if (atual !== '' && medir(tentativa) > largura) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = tentativa;
    }
  }
  linhas.push(atual);
  return linhas;
}

export function linhasDaFala(fala: Fala, heroina: string): string[] {
  const { larguraTexto, tamanhoTexto } = MEDIDAS_FALA;
  return quebrarLinhas(aplicarNome(fala.texto, heroina), larguraTexto, (t) => medirTexto(t, tamanhoTexto, 'normal'));
}

export function nomeDe(quem: Personagem, heroina: string): string {
  return aplicarNome(personagens[quem].nome, heroina);
}

export function retratoDe({ quem, expressao }: Fala): string {
  const { retrato } = personagens[quem];
  return quem === 'heroina' && expressao ? `${retrato}-${expressao}` : retrato;
}

/** Imagem da heroína de pé, com o rosto da fala. */
export function heroinaDePe(expressao?: Expressao): string {
  return `heroina-${expressao ?? 'parada'}`;
}
