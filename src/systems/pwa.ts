import { registerSW } from 'virtual:pwa-register';

let atualizacaoPronta = false;
let avisarAtualizacao: (() => void) | null = null;

const aplicar = registerSW({
  onNeedRefresh() {
    atualizacaoPronta = true;
    avisarAtualizacao?.();
  },
});

/**
 * Aplica versões novas só enquanto a tela de título está aberta, para nunca recarregar no meio
 * do jogo. Devolve a função que encerra esse período.
 */
export function permitirAtualizacao(): () => void {
  avisarAtualizacao = () => void aplicar(true);
  if (atualizacaoPronta) avisarAtualizacao();
  return () => {
    avisarAtualizacao = null;
  };
}

/** Chama quando todos os arquivos já estão guardados no aparelho. */
export async function quandoProntoOffline(aviso: () => void): Promise<void> {
  // `ready` só resolve com o service worker ativo, e ele só ativa depois de guardar tudo.
  if (!('serviceWorker' in navigator)) return;
  await navigator.serviceWorker.ready;
  aviso();
}
