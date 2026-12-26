import Phaser from 'phaser';
import ajustes from '../data/ajustes.json';
import type { Ponto } from '../systems/spells/reconhecedor';

export const FAIXAS = [0xff4d5e, 0xff9a3c, 0xffd93c, 0x5fd66b, 0x4db4ff, 0x9b6bff];
const BRILHO = 'brilho-rastro';
const A = ajustes.feiticos.rastro;

interface PontoRastro extends Ponto {
  /** Direção perpendicular ao caminho, para onde as faixas se abrem. */
  nx: number;
  ny: number;
  ms: number;
}

/** Fita de arco-íris que segue o dedo, afina e some. */
export class Rastro {
  private readonly tinta: Phaser.GameObjects.Graphics;
  private readonly brilhos: Phaser.GameObjects.Particles.ParticleEmitter;
  private riscos: PontoRastro[][] = [];
  private agora = 0;
  /** Hora em que o desenho inteiro começou a sumir. */
  private sumindoEm: number | null = null;
  /** Quanto cada ponto dura enquanto ela desenha. */
  vidaMs: number = A.vidaFormaMs;

  constructor(cena: Phaser.Scene, profundidade: number) {
    if (!cena.textures.exists(BRILHO)) {
      const estrela = cena.make.graphics({}, false);
      estrela.fillStyle(0xffffff).fillPoints(
        Array.from({ length: 8 }, (_, i) => {
          const raio = i % 2 ? 4 : 16;
          return new Phaser.Math.Vector2(16 + raio * Math.sin((i * Math.PI) / 4), 16 - raio * Math.cos((i * Math.PI) / 4));
        }),
        true,
      );
      estrela.generateTexture(BRILHO, 32, 32);
      estrela.destroy();
    }
    this.tinta = cena.add.graphics().setDepth(profundidade);
    this.brilhos = cena.add
      .particles(0, 0, BRILHO, {
        emitting: false,
        lifespan: { min: 300, max: 700 },
        speed: { min: 20, max: 130 },
        scale: { start: 0.9, end: 0 },
        rotate: { min: 0, max: 90 },
        tint: [0xffffff, 0xfff3b0, ...FAIXAS],
      })
      .setDepth(profundidade);
  }

  /** O dedo encostou. */
  iniciar(ponto: Ponto): void {
    if (this.sumindoEm !== null) this.limpar();
    this.riscos.push([{ ...ponto, nx: 0, ny: 0, ms: this.agora }]);
  }

  mover({ x, y }: Ponto): void {
    const risco = this.riscos.at(-1);
    const antes = risco?.at(-1);
    if (!risco || !antes) return;
    const d = Math.hypot(x - antes.x, y - antes.y);
    if (d < A.distanciaPontos) return;
    // Mistura com a direção anterior para a fita não se torcer nas curvas.
    const bruto = { x: -(y - antes.y) / d, y: (x - antes.x) / d };
    const nx = antes.nx + bruto.x;
    const ny = antes.ny + bruto.y;
    const n = Math.hypot(nx, ny);
    const normal = n < 0.5 ? bruto : { x: nx / n, y: ny / n };
    if (risco.length === 1) Object.assign(antes, { nx: normal.x, ny: normal.y });
    risco.push({ x, y, nx: normal.x, ny: normal.y, ms: this.agora });
    this.brilhos.emitParticleAt(x, y, 1);
  }

  /** Solta brilhos de uma vez, para comemorar. */
  brilhar({ x, y }: Ponto, quantos: number): void {
    this.brilhos.emitParticleAt(x, y, quantos);
  }

  sumir(): void {
    this.sumindoEm ??= this.agora;
  }

  limpar(): void {
    this.riscos = [];
    this.sumindoEm = null;
    this.tinta.clear();
  }

  /** Chame a cada quadro. */
  atualizar(ms: number): void {
    this.agora += ms;
    if (this.riscos.length === 0) return;
    const some = this.sumindoEm === null ? 1 : 1 - (this.agora - this.sumindoEm) / A.sumirMs;
    if (some <= 0) {
      this.limpar();
      return;
    }
    this.tinta.clear().setAlpha(some);
    for (const risco of this.riscos) {
      while (risco.length > 1 && this.agora - risco[0]!.ms > this.vidaMs) risco.shift();
      this.pintar(risco);
    }
  }

  private pintar(risco: PontoRastro[]): void {
    // Cada ponto afina no fim da vida.
    const larguras = risco.map((p) => A.larguraFaixa * Math.min(1, 2 * Math.max(0, 1 - (this.agora - p.ms) / this.vidaMs)));
    FAIXAS.forEach((cor, faixa) => {
      this.tinta.fillStyle(cor);
      const dentro = faixa - FAIXAS.length / 2;
      for (let i = 1; i < risco.length; i++) {
        const a = risco[i - 1]!;
        const b = risco[i]!;
        const la = larguras[i - 1]!;
        const lb = larguras[i]!;
        const a1x = a.x + a.nx * dentro * la;
        const a1y = a.y + a.ny * dentro * la;
        const a2x = a.x + a.nx * (dentro + 1) * la;
        const a2y = a.y + a.ny * (dentro + 1) * la;
        const b1x = b.x + b.nx * dentro * lb;
        const b1y = b.y + b.ny * dentro * lb;
        const b2x = b.x + b.nx * (dentro + 1) * lb;
        const b2y = b.y + b.ny * (dentro + 1) * lb;
        this.tinta.fillTriangle(a1x, a1y, a2x, a2y, b1x, b1y);
        this.tinta.fillTriangle(a2x, a2y, b2x, b2y, b1x, b1y);
      }
    });
  }
}
