import type Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import { tocarSom } from '../systems/audio';
import type { NomeAtaque } from '../systems/duelo';
import type { Abanada } from '../systems/spells/abanada';
import type { Ponto } from '../systems/spells/reconhecedor';
import type { EfeitosFeiticos } from './efeitosFeiticos';
import { TELA } from './tema';

const { avisoMs } = ajustes.duelo;
/** Por cima da Violeta e do quarto, por baixo da heroína. */
const FRENTE = 3;

export interface Ataque {
  /** Forma-se devagar e espera. Vale de novo depois de um acerto ou de um erro. */
  avisar(): void;
  /** O feitiço funcionou. `resta` vai de quase 1 até 0, quando a rodada acaba. */
  acertar(ponto: Ponto, resta: number): void;
  abanar?(abanada: Abanada): void;
  /** O pedaço que voa até o cabelo da heroína quando ela erra. */
  soltar(): Phaser.GameObjects.Image;
}

/** Cada ataque sai de `lugar`, na ponta da mão da Violeta. */
export function criarAtaque(nome: NomeAtaque, cena: Phaser.Scene, lugar: Ponto, efeitos: EfeitosFeiticos): Ataque {
  if (nome === 'tinta') return new Tinta(cena, lugar, efeitos);
  if (nome === 'sombra') return new Sombra(cena, lugar, efeitos);
  return new Fumaca(cena, lugar);
}

function pedaco(cena: Phaser.Scene, nome: NomeAtaque, { x, y }: Ponto): Phaser.GameObjects.Image {
  return cena.add.image(x, y, `ataque-${nome}`).setDisplaySize(80, 80).setDepth(6);
}

/** Uma bolha de tinta que cresce e fica balançando no ar. */
class Tinta implements Ataque {
  private bola: Phaser.GameObjects.Image | null = null;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly lugar: Ponto,
    private readonly efeitos: EfeitosFeiticos,
  ) {}

  avisar(): void {
    const { cena, lugar } = this;
    this.bola?.destroy();
    const bola = cena.add.image(lugar.x, lugar.y - 70, 'ataque-tinta').setDisplaySize(150, 150).setDepth(6);
    this.bola = bola;
    const escala = bola.scale;
    tocarSom(cena.game, 'bolha');
    cena.tweens.add({ targets: bola, scale: { from: 0, to: escala }, duration: avisoMs, ease: 'Back.out' });
    cena.tweens.add({ targets: bola, angle: { from: -10, to: 10 }, y: '-=14', duration: 480, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  acertar(): void {
    this.efeitos.escudo({ x: this.lugar.x, y: this.lugar.y - 70 });
    const { bola } = this;
    this.bola = null;
    if (!bola) return;
    this.cena.tweens.killTweensOf(bola);
    this.cena.tweens.add({ targets: bola, scale: 0, delay: 200, duration: 450, onComplete: () => bola.destroy() });
  }

  soltar(): Phaser.GameObjects.Image {
    const bola = this.bola ?? pedaco(this.cena, 'tinta', this.lugar);
    this.bola = null;
    this.cena.tweens.killTweensOf(bola);
    return bola;
  }
}

/** Nuvens de sombra sonolentas entram pelas bordas e o quarto escurece. */
class Sombra implements Ataque {
  private static readonly LUGARES = [
    [80, 380],
    [1190, 470],
    [560, 100],
    [230, 650],
    [1200, 220],
    [1010, 640],
  ] as const;
  private readonly escuro: Phaser.GameObjects.Rectangle;
  private readonly nuvens: Phaser.GameObjects.Image[];
  private chegou = false;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly lugar: Ponto,
    private readonly efeitos: EfeitosFeiticos,
  ) {
    this.escuro = cena.add.rectangle(0, 0, TELA.largura, TELA.altura, 0x140c33).setOrigin(0).setAlpha(0).setDepth(FRENTE);
    this.nuvens = Sombra.LUGARES.map(([x, y]) =>
      cena.add
        .image(x + Math.sign(x - 640) * 420, y, 'ataque-sombra')
        .setDisplaySize(230, 230)
        .setDepth(FRENTE),
    );
  }

  avisar(): void {
    const { cena, nuvens } = this;
    if (this.chegou) {
      for (const nuvem of nuvens) cena.tweens.add({ targets: nuvem, angle: { from: -5, to: 5 }, duration: 160, yoyo: true, repeat: 2, onComplete: () => nuvem.setAngle(0) });
      return;
    }
    this.chegou = true;
    tocarSom(cena.game, 'tropeco');
    cena.tweens.add({ targets: this.escuro, alpha: 0.78, duration: avisoMs });
    nuvens.forEach((nuvem, i) => {
      cena.tweens.add({ targets: nuvem, x: Sombra.LUGARES[i]![0], duration: avisoMs, ease: 'Sine.out' });
      cena.tweens.add({ targets: nuvem, y: '+=12', duration: 900 + i * 70, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
  }

  acertar(ponto: Ponto, resta: number): void {
    const { cena } = this;
    this.efeitos.clarao(ponto);
    cena.tweens.add({ targets: this.escuro, alpha: 0.78 * resta, duration: 700 });
    // As nuvens saem devagar, como quem foi acordada.
    for (const nuvem of this.nuvens.splice(Math.ceil(Sombra.LUGARES.length * resta))) {
      cena.tweens.killTweensOf(nuvem);
      cena.tweens.add({ targets: nuvem, x: `+=${Math.sign(nuvem.x - 640) * 420}`, alpha: 0, duration: 900, ease: 'Sine.in', onComplete: () => nuvem.destroy() });
    }
  }

  soltar(): Phaser.GameObjects.Image {
    return pedaco(this.cena, 'sombra', this.lugar);
  }
}

/** A fumaça do presente enche o quarto. Cada abanada empurra e cada vento leva uma parte. */
class Fumaca implements Ataque {
  private readonly casas: Ponto[] = [];
  private readonly nuvens: Phaser.GameObjects.Image[] = [];
  private readonly total: number;
  private direcao = 1;

  constructor(
    private readonly cena: Phaser.Scene,
    private readonly lugar: Ponto,
  ) {
    for (let linha = 0; linha < 4; linha++) {
      for (let coluna = 0; coluna < 7; coluna++) this.casas.push({ x: coluna * 205 + (linha % 2) * 100, y: 90 + linha * 180 });
    }
    // Fora de ordem, para cada vento abrir buracos na tela toda.
    this.casas.sort((a, b) => ((a.x * 7 + a.y * 3) % 11) - ((b.x * 7 + b.y * 3) % 11));
    this.total = this.casas.length;
  }

  avisar(): void {
    const { cena, nuvens, casas } = this;
    if (nuvens.length > 0) return;
    tocarSom(cena.game, 'puf');
    casas.forEach(({ x, y }, i) => {
      const nuvem = cena.add.image(this.lugar.x, this.lugar.y, 'ataque-fumaca').setDisplaySize(290, 290).setAlpha(0.88).setDepth(FRENTE);
      const escala = nuvem.scale;
      nuvem.setScale(0);
      nuvens.push(nuvem);
      cena.tweens.add({ targets: nuvem, x, y, scale: escala, delay: i * 12, duration: avisoMs - 400, ease: 'Sine.out' });
    });
  }

  abanar({ direcao, forca }: Abanada): void {
    this.direcao = Math.sign(direcao.x) || 1;
    this.nuvens.forEach((nuvem, i) => {
      const { x, y } = this.casas[i]!;
      this.cena.tweens.killTweensOf(nuvem);
      this.cena.tweens.add({ targets: nuvem, x: x + this.direcao * (50 + 110 * forca), y, duration: 240, ease: 'Quad.out' });
      this.cena.tweens.add({ targets: nuvem, x, delay: 240, duration: 700, ease: 'Sine.inOut' });
    });
  }

  acertar(_ponto: Ponto, resta: number): void {
    const { cena } = this;
    this.nuvens.splice(Math.ceil(this.total * resta)).forEach((nuvem, i) => {
      cena.tweens.killTweensOf(nuvem);
      cena.tweens.add({
        targets: nuvem,
        x: nuvem.x + this.direcao * 1100,
        y: nuvem.y - 160,
        angle: this.direcao * 200,
        alpha: 0,
        delay: i * 20,
        duration: 800,
        ease: 'Quad.in',
        onComplete: () => nuvem.destroy(),
      });
    });
  }

  soltar(): Phaser.GameObjects.Image {
    return pedaco(this.cena, 'fumaca', this.lugar);
  }
}
