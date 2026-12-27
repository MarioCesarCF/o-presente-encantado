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
  luz: [523, 659, 784, 1047, 1319].map((de, i) => ({ em: i * 0.06, de, dura: 0.5 })),
  escudo: [
    { em: 0, de: 200, ate: 620, dura: 0.35 },
    { em: 0.1, de: 392, dura: 0.6 },
  ],
  espirro: [
    { em: 0, de: 300, ate: 700, dura: 0.25 },
    { em: 0.3, de: 900, ate: 200, dura: 0.25 },
  ],
  falha: [
    { em: 0, de: 300, ate: 420, dura: 0.12 },
    { em: 0.14, de: 380, ate: 130, dura: 0.35 },
  ],
  miado: [
    { em: 0, de: 520, ate: 880, dura: 0.2 },
    { em: 0.17, de: 880, ate: 480, dura: 0.4 },
  ],
  ploft: [
    { em: 0, de: 260, ate: 90, dura: 0.25 },
    ...[420, 560, 700].map((de, i) => ({ em: 0.14 + i * 0.08, de, ate: de * 1.6, dura: 0.09 })),
  ],
  pio: [
    { em: 0, de: 440, ate: 392, dura: 0.2 },
    { em: 0.24, de: 440, ate: 349, dura: 0.5 },
  ],
  penas: [
    { em: 0, de: 480, ate: 150, dura: 0.22 },
    ...[900, 780, 680, 600].map((de, i) => ({ em: 0.16 + i * 0.1, de, ate: de * 0.7, dura: 0.12 })),
  ],
  blub: [300, 420, 360].map((de, i) => ({ em: i * 0.1, de, ate: de * 1.7, dura: 0.1 })),
  glub: [
    { em: 0, de: 380, ate: 140, dura: 0.2 },
    { em: 0.2, de: 300, ate: 110, dura: 0.22 },
    ...[380, 520, 680].map((de, i) => ({ em: 0.44 + i * 0.09, de, ate: de * 1.6, dura: 0.09 })),
  ],
  bolha: [
    { em: 0, de: 360, ate: 900, dura: 0.45 },
    { em: 0.4, de: 1200, ate: 1500, dura: 0.12 },
  ],
  toc: [0, 0.18, 0.5].map((em) => ({ em, de: 190, ate: 130, dura: 0.12 })),
} satisfies Record<string, Nota[]>;

/** Sons feitos em código. Passam pelo volume do Phaser, então respeitam o botão de som. */
export function tocarSom(jogo: Phaser.Game, nome: keyof typeof SONS): void {
  const som = jogo.sound;
  // Antes do primeiro toque o navegador mantém o áudio suspenso; tocar aqui acumularia sons.
  if (!(som instanceof Phaser.Sound.WebAudioSoundManager) || som.context.state !== 'running') return;
  tocarNotas(som, SONS[nome]);
}

function tocarNotas(som: Phaser.Sound.WebAudioSoundManager, notas: Nota[]): void {
  const agora = som.context.currentTime;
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

// Escala que sobe a cada abanada e a cada anel.
const ESCALA = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];

/** Uma nota mais aguda a cada acerto seguido, até o fim da escala. */
export function tocarNotaDaEscala(jogo: Phaser.Game, numero: number): void {
  const som = jogo.sound;
  if (!(som instanceof Phaser.Sound.WebAudioSoundManager) || som.context.state !== 'running') return;
  tocarNotas(som, [{ em: 0, de: notaDaEscala(numero), dura: 0.35 }]);
}

function notaDaEscala(numero: number): number {
  return ESCALA[Math.min(numero, ESCALA.length) - 1] ?? 523;
}

/** Sopro do leque: mais forte com a força e mais agudo a cada abanada seguida. */
export function tocarVento(jogo: Phaser.Game, forca: number, numero: number): void {
  const som = jogo.sound;
  if (!(som instanceof Phaser.Sound.WebAudioSoundManager) || som.context.state !== 'running') return;
  const { context } = som;
  const inicio = context.currentTime;
  const dura = 0.35 + 0.25 * forca;
  const chiado = context.createBuffer(1, Math.ceil(context.sampleRate * dura), context.sampleRate);
  const amostras = chiado.getChannelData(0);
  for (let i = 0; i < amostras.length; i++) amostras[i] = Math.random() * 2 - 1;
  const fonte = context.createBufferSource();
  fonte.buffer = chiado;
  const filtro = context.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.Q.value = 1.2;
  filtro.frequency.setValueAtTime(350, inicio);
  filtro.frequency.exponentialRampToValueAtTime(900 + 1600 * forca, inicio + dura * 0.4);
  filtro.frequency.exponentialRampToValueAtTime(300, inicio + dura);
  const volume = context.createGain();
  volume.gain.setValueAtTime(0.001, inicio);
  volume.gain.exponentialRampToValueAtTime(ajustes.volumeSons * (0.8 + 1.2 * forca), inicio + dura * 0.3);
  volume.gain.exponentialRampToValueAtTime(0.001, inicio + dura);
  fonte.connect(filtro).connect(volume).connect(som.destination);
  fonte.start(inicio);
  tocarNotas(som, [{ em: 0.05, de: notaDaEscala(numero), dura: 0.3 }]);
}
