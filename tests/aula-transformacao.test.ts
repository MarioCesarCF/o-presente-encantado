import { describe, expect, it } from 'vitest';
import dadosFalas from '../src/data/falas-aula-transformacao.json';
import metricas from '../src/data/metricas-fonte.json';
import textos from '../src/data/textos.json';
import { ANIMAIS } from '../src/systems/animais';
import { buscarFalas, medirTexto } from '../src/systems/falas';

const falaDe = buscarFalas(dadosFalas);

describe.each(ANIMAIS)('aula com %s', (animal) => {
  it('tem as falas de cada momento, ditas por quem já se transformou', () => {
    expect(falaDe(`${animal}-virou-01`).quem).toBe(animal);
    const professora = animal === 'gata' ? 'miau' : `miau-${animal}`;
    expect(falaDe(`${animal}-desafio-01`).quem).toBe(professora);
    expect(falaDe(`${animal}-chegou-01`).quem).toBe(professora);
  });

  it('o nome cabe no cartão e no botão', () => {
    const { nome, virar } = textos.bichos[animal];
    expect(medirTexto(nome, 44, 'forte')).toBeLessThanOrEqual(260);
    // O botão tem 470 de largura e o desenho ocupa o começo dele.
    expect(medirTexto(virar, 44, 'forte')).toBeLessThanOrEqual(330);
    expect([...`${nome}${virar}`].filter((letra) => !(letra in metricas.forte))).toEqual([]);
  });
});
