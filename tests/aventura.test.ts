import { describe, expect, it } from 'vitest';
import dados from '../src/data/aventura.json';
import metricas from '../src/data/metricas-fonte.json';
import { ehItem, type ItemId, juntar, linhasDoItem, MEDIDAS_AVENTURA } from '../src/systems/aventura';
import { medirTexto } from '../src/systems/falas';

const itens = Object.keys(dados.itens) as ItemId[];
const { objetivo, pista, item } = MEDIDAS_AVENTURA;

describe('bolsinha e caderno', () => {
  it('não guarda nada repetido', () => {
    expect(juntar(juntar<string>([], 'a'), 'a')).toEqual(['a']);
    expect(juntar(['a'], 'b')).toEqual(['a', 'b']);
  });

  it('não confunde item com nome interno do JavaScript', () => {
    expect(ehItem('bilhete')).toBe(true);
    expect(ehItem('toString')).toBe(false);
  });

  it.each(Object.values(dados.objetivos))('objetivo em uma linha: %s', (texto) => {
    expect(medirTexto(texto, objetivo.tamanho, 'normal')).toBeLessThanOrEqual(objetivo.largura);
  });

  it.each(Object.values(dados.pistas).map((p) => p.texto))('pista em uma linha: %s', (texto) => {
    expect(medirTexto(texto, pista.tamanho, 'normal')).toBeLessThanOrEqual(pista.largura);
  });

  it.each(itens)('o texto de "%s" cabe com nomes de 12 letras largas', (id) => {
    for (const letra of ['W', 'm', 'Æ']) {
      const linhas = linhasDoItem(id, letra.repeat(12));
      expect(linhas.length).toBeLessThanOrEqual(item.maximoLinhas);
      for (const linha of linhas) expect(medirTexto(linha, item.tamanho, 'normal')).toBeLessThanOrEqual(item.largura);
    }
  });

  it('só usa letras que a fonte tem', () => {
    const textos = [
      ...Object.values(dados.objetivos),
      ...Object.values(dados.pistas).map((p) => p.texto),
      ...Object.values(dados.itens).map((i) => i.texto.replace('{heroina}', '')),
    ].join('');
    expect([...textos].filter((letra) => !(letra in metricas.normal))).toEqual([]);
  });
});
