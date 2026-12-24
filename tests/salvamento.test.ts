import { describe, expect, it } from 'vitest';
import { type Armazem, Salvamento } from '../src/systems/salvamento';

const CHAVE = 'presente-encantado:progresso';

function memoria(inicial: Record<string, string> = {}) {
  const dados = new Map(Object.entries(inicial));
  const armazem: Armazem = {
    getItem: (c) => dados.get(c) ?? null,
    setItem: (c, v) => void dados.set(c, v),
    removeItem: (c) => void dados.delete(c),
  };
  return { dados, salvamento: new Salvamento(() => armazem) };
}

describe('progresso', () => {
  it('começa vazio', () => {
    expect(memoria().salvamento.lerProgresso()).toBeNull();
  });

  it('lembra onde parou', () => {
    const { salvamento } = memoria();
    salvamento.gravarProgresso({ cena: 'dialogo-teste', fala: 3 });
    expect(salvamento.lerProgresso()).toEqual({ cena: 'dialogo-teste', fala: 3 });
  });

  it('grava a versão do formato', () => {
    const { dados, salvamento } = memoria();
    salvamento.gravarProgresso({ cena: 'dialogo-teste', fala: 0 });
    expect(JSON.parse(dados.get(CHAVE)!)).toMatchObject({ versao: 1 });
  });

  it('apaga', () => {
    const { salvamento } = memoria();
    salvamento.gravarProgresso({ cena: 'dialogo-teste', fala: 3 });
    salvamento.apagarProgresso();
    expect(salvamento.lerProgresso()).toBeNull();
  });

  it.each([
    ['texto cortado', '{"versao":1,"cena":'],
    ['nulo', 'null'],
    ['lista', '[]'],
    ['sem versão', '{"cena":"dialogo-teste","fala":1}'],
    ['versão futura', '{"versao":99,"cena":"dialogo-teste","fala":1}'],
    ['cena que não existe', '{"versao":1,"cena":"lua","fala":1}'],
    ['fala negativa', '{"versao":1,"cena":"dialogo-teste","fala":-1}'],
    ['fala quebrada', '{"versao":1,"cena":"dialogo-teste","fala":1.5}'],
    ['fala em texto', '{"versao":1,"cena":"dialogo-teste","fala":"1"}'],
  ])('ignora salvamento inválido: %s', (_nome, texto) => {
    expect(memoria({ [CHAVE]: texto }).salvamento.lerProgresso()).toBeNull();
  });
});

describe('som', () => {
  it('começa ligado, lembra a escolha e não se apaga com o progresso', () => {
    const { salvamento } = memoria();
    expect(salvamento.lerSomLigado()).toBe(true);
    salvamento.gravarSomLigado(false);
    salvamento.apagarProgresso();
    expect(salvamento.lerSomLigado()).toBe(false);
    salvamento.gravarSomLigado(true);
    expect(salvamento.lerSomLigado()).toBe(true);
  });
});

it('não trava quando o navegador bloqueia o armazenamento', () => {
  const salvamento = new Salvamento(() => {
    throw new Error('bloqueado');
  });
  expect(() => salvamento.gravarProgresso({ cena: 'dialogo-teste', fala: 1 })).not.toThrow();
  expect(() => salvamento.apagarProgresso()).not.toThrow();
  expect(() => salvamento.gravarSomLigado(false)).not.toThrow();
  expect(salvamento.lerProgresso()).toBeNull();
  expect(salvamento.lerSomLigado()).toBe(true);
});
