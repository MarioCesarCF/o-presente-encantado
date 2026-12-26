import { describe, expect, it } from 'vitest';
import config from '../src/data/config.json';
import { escolherNome, filtrarNome, nomeValido } from '../src/systems/nome';

describe('nome digitado', () => {
  it.each(['Zoé', 'Conceição', 'Ana Júlia', 'Anna-Lú', "D'Ávila", 'Íris', 'Günther'])('aceita %s', (nome) => {
    expect(escolherNome(nome)).toBe(nome);
  });

  it.each([
    ['  Ana   Clara  ', 'Ana Clara'],
    ['Bia123!', 'Bia'],
    ['Lu 🦄 Mar', 'Lu Mar'],
    ['D’Ávila', "D'Ávila"],
    ['Zoe\u0301', 'Zoé'],
    ['Maria Fernanda', 'Maria Fernan'],
    ['Maria Clara Souza', 'Maria Clara'],
  ])('arruma "%s"', (digitado, nome) => {
    expect(escolherNome(digitado)).toBe(nome);
  });

  it('usa o nome padrão quando está vazio', () => {
    expect(escolherNome('')).toBe(config.nomePadrao);
    expect(escolherNome('   ')).toBe(config.nomePadrao);
    expect(nomeValido(config.nomePadrao)).toBe(true);
  });

  it('espera mais letras quando é curto demais', () => {
    expect(escolherNome('A')).toBeNull();
    expect(escolherNome('--')).toBeNull();
  });

  it('deixa o espaço do fim enquanto ela digita', () => {
    expect(filtrarNome('Ana ')).toBe('Ana ');
  });
});
