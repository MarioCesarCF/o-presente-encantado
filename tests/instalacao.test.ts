import { describe, expect, it } from 'vitest';
import metricas from '../src/data/metricas-fonte.json';
import textos from '../src/data/textos.json';
import { descobrirSistema, modoDeInstalar } from '../src/systems/instalacao';

const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36';

describe('sistema do aparelho', () => {
  it.each([
    ['celular Android', ANDROID, 5, 'android'],
    ['iPhone', IPHONE, 5, 'ios'],
    ['iPad, que se apresenta como Mac', MAC, 5, 'ios'],
    ['Mac', MAC, 0, 'computador'],
    ['Windows com tela de toque', WINDOWS, 10, 'computador'],
  ] as const)('%s', (_, userAgent, toques, esperado) => {
    expect(descobrirSistema(userAgent, toques)).toBe(esperado);
  });
});

describe('jeito de instalar', () => {
  it('não oferece nada dentro do jogo instalado', () => {
    for (const sistema of ['android', 'ios', 'computador'] as const) {
      expect(modoDeInstalar({ instalado: true, temConvite: true, sistema })).toBeNull();
    }
  });

  it('usa o convite do navegador quando ele existe', () => {
    expect(modoDeInstalar({ instalado: false, temConvite: true, sistema: 'android' })).toBe('convite');
    expect(modoDeInstalar({ instalado: false, temConvite: true, sistema: 'computador' })).toBe('convite');
  });

  it('sem convite, ensina no celular e se esconde no computador', () => {
    expect(modoDeInstalar({ instalado: false, temConvite: false, sistema: 'android' })).toBe('passos-android');
    expect(modoDeInstalar({ instalado: false, temConvite: false, sistema: 'ios' })).toBe('passos-ios');
    expect(modoDeInstalar({ instalado: false, temConvite: false, sistema: 'computador' })).toBeNull();
  });
});

it('os textos do passo a passo só usam letras que a fonte tem', () => {
  const { titulo, passosAndroid, passosIos } = textos.instalacao;
  const letras = [titulo, ...[...passosAndroid, ...passosIos].map(({ texto }) => texto)].join('').replaceAll('\n', '');
  expect([...letras].filter((letra) => !(letra in metricas.normal))).toEqual([]);
});
