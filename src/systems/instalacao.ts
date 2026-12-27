export type Sistema = 'android' | 'ios' | 'computador';

/** `convite`: o navegador abre a própria janela de instalar. Os outros mostram o passo a passo. */
export type ModoInstalar = 'convite' | 'passos-android' | 'passos-ios';

export function descobrirSistema(userAgent: string, pontosDeToque: number): Sistema {
  if (/android/i.test(userAgent)) return 'android';
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'ios';
  // O iPad se apresenta como Mac, mas nenhum Mac tem tela de toque.
  if (/macintosh/i.test(userAgent) && pontosDeToque > 1) return 'ios';
  return 'computador';
}

/** Devolve `null` quando não há o que oferecer, e aí o botão fica escondido. */
export function modoDeInstalar(situacao: { instalado: boolean; temConvite: boolean; sistema: Sistema }): ModoInstalar | null {
  if (situacao.instalado) return null;
  if (situacao.temConvite) return 'convite';
  if (situacao.sistema === 'android') return 'passos-android';
  if (situacao.sistema === 'ios') return 'passos-ios';
  return null;
}
