import { registerSW } from 'virtual:pwa-register';
import { descobrirSistema, modoDeInstalar, type ModoInstalar } from './instalacao';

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

/** Evento do Chrome e do Edge, que ainda não está nos tipos do TypeScript. */
interface ConviteInstalar extends Event {
  prompt(): Promise<unknown>;
}

let convite: ConviteInstalar | null = null;
let acabouDeInstalar = false;
let avisarInstalacao: (() => void) | null = null;

// O convite pode chegar antes da tela de título, por isso é guardado desde o começo.
window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault();
  convite = evento as ConviteInstalar;
  avisarInstalacao?.();
});
window.addEventListener('appinstalled', () => {
  convite = null;
  acabouDeInstalar = true;
  avisarInstalacao?.();
});

function abertoPeloIcone(): boolean {
  // O Safari antigo só conta pelo `navigator.standalone`.
  const { standalone } = navigator as Navigator & { standalone?: boolean };
  return standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
}

/** Como instalar neste aparelho agora, ou `null` se não há o que oferecer. */
export function comoInstalar(): ModoInstalar | null {
  return modoDeInstalar({
    instalado: acabouDeInstalar || abertoPeloIcone(),
    temConvite: convite !== null,
    sistema: descobrirSistema(navigator.userAgent, navigator.maxTouchPoints),
  });
}

/** Abre a janela de instalar do navegador. Cada convite só vale uma vez. */
export function abrirConvite(): void {
  const atual = convite;
  convite = null;
  atual?.prompt().catch(() => undefined); // recusado pelo navegador: sobra o passo a passo
  avisarInstalacao?.();
}

/** Avisa quando a resposta de `comoInstalar` pode ter mudado. Devolve a função que para de avisar. */
export function acompanharInstalacao(aviso: () => void): () => void {
  avisarInstalacao = aviso;
  return () => {
    avisarInstalacao = null;
  };
}
