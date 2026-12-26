import { describe, expect, it } from 'vitest';
import config from '../src/data/config.json';
import metricas from '../src/data/metricas-fonte.json';
import personagens from '../src/data/personagens.json';
import {
  aplicarNome,
  lerFalas,
  linhasDaFala,
  MEDIDAS_FALA,
  medirTexto,
  nomeDe,
  type Personagem,
  quebrarLinhas,
} from '../src/systems/falas';
import { filtrarNome, TAMANHO_NOME } from '../src/systems/nome';

// Nesta fonte, o "m" e o "Æ" são um pouco mais largos que o "W".
const NOMES_LARGOS = ['W', 'm', 'Æ'].map((letra) => letra.repeat(TAMANHO_NOME.maximo));

// Todo arquivo src/data/falas-*.json entra no teste sozinho.
const arquivos = import.meta.glob<{ id: string; quem: string; texto: string }[]>('../src/data/falas-*.json', {
  eager: true,
  import: 'default',
});
const falas = Object.values(arquivos).flatMap(lerFalas);

describe('nome da heroína', () => {
  it('troca todas as ocorrências', () => {
    expect(aplicarNome('{heroina}! Ei, {heroina}!', 'Zoé')).toBe('Zoé! Ei, Zoé!');
  });

  it('não interpreta símbolos do nome', () => {
    expect(aplicarNome('Oi, {heroina}', "$&'")).toBe("Oi, $&'");
  });
});

describe('quebra de linhas', () => {
  const medir = (t: string) => t.length;

  it('quebra entre palavras', () => {
    expect(quebrarLinhas('um dois tres', 7, medir)).toEqual(['um dois', 'tres']);
  });

  it('não cria linha vazia quando a primeira palavra é larga demais', () => {
    expect(quebrarLinhas('enormissima oi', 5, medir)).toEqual(['enormissima', 'oi']);
  });
});

describe('falas do jogo', () => {
  it('encontra os arquivos de falas e não repete identificador', () => {
    expect(falas.length).toBeGreaterThan(0);
    expect(new Set(falas.map((f) => f.id)).size).toBe(falas.length);
  });

  it('nenhuma letra permitida no nome é mais larga que as do teste', () => {
    for (const peso of ['normal', 'forte'] as const) {
      const permitidas = Object.entries(metricas[peso]).filter(([letra]) => filtrarNome(`a${letra}`).length === 2);
      const maior = Math.max(...permitidas.map(([, largura]) => largura));
      expect(maior).toBeLessThanOrEqual(Math.max(metricas[peso].W, metricas[peso].m, metricas[peso]['Æ']));
    }
  });

  describe.each([...NOMES_LARGOS, 'Conceição'])('com o nome %s', (nome) => {
    it.each(falas)('$id cabe em 2 linhas', (fala) => {
      const linhas = linhasDaFala(fala, nome);
      expect(linhas.length).toBeLessThanOrEqual(MEDIDAS_FALA.maximoLinhas);
      for (const linha of linhas) {
        expect(medirTexto(linha, MEDIDAS_FALA.tamanhoTexto, 'normal')).toBeLessThanOrEqual(MEDIDAS_FALA.larguraTexto);
      }
    });
  });

  it.each(falas)('$id só usa letras que a fonte tem e nunca o nome direto', (fala) => {
    const texto = aplicarNome(fala.texto, '');
    expect([...texto].filter((letra) => !(letra in metricas.normal))).toEqual([]);
    expect(texto).not.toMatch(/[{}]/);
    expect(texto).not.toContain(config.nomePadrao);
  });

  it.each(Object.keys(personagens) as Personagem[])('o nome de %s cabe na etiqueta', (quem) => {
    for (const nome of NOMES_LARGOS) {
      const largura = medirTexto(nomeDe(quem, nome), MEDIDAS_FALA.tamanhoNome, 'forte');
      expect(largura).toBeLessThanOrEqual(MEDIDAS_FALA.larguraNome);
    }
  });

  it('recusa personagem desconhecido', () => {
    expect(() => lerFalas([{ id: 'x', quem: 'ninguem', texto: 'Oi' }])).toThrow(/ninguem/);
    expect(() => lerFalas([{ id: 'x', quem: 'heroina', texto: 'Oi', expressao: 'zangada' }])).toThrow(/zangada/);
  });
});
