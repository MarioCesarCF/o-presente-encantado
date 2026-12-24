import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import { salvamento } from './salvamento';

// Guardado aqui porque `sound.mute` demora a refletir a mudança: ele lê o valor do Web Audio.
let ligado = true;

export function aplicarSomSalvo(jogo: Phaser.Game): void {
  ligado = salvamento.lerSomLigado();
  jogo.sound.mute = !ligado;
}

export function somLigado(): boolean {
  return ligado;
}

export function alternarSom(jogo: Phaser.Game): void {
  ligado = !ligado;
  jogo.sound.mute = !ligado;
  salvamento.gravarSomLigado(ligado);
}

/** Sininho feito em código. Passa pelo volume do Phaser, então respeita o botão de som. */
export function tocarPlim(jogo: Phaser.Game): void {
  const som = jogo.sound;
  // Antes do primeiro toque o navegador mantém o áudio suspenso; tocar aqui acumularia sons.
  if (!(som instanceof Phaser.Sound.WebAudioSoundManager) || som.context.state !== 'running') return;
  const agora = som.context.currentTime;
  for (const [atraso, frequencia] of [[0, 880], [0.08, 1318.5]] as const) {
    const oscilador = som.context.createOscillator();
    const volume = som.context.createGain();
    oscilador.type = 'sine';
    oscilador.frequency.value = frequencia;
    volume.gain.setValueAtTime(ajustes.volumePlim, agora + atraso);
    volume.gain.exponentialRampToValueAtTime(0.001, agora + atraso + 0.4);
    oscilador.connect(volume).connect(som.destination);
    oscilador.start(agora + atraso);
    oscilador.stop(agora + atraso + 0.4);
  }
}
