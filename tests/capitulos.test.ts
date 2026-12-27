import { describe, expect, it } from 'vitest';
import ajustes from '../src/data/ajustes.json';
import creditos from '../src/data/creditos.json';
import metricas from '../src/data/metricas-fonte.json';
import textos from '../src/data/textos.json';
import { CAPITULOS } from '../src/systems/capitulos';
import { aplicarNome, medirTexto, quebrarLinhas } from '../src/systems/falas';
import { Salvamento } from '../src/systems/salvamento';

const imagens = Object.keys(import.meta.glob('../public/assets/imagens/*.svg'));

describe('capítulos', () => {
  it('vão do prólogo ao capítulo 6, cada um em uma cena', () => {
    expect(CAPITULOS.map((c) => c.numero)).toEqual(['Prólogo', ...[1, 2, 3, 4, 5, 6].map((n) => `Capítulo ${n}`)]);
    expect(new Set(CAPITULOS.map((c) => c.comeco.cena)).size).toBe(CAPITULOS.length);
  });

  it.each(CAPITULOS)('$numero tem desenho e nome que cabe no cartão', ({ numero, nome, imagem }) => {
    expect(imagens).toContain(`../public/assets/imagens/${imagem}.svg`);
    expect(medirTexto(numero, 28, 'normal')).toBeLessThanOrEqual(250);
    expect(medirTexto(nome, 32, 'forte')).toBeLessThanOrEqual(250);
  });

  it('a bolsinha e o caderno só crescem de um capítulo para o outro', () => {
    CAPITULOS.slice(1).forEach(({ comeco }, i) => {
      const antes = CAPITULOS[i]!.comeco;
      expect(comeco.itens).toEqual(expect.arrayContaining(antes.itens));
      expect(comeco.pistas.slice(0, antes.pistas.length)).toEqual(antes.pistas);
    });
  });

  it.each(CAPITULOS)('escolher $numero guarda uma partida válida, com o nome, o bicho e o fim já visto', ({ comeco }) => {
    const guardado = new Map<string, string>();
    const armazem = {
      getItem: (chave: string) => guardado.get(chave) ?? null,
      setItem: (chave: string, valor: string) => void guardado.set(chave, valor),
      removeItem: (chave: string) => void guardado.delete(chave),
    };
    const antes = new Salvamento(() => armazem);
    antes.comecar('Zoé');
    antes.gravarProgresso({ cena: 'creditos', fala: 1, animal: 'coruja', terminou: true, itens: ['bilhete', 'leque'], pistas: ['letra-igual'] });
    antes.gravarProgresso(comeco);
    // Outra leitura do mesmo aparelho, como ao fechar e abrir o jogo.
    expect(new Salvamento(() => armazem).lerProgresso()).toMatchObject({ ...comeco, nome: 'Zoé', animal: 'coruja', terminou: true });
  });
});

describe('créditos', () => {
  const { letras, dedicatoria } = ajustes.creditos;

  it.each(['W', 'm', 'Æ'])('cabem na tela com 12 letras %s no nome', (letra) => {
    const nome = letra.repeat(12);
    for (const { titulo, linhas } of creditos.rolagem) {
      expect(medirTexto(aplicarNome(titulo, nome), letras.titulo, 'forte')).toBeLessThanOrEqual(1200);
      for (const linha of linhas) expect(medirTexto(aplicarNome(linha, nome), letras.linha, 'normal')).toBeLessThanOrEqual(1200);
    }
  });

  it('a dedicatória cabe em 2 linhas', () => {
    const linhas = quebrarLinhas(creditos.dedicatoria, dedicatoria.largura, (t) => medirTexto(t, dedicatoria.tamanho, 'normal'));
    expect(linhas.length).toBeLessThanOrEqual(2);
  });

  it('só usam letras que a fonte tem', () => {
    const tudo = [creditos.dedicatoria, textos.fim, ...creditos.rolagem.flatMap(({ titulo, linhas }) => [titulo, ...linhas])];
    const letrasUsadas = [...aplicarNome(tudo.join(''), '')];
    expect(letrasUsadas.filter((letra) => !(letra in metricas.normal))).toEqual([]);
  });
});
