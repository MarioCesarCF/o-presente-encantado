import Phaser from 'phaser';
import { tocarSom } from '../systems/audio';
import type { Abanada } from '../systems/spells/abanada';
import type { Motivo, Ponto, Resposta, Risco } from '../systems/spells/reconhecedor';
import { AreaDesenho } from '../ui/areaDesenho';
import { CORES, FONTES, TELA } from '../ui/tema';

const MEIO = TELA.largura / 2;

// Ferramenta de quem faz o jogo, fora do build publicado: por isso os textos ficam aqui e não no JSON.
const NOMES = { circulo: 'CÍRCULO (Luz)', triangulo: 'TRIÂNGULO (Escudo)', vaivem: 'VAIVÉM (Vento)' };
const MOTIVOS: Record<Motivo, string> = {
  reconhecido: 'reconhecido',
  pequeno: 'desenho pequeno demais',
  'riscos-soltos': 'riscos longe um do outro',
  aberto: 'a forma não fechou',
  rabisco: 'parece um rabisco',
  'forma-estranha': 'fechou, mas não é círculo nem triângulo',
};
const ESPERADOS = [
  ['circulo', 'Era círculo'],
  ['triangulo', 'Era triângulo'],
  ['vaivem', 'Era vaivém'],
  ['nada', 'Era rabisco'],
] as const;

/** Mostra o que o jogo entendeu de cada desenho e guarda os que falharem. */
export class TesteFeiticos extends Phaser.Scene {
  private area!: AreaDesenho;
  private titulo!: Phaser.GameObjects.Text;
  private detalhe!: Phaser.GameObjects.Text;
  private aviso!: Phaser.GameObjects.Text;
  private ultimo: Risco[] | null = null;
  private leque = false;
  private readonly guardados: string[] = [];

  create(): void {
    this.add.rectangle(MEIO, TELA.altura / 2, TELA.largura, TELA.altura, CORES.roxoEscuro);
    this.titulo = this.escrever(MEIO, 60, 'Desenhe com o dedo', 60, '#ffc93c');
    this.detalhe = this.escrever(MEIO, 138, 'círculo, triângulo ou vaivém', 30);
    this.aviso = this.escrever(MEIO, 590, 'Errou? Toque no que você quis desenhar.', 28);
    this.area = new AreaDesenho(this, {
      aoDesenhar: (resposta, riscos) => this.mostrar(resposta, riscos),
      aoAbanar: (abanada, ponto) => this.abanar(abanada, ponto),
    });
    ESPERADOS.forEach(([esperado, texto], i) => {
      this.botao(170 + i * 235, texto, () => this.guardar(esperado));
    });
    const modo = this.botao(170 + 4 * 235, 'Rastro: forma', () => {
      this.leque = !this.leque;
      this.area.usarRastroDeVento(this.leque);
      modo.setText(this.leque ? 'Rastro: leque' : 'Rastro: forma');
    });
  }

  private escrever(x: number, y: number, texto: string, tamanho: number, cor: string = CORES.textoClaro): Phaser.GameObjects.Text {
    return this.add.text(x, y, texto, { fontFamily: FONTES.forte, fontSize: tamanho, color: cor, align: 'center' }).setOrigin(0.5);
  }

  private botao(x: number, texto: string, acao: () => void): Phaser.GameObjects.Text {
    this.add
      .rectangle(x, 660, 222, 88, CORES.lilas)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.POINTER_UP, acao);
    return this.escrever(x, 660, texto, 30, CORES.textoEscuro);
  }

  private mostrar({ gesto, motivo, medidas }: Resposta, riscos: Risco[]): void {
    this.ultimo = riscos;
    this.titulo.setText(gesto ? NOMES[gesto] : 'Não entendi').setColor(gesto ? '#8fd6a0' : '#ffa3a6');
    const numeros = medidas
      ? Object.entries(medidas)
          .map(([nome, valor], i) => `${nome} ${valor.toFixed(2)}${i === 4 ? '\n' : '   '}`)
          .join('')
          .trim()
      : '';
    this.detalhe.setText(`${MOTIVOS[motivo]}\n${numeros}`).setFontSize(22);
    this.aviso.setText('Errou? Toque no que você quis desenhar.');
    if (gesto) tocarSom(this.game, 'plim');
  }

  private abanar({ numero, forca, direcao }: Abanada, ponto: Ponto): void {
    this.titulo.setText(`Abanada ${numero}`).setColor('#ffc93c');
    this.detalhe.setText(`força ${Math.round(forca * 100)}%`).setFontSize(30);
    this.area.rastro.brilhar(ponto, Math.round(6 + 14 * forca));
    // Uma rajada simples, só para sentir a hora em que o vento sai.
    for (let i = 0; i < 5; i++) {
      const y = ponto.y + (i - 2) * 34;
      const risco = this.add.rectangle(ponto.x, y, 90 + 90 * forca, 6, CORES.branco, 0.7);
      risco.setRotation(Math.atan2(direcao.y, direcao.x));
      const longe = 300 + 500 * forca;
      this.tweens.add({
        targets: risco,
        x: ponto.x + direcao.x * longe,
        y: y + direcao.y * longe,
        alpha: 0,
        duration: 450,
        ease: 'Quad.out',
        onComplete: () => risco.destroy(),
      });
    }
    tocarSom(this.game, 'pulo');
  }

  /** Copia todos os guardados até agora, para mandar de uma vez só. */
  private guardar(esperado: string): void {
    if (!this.ultimo) return;
    const riscos = this.ultimo.map((risco) => risco.map(({ x, y }) => [Math.round(x), Math.round(y)]));
    this.guardados.push(JSON.stringify({ esperado, riscos }));
    this.ultimo = null;
    const texto = `[${this.guardados.join(',\n')}]`;
    if (!copiar(texto)) window.prompt('Copie o texto:', texto);
    this.aviso.setText(`Desenhos copiados: ${this.guardados.length}. Já dá para colar na conversa.`);
  }
}

/** O jeito antigo de copiar, porque o novo só funciona com HTTPS e o teste é na rede de casa. */
function copiar(texto: string): boolean {
  const campo = document.createElement('textarea');
  campo.value = texto;
  campo.style.cssText = 'position:fixed;opacity:0;user-select:text;-webkit-user-select:text';
  document.body.append(campo);
  campo.select();
  const copiou = document.execCommand('copy');
  campo.remove();
  return copiou;
}
