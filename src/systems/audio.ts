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

interface Nota {
  /** Segundos depois do começo do som. */
  em: number;
  de: number;
  /** Se existe, a nota escorrega até esta frequência. */
  ate?: number;
  dura: number;
}

const SONS = {
  plim: [
    { em: 0, de: 880, dura: 0.4 },
    { em: 0.08, de: 1318.5, dura: 0.4 },
  ],
  pulo: [{ em: 0, de: 330, ate: 760, dura: 0.22 }],
  tropeco: [
    { em: 0, de: 420, ate: 160, dura: 0.2 },
    { em: 0.16, de: 240, ate: 110, dura: 0.24 },
  ],
  sino: [0, 0.55, 1.1].flatMap((em) => [
    { em, de: 659.3, dura: 0.9 },
    { em, de: 1661, dura: 0.5 },
  ]),
  risada: [620, 700, 640, 740, 660].map((de, i) => ({ em: i * 0.11, de, ate: de * 0.8, dura: 0.1 })),
  puf: [
    { em: 0, de: 180, ate: 520, dura: 0.35 },
    ...[784, 988, 1175, 1568].map((de, i) => ({ em: 0.2 + i * 0.09, de, dura: 0.35 })),
  ],
  guardar: [
    { em: 0, de: 520, ate: 980, dura: 0.3 },
    { em: 0.32, de: 1318.5, dura: 0.4 },
  ],
} satisfies Record<string, Nota[]>;

/** Sons feitos em código. Passam pelo volume do Phaser, então respeitam o botão de som. */
export function tocarSom(jogo: Phaser.Game, nome: keyof typeof SONS): void {
  const som = jogo.sound;
  // Antes do primeiro toque o navegador mantém o áudio suspenso; tocar aqui acumularia sons.
  if (!(som instanceof Phaser.Sound.WebAudioSoundManager) || som.context.state !== 'running') return;
  const agora = som.context.currentTime;
  const notas: Nota[] = SONS[nome];
  for (const { em, de, ate, dura } of notas) {
    const inicio = agora + em;
    const oscilador = som.context.createOscillator();
    const volume = som.context.createGain();
    oscilador.type = 'sine';
    oscilador.frequency.setValueAtTime(de, inicio);
    if (ate) oscilador.frequency.exponentialRampToValueAtTime(ate, inicio + dura);
    volume.gain.setValueAtTime(ajustes.volumeSons, inicio);
    volume.gain.exponentialRampToValueAtTime(0.001, inicio + dura);
    oscilador.connect(volume).connect(som.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + dura);
  }
}
