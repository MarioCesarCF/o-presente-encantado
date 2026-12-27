import { describe, expect, it } from 'vitest';
import { type Armazem, Salvamento } from '../src/systems/salvamento';

const CHAVE = 'presente-encantado:progresso';
const VAZIO = { itens: [], pistas: [], objetivo: null, animal: null, terminou: false };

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

  it('lembra o nome e onde parou depois de fechar o jogo', () => {
    const { dados, salvamento } = memoria();
    salvamento.comecar('Zoé');
    salvamento.gravarProgresso({ cena: 'encontro', fala: 3 });
    const reaberto = memoria(Object.fromEntries(dados)).salvamento;
    expect(reaberto.lerProgresso()).toEqual({ nome: 'Zoé', cena: 'encontro', fala: 3, prologoVisto: false, ...VAZIO });
    expect(reaberto.lerPartida().nome).toBe('Zoé');
  });

  it('mantém a marca do prólogo ao avançar e a limpa em um jogo novo', () => {
    const { salvamento } = memoria();
    salvamento.comecar('Zoé');
    salvamento.gravarProgresso({ cena: 'um-ano-depois', fala: 0, prologoVisto: true });
    salvamento.gravarProgresso({ fala: 1 });
    expect(salvamento.lerProgresso()?.prologoVisto).toBe(true);
    salvamento.comecar('Bia');
    expect(salvamento.lerProgresso()).toEqual({ nome: 'Bia', cena: 'apresentacao', fala: 0, prologoVisto: false, ...VAZIO });
  });

  it('grava a versão do formato', () => {
    const { dados, salvamento } = memoria();
    salvamento.comecar('Zoé');
    expect(JSON.parse(dados.get(CHAVE)!)).toMatchObject({ versao: 10 });
  });

  it('converte o jogo guardado na Fase 1 sem perder nada', () => {
    const antigo = { nome: 'Zoé', cena: 'um-ano-depois', fala: 0, prologoVisto: true };
    const { salvamento } = memoria({ [CHAVE]: JSON.stringify({ versao: 2, ...antigo }) });
    expect(salvamento.lerProgresso()).toEqual({ ...antigo, ...VAZIO });
  });

  it('leva quem terminou a Fase 2 para a aula, com a bolsinha e as pistas', () => {
    const antigo = { nome: 'Zoé', fala: 0, prologoVisto: true, itens: ['bilhete'], pistas: ['tinta-roxa'], objetivo: 'descobrir-culpado' };
    const ler = (cena: string) =>
      memoria({ [CHAVE]: JSON.stringify({ versao: 3, cena, ...antigo }) }).salvamento.lerProgresso();
    expect(ler('fim-capitulo-1')).toEqual({ ...antigo, terminou: false, animal: null, cena: 'aula-feiticos' });
    expect(ler('diretoria')).toEqual({ ...antigo, terminou: false, animal: null, cena: 'diretoria' });
  });

  it('leva quem terminou a Fase 3 para a aula de transformação sem perder nada', () => {
    const antigo = { nome: 'Zoé', fala: 0, prologoVisto: true, itens: ['bilhete', 'leque'], pistas: ['tinta-roxa', 'magia-antiga'], objetivo: 'descobrir-culpado' };
    const ler = (cena: string, fala = 0) =>
      memoria({ [CHAVE]: JSON.stringify({ versao: 4, ...antigo, cena, fala }) }).salvamento.lerProgresso();
    expect(ler('fim-aula')).toEqual({ ...antigo, terminou: false, animal: null, cena: 'aula-transformacao' });
    expect(ler('aula-feiticos', 2)).toEqual({ ...antigo, terminou: false, animal: null, cena: 'aula-feiticos', fala: 2 });
  });

  it('leva quem parou na frente da parede para a torre, com o mesmo bicho', () => {
    const antigo = { nome: 'Zoé', prologoVisto: true, itens: ['bilhete', 'leque'], pistas: ['aluna-escondida'], objetivo: 'passar-parede', animal: 'coruja' };
    const ler = (cena: string, fala: number) =>
      memoria({ [CHAVE]: JSON.stringify({ versao: 7, ...antigo, cena, fala }) }).salvamento.lerProgresso();
    expect(ler('fim-capitulo-3', 0)).toEqual({ ...antigo, terminou: false, cena: 'torre', fala: 0 });
    expect(ler('caminho-parede', 2)).toEqual({ ...antigo, terminou: false, cena: 'caminho-parede', fala: 2 });
  });

  it('leva quem parou no barulho atrás da estante para o duelo', () => {
    const antigo = { nome: 'Zoé', prologoVisto: true, itens: ['bilhete', 'leque'], pistas: ['letra-igual'], objetivo: 'pedir-desculpas', animal: 'peixe' };
    const ler = (cena: string, fala: number) =>
      memoria({ [CHAVE]: JSON.stringify({ versao: 8, ...antigo, cena, fala }) }).salvamento.lerProgresso();
    expect(ler('fim-capitulo-4', 0)).toEqual({ ...antigo, terminou: false, cena: 'duelo', fala: 0 });
    expect(ler('quarto-secreto', 2)).toEqual({ ...antigo, terminou: false, cena: 'quarto-secreto', fala: 2 });
  });

  it('leva quem fez as pazes com a Violeta para a busca', () => {
    const antigo = { nome: 'Zoé', prologoVisto: true, itens: ['bilhete', 'leque'], pistas: ['letra-igual'], objetivo: 'buscar-bartolomeu', animal: 'gata' };
    const ler = (cena: string, fala: number) =>
      memoria({ [CHAVE]: JSON.stringify({ versao: 9, ...antigo, cena, fala }) }).salvamento.lerProgresso();
    expect(ler('fim-capitulo-5', 0)).toEqual({ ...antigo, terminou: false, cena: 'busca', fala: 0 });
    expect(ler('duelo', 2)).toEqual({ ...antigo, terminou: false, cena: 'duelo', fala: 2 });
  });

  it('quem já tinha virado gata continua gata, e quem não tinha pode escolher', () => {
    const antigo = { nome: 'Zoé', prologoVisto: true, itens: ['leque'], pistas: [], objetivo: null };
    const ler = (cena: string, fala: number) =>
      memoria({ [CHAVE]: JSON.stringify({ versao: 5, ...antigo, cena, fala }) }).salvamento.lerProgresso();
    expect(ler('fim-capitulo-2', 0)).toEqual({ ...antigo, terminou: false, cena: 'salao', fala: 0, animal: 'gata' });
    expect(ler('aula-transformacao', 3)).toEqual({ ...antigo, terminou: false, cena: 'aula-transformacao', fala: 3, animal: 'gata' });
    expect(ler('aula-transformacao', 0)).toMatchObject({ animal: null });
    expect(ler('aula-feiticos', 2)).toMatchObject({ animal: null });
  });

  it('leva quem terminou a Fase 4 para o salão com o bicho escolhido', () => {
    const antigo = { nome: 'Zoé', prologoVisto: true, itens: ['bilhete', 'leque'], pistas: ['fantasmas-antigos'], objetivo: 'falar-fantasmas', animal: 'coruja' };
    const ler = (cena: string, fala: number) =>
      memoria({ [CHAVE]: JSON.stringify({ versao: 6, ...antigo, cena, fala }) }).salvamento.lerProgresso();
    expect(ler('fim-capitulo-2', 0)).toEqual({ ...antigo, terminou: false, cena: 'salao', fala: 0 });
    expect(ler('aula-transformacao', 3)).toEqual({ ...antigo, terminou: false, cena: 'aula-transformacao', fala: 3 });
  });

  it('lembra o bicho escolhido e o limpa em um jogo novo', () => {
    const { dados, salvamento } = memoria();
    salvamento.comecar('Zoé');
    salvamento.gravarProgresso({ animal: 'coruja' });
    salvamento.gravarProgresso({ cena: 'salao' });
    expect(memoria(Object.fromEntries(dados)).salvamento.lerPartida().animal).toBe('coruja');
    salvamento.comecar('Bia');
    expect(salvamento.lerPartida().animal).toBeNull();
  });

  it('lembra a bolsinha, as pistas e o objetivo', () => {
    const { dados, salvamento } = memoria();
    salvamento.comecar('Zoé');
    const guardado = { itens: ['bilhete' as const], pistas: ['tinta-roxa' as const], objetivo: 'mostrar-bilhete' as const };
    salvamento.gravarProgresso(guardado);
    salvamento.gravarProgresso({ cena: 'diretoria' });
    expect(memoria(Object.fromEntries(dados)).salvamento.lerProgresso()).toMatchObject(guardado);
  });

  it('apaga', () => {
    const { salvamento } = memoria();
    salvamento.comecar('Zoé');
    salvamento.apagarProgresso();
    expect(salvamento.lerProgresso()).toBeNull();
  });

  const certo = { versao: 10, nome: 'Zoé', cena: 'corrida', fala: 0, prologoVisto: false, ...VAZIO };
  const com = (mudanca: object) => JSON.stringify({ ...certo, ...mudanca });

  it('aceita o modelo usado nos casos inválidos', () => {
    expect(memoria({ [CHAVE]: com({}) }).salvamento.lerProgresso()).not.toBeNull();
  });

  it.each([
    ['texto cortado', '{"versao":3,"cena":'],
    ['nulo', 'null'],
    ['lista', '[]'],
    ['sem versão', com({ versao: undefined })],
    ['versão da Fase 0', '{"versao":1,"cena":"dialogo-teste","fala":1}'],
    ['versão futura', com({ versao: 99 })],
    ['cena que não existe', com({ cena: 'lua' })],
    ['cena antiga em versão nova', com({ cena: 'fim-aula' })],
    ['fim do capítulo 2 em versão nova', com({ cena: 'fim-capitulo-2' })],
    ['fim do capítulo 3 em versão nova', com({ cena: 'fim-capitulo-3' })],
    ['fim do capítulo 5 em versão nova', com({ cena: 'fim-capitulo-5' })],
    ['sem a marca do fim', com({ terminou: undefined })],
    ['fala negativa', com({ fala: -1 })],
    ['fala quebrada', com({ fala: 1.5 })],
    ['fala em texto', com({ fala: '1' })],
    ['sem nome', com({ nome: undefined })],
    ['nome curto', com({ nome: 'Z' })],
    ['nome comprido', com({ nome: 'Z'.repeat(13) })],
    ['nome com símbolo', com({ nome: '<b>Zoé' })],
    ['item que não existe', com({ itens: ['espada'] })],
    ['itens fora de lista', com({ itens: 'bilhete' })],
    ['pista que não existe', com({ pistas: ['toString'] })],
    ['animal que não existe', com({ animal: 'dragao' })],
    ['sem animal', com({ animal: undefined })],
    ['objetivo que não existe', com({ objetivo: 'voar' })],
    ['versão 2 estragada', '{"versao":2,"nome":"Z","cena":"corrida","fala":0,"prologoVisto":true}'],
    ['marca do prólogo em texto', com({ prologoVisto: 'sim' })],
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

it('não trava quando o navegador bloqueia o armazenamento, e o nome vale até fechar', () => {
  const salvamento = new Salvamento(() => {
    throw new Error('bloqueado');
  });
  expect(salvamento.lerProgresso()).toBeNull();
  expect(() => salvamento.comecar('Zoé')).not.toThrow();
  expect(() => salvamento.gravarSomLigado(false)).not.toThrow();
  expect(salvamento.lerPartida().nome).toBe('Zoé');
  expect(() => salvamento.apagarProgresso()).not.toThrow();
  expect(salvamento.lerSomLigado()).toBe(true);
});
