import config from '../data/config.json';

export const TAMANHO_NOME = { minimo: 2, maximo: 12 } as const;

const PROIBIDAS = /[^A-Za-zÀ-ÖØ-öø-ÿ '-]/g;

/** Limpa enquanto ela digita. O espaço no fim fica, porque pode vir outra palavra. */
export function filtrarNome(texto: string): string {
  return texto
    .normalize('NFC')
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(PROIBIDAS, '')
    .replace(/ {2,}/g, ' ')
    .trimStart()
    .slice(0, TAMANHO_NOME.maximo);
}

/** O nome que vale no jogo: o padrão se o campo está vazio, null se ainda falta letra. */
export function escolherNome(texto: string): string | null {
  const nome = filtrarNome(texto).trim();
  if (nome === '') return config.nomePadrao;
  return nomeValido(nome) ? nome : null;
}

export function nomeValido(nome: string): boolean {
  return nome.length >= TAMANHO_NOME.minimo && nome === filtrarNome(nome).trim() && /[^ '-]/.test(nome);
}
