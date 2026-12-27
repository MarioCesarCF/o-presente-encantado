import Phaser from 'phaser';
import { ehAnimal } from '../systems/animais';
import { aplicarSomSalvo } from '../systems/audio';
import { CHARADAS, LUGARES, parteDoMapa } from '../systems/busca';
import { EXPRESSOES, heroinaDePe } from '../systems/falas';
import { FANTASMAS } from '../systems/fantasmas';
import { imagemDe, INGREDIENTES } from '../systems/pocao';
import { salvamento } from '../systems/salvamento';
import { FONTES, TELA } from '../ui/tema';
import { CENAS } from './cenas';
import { CORREDOR } from './corredor';

const ICONES = [
  'jogar',
  'continuar',
  'voltar',
  'inicio',
  'som-ligado',
  'som-desligado',
  'fechar',
  'pular',
  'miar',
  'voar',
  'piar',
  'blub',
  'instalar',
  'menu',
  'compartilhar',
  'adicionar',
];
const BICHOS = ['miau', 'miau-coruja', 'miau-peixe', 'gata', 'coruja', 'peixe'];
/** O rosto da Violeta no retrato é o mesmo que ela tem na cena. */
const VIOLETA = ['violeta', 'violeta-susto', 'violeta-triste', 'violeta-brava', 'violeta-feliz'];
const FANTASMAS_SALAO = FANTASMAS.map(({ id }) => id);
const PESSOAS = [
  'heroina-acena',
  'heroina-parada',
  'heroina-corre-1',
  'heroina-corre-2',
  'heroina-corre-3',
  'heroina-pula',
  'heroina-ri',
  ...EXPRESSOES.map(heroinaDePe),
  'violeta-espera',
  'violeta-susto',
  'violeta-triste',
  'violeta-brava',
  'violeta-magia',
  'violeta-ri',
  'violeta-cansada',
  'violeta-sentada',
  'violeta-olha',
  'heroina-anda-1',
  'heroina-anda-2',
  'heroina-anda-3',
  'heroina-anda-4',
  'heroina-anda-5',
  'heroina-anda-6',
  'heroina-anda-7',
  'heroina-anda-8',
  'violeta-feliz',
  'heroina-colorida',
  'aluno-1',
  'aluno-2',
  'aluno-3',
  'aluno-1-pintado',
  'aluno-2-pintado',
  'aluno-3-pintado',
];
/** Imagens com o tamanho em que são guardadas na memória. */
const OUTRAS: Record<string, [largura: number, altura: number]> = {
  sala: [TELA.largura, TELA.altura],
  'sala-tinta': [TELA.largura, TELA.altura],
  diretoria: [TELA.largura, TELA.altura],
  janela: [220, 250],
  lousa: [432, 252],
  esqueleto: [200, 400],
  'esqueleto-pintado': [200, 400],
  globo: [160, 200],
  planta: [160, 240],
  mesa: [240, 156],
  presente: [400, 400],
  'presente-aberto': [240, 240],
  rabugildo: [200, 350],
  'rabugildo-pintado': [200, 350],
  diretor: [450, 390],
  'mesa-diretor': [576, 216],
  bilhete: [306, 210],
  'pista-magia': [200, 140],
  alvo: [100, 100],
  'rabugildo-careca': [200, 350],
  'chapeu-rabugildo': [210, 168],
  peruca: [180, 195],
  'chapeu-aluno': [180, 150],
  papel: [150, 120],
  vela: [120, 180],
  chama: [90, 120],
  brigadeiros: [270, 195],
  leque: [480, 330],
  'leque-fechado': [480, 330],
  ...Object.fromEntries(
    ['parada', 'anda-1', 'anda-2', 'anda-3', 'pula', 'mia', 'espuma'].map((pose) => [`gata-${pose}`, [330, 246]]),
  ),
  ...Object.fromEntries(
    ['parada', 'parada-pia', 'voa-1', 'voa-2', 'voa-3', 'pia', 'tonta'].map((pose) => [`coruja-${pose}`, [330, 300]]),
  ),
  ...Object.fromEntries(['nada-1', 'nada-2', 'fala', 'glub'].map((pose) => [`peixe-${pose}`, [286, 221]])),
  ...Object.fromEntries(['murcho', 'aviso', 'cheio', 'dorme'].map((pose) => [`baiacu-${pose}`, [300, 300]])),
  ...Object.fromEntries(['1', '2', 'dorme'].map((pose) => [`agua-viva-${pose}`, [216, 240]])),
  anemona: [258, 240],
  perola: [88, 88],
  'coral-1': [160, 160],
  'coral-2': [160, 160],
  corrente: [180, 180],
  'fundo-pocao': [TELA.largura, TELA.altura],
  pena: [68, 68],
  'anel-tras': [132, 284],
  'anel-frente': [132, 284],
  poleiro: [200, 400],
  'teto-cortina': [200, 400],
  'teto-planta': [200, 400],
  'movel-mesa': [280, 400],
  'movel-banqueta': [130, 400],
  'movel-livros': [150, 400],
  'movel-armario': [190, 400],
  'movel-estante': [220, 400],
  'movel-piano': [300, 400],
  'movel-almofada': [320, 400],
  'movel-tapete': [560, 400],
  bolha: [200, 200],
  'sala-transformacao': [TELA.largura, TELA.altura],
  miau: [208, 346],
  'miau-coruja': [208, 346],
  'miau-peixe': [208, 346],
  patinha: [200, 200],
  caldeirao: [200, 200],
  'pista-fantasmas': [200, 140],
  salao: [TELA.largura, TELA.altura],
  'pista-aluna': [200, 140],
  'pista-cabeca': [200, 140],
  'pista-mao': [200, 140],
  'pista-bolinhas': [200, 140],
  'bolha-firme': [200, 110],
  espuma: [320, 160],
  'parede-dentro': [TELA.largura, TELA.altura],
  'movel-tabua': [560, 400],
  'movel-carretel': [130, 400],
  'movel-queijo': [200, 400],
  'movel-caixinha': [240, 400],
  'movel-botoes': [130, 400],
  'movel-dedal': [130, 400],
  buraquinho: [160, 180],
  'buraquinho-luz': [160, 180],
  cantinho: [TELA.largura, TELA.altura],
  'fundo-torre': [TELA.largura, 1800],
  'movel-torrinha': [200, 400],
  'movel-chamine': [200, 400],
  'teto-varanda': [200, 400],
  'teto-ipe': [200, 400],
  'torre-janela': [620, 720],
  nuvens: [320, 160],
  'fundo-cano': [TELA.largura, TELA.altura],
  'saida-cano': [240, 240],
  quarto: [TELA.largura, TELA.altura],
  'estante-quarto': [306, 510],
  pelucias: [354, 195],
  tinta: [150, 165],
  xicaras: [315, 147],
  aquario: [195, 195],
  'diario-aberto': [960, 600],
  'marca-coracao': [120, 120],
  'marca-caracol': [120, 120],
  'marca-estrela': [120, 120],
  'pista-letra': [200, 140],
  passagem: [255, 425],
  mapa: [TELA.largura, TELA.altura],
  biblioteca: [TELA.largura, TELA.altura],
  'rastro-gelado': [320, 320],
  receita: [525, 690],
  balcao: [TELA.largura, 218],
  'caldeirao-pocao': [420, 375],
  'rabugildo-manchado': [200, 350],
  ...Object.fromEntries(INGREDIENTES.map(({ id }) => [imagemDe(id), [180, 180]])),
  ...Object.fromEntries([...LUGARES.map((l) => l.imagem), ...CHARADAS.map((c) => c.desenho)].map((nome) => [nome, [300, 210]])),
  estadio: [TELA.largura, TELA.altura],
  mureta: [TELA.largura, 290],
  'gol-voador': [360, 300],
  'bola-bruxo': [120, 120],
  'jogador-ipe': [315, 234],
  'jogador-rival': [315, 234],
  'xicaras-usadas': [630, 294],
  'maos-dadas': [421, 390],
  'ataque-tinta': [300, 300],
  'ataque-sombra': [300, 300],
  'ataque-fumaca': [300, 300],
  'feitico-luz': [200, 200],
  'feitico-escudo': [200, 200],
};

export class Carregar extends Phaser.Scene {
  constructor() {
    super(CENAS.carregar);
  }

  preload(): void {
    this.load.setBaseURL(`${import.meta.env.BASE_URL}assets/`);
    this.load.font(FONTES.normal, 'fontes/baloo2-500.woff2', 'woff2');
    this.load.font(FONTES.forte, 'fontes/baloo2-700.woff2', 'woff2');
    this.load.svg('fundo-escola', 'imagens/fundo-escola.svg', { width: TELA.largura, height: TELA.altura });
    this.load.svg('corredor', 'imagens/corredor.svg', { width: CORREDOR.largura, height: CORREDOR.altura });
    this.load.svg('parede-torre', 'imagens/parede-torre.svg', { width: CORREDOR.largura, height: CORREDOR.altura });
    for (const pessoa of PESSOAS) this.load.svg(pessoa, `imagens/${pessoa}.svg`, { width: 260, height: 390 });
    for (const fantasma of ['bartolomeu', 'bartolomeu-ri', ...FANTASMAS_SALAO]) {
      this.load.svg(fantasma, `imagens/${fantasma}.svg`, { width: 320, height: 400 });
    }
    for (const objeto of ['balde', 'livros', 'sino', 'bolsinha', 'caderno-pistas']) {
      this.load.svg(objeto, `imagens/${objeto}.svg`, { width: 250, height: 250 });
    }
    this.load.svg('caderno-roxo', 'imagens/caderno-roxo.svg', { width: 104, height: 128 });
    this.load.svg('mao', 'imagens/mao.svg', { width: 200, height: 240 });
    for (const [chave, [width, height]] of Object.entries(OUTRAS)) {
      this.load.svg(chave, `imagens/${chave}.svg`, { width, height });
    }
    this.load.svg('icone-bolsinha', 'imagens/bolsinha.svg', { width: 128, height: 128 });
    this.load.svg('icone-caderno', 'imagens/caderno-pistas.svg', { width: 128, height: 128 });
    const rostos = EXPRESSOES.map((e) => `heroina-${e}`);
    for (const quem of ['heroina', ...rostos, 'bartolomeu', 'rabugildo', 'diretor', ...BICHOS, 'ratinho', ...VIOLETA, ...FANTASMAS_SALAO]) {
      this.load.svg(`retrato-${quem}`, `imagens/retrato-${quem}.svg`, { width: 340, height: 340 });
    }
    for (const icone of ICONES) {
      this.load.svg(`icone-${icone}`, `imagens/icone-${icone}.svg`, { width: 104, height: 104 });
    }
  }

  create(): void {
    aplicarSomSalvo(this.game);
    // Tela para testar os gestos com o dedo. O build publicado fica sem ela.
    if (import.meta.env.DEV && location.hash === '#feiticos') {
      void import('./TesteFeiticos').then(({ TesteFeiticos }) => this.scene.add('teste-feiticos', TesteFeiticos, true));
      return;
    }
    if (import.meta.env.DEV && location.hash === '#gata') {
      void import('./TesteGata').then(({ TesteGata }) => this.scene.add('teste-gata', TesteGata, true));
      return;
    }
    if (import.meta.env.DEV && location.hash === '#coruja') {
      void import('./TesteCoruja').then(({ TesteCoruja }) => this.scene.add('teste-coruja', TesteCoruja, true));
      return;
    }
    if (import.meta.env.DEV && location.hash === '#peixe') {
      void import('./TestePeixe').then(({ TestePeixe }) => this.scene.add('teste-peixe', TestePeixe, true));
      return;
    }
    // Pula direto para a aula, com a partida guardada neste endereço.
    if (import.meta.env.DEV && location.hash === '#aula') {
      salvamento.gravarProgresso({ cena: CENAS.aulaTransformacao, fala: 0, animal: null });
      this.scene.start(CENAS.aulaTransformacao);
      return;
    }
    if (import.meta.env.DEV && location.hash === '#salao') {
      salvamento.gravarProgresso({ cena: CENAS.salao, fala: 0 });
      this.scene.start(CENAS.salao);
      return;
    }
    if (import.meta.env.DEV && location.hash === '#parede') {
      salvamento.gravarProgresso({ cena: CENAS.caminhoParede, fala: 0 });
      this.scene.start(CENAS.caminhoParede);
      return;
    }
    if (import.meta.env.DEV && location.hash === '#diario') {
      salvamento.gravarProgresso({ cena: CENAS.diario, fala: 0 });
      this.scene.start(CENAS.diario);
      return;
    }
    // `#quarto` começa na chegada; `#quarto-2` já com o diário liberado; `#quarto-3` depois do diário.
    const quarto = import.meta.env.DEV && /^#quarto(?:-(\d))?$/.exec(location.hash);
    if (quarto) {
      salvamento.gravarProgresso({ cena: CENAS.quartoSecreto, fala: Number(quarto[1] ?? 0) });
      this.scene.start(CENAS.quartoSecreto);
      return;
    }
    // `#duelo` começa na entrada da Violeta; `#duelo-1`, `#duelo-2` e `#duelo-3`, em cada rodada.
    const duelo = import.meta.env.DEV && /^#duelo(?:-([1-3]))?$/.exec(location.hash);
    if (duelo) {
      salvamento.gravarProgresso({ cena: CENAS.duelo, fala: Number(duelo[1] ?? 0) });
      this.scene.start(CENAS.duelo);
      return;
    }
    if (import.meta.env.DEV && location.hash === '#reconciliacao') {
      salvamento.gravarProgresso({ cena: CENAS.reconciliacao, fala: 0 });
      this.scene.start(CENAS.reconciliacao);
      return;
    }
    // `#busca` começa na primeira charada; `#busca-1` a `#busca-3`, depois de tantos rastros achados.
    const busca = import.meta.env.DEV && /^#busca(?:-([1-3]))?$/.exec(location.hash);
    if (busca) {
      salvamento.gravarProgresso({ cena: CENAS.busca, fala: parteDoMapa(Number(busca[1] ?? 0)) });
      this.scene.start(CENAS.busca);
      return;
    }
    if (import.meta.env.DEV && location.hash === '#biblioteca') {
      salvamento.gravarProgresso({ cena: CENAS.biblioteca, fala: 0 });
      this.scene.start(CENAS.biblioteca);
      return;
    }
    if (import.meta.env.DEV && location.hash === '#confissao') {
      salvamento.gravarProgresso({ cena: CENAS.confissao, fala: 0 });
      this.scene.start(CENAS.confissao);
      return;
    }
    // `#pocao` começa na receita; `#pocao-1` a `#pocao-4`, depois de tantos passos; `#pocao-5`, na sala limpa.
    const pocao = import.meta.env.DEV && /^#pocao(?:-([1-5]))?$/.exec(location.hash);
    if (pocao) {
      salvamento.gravarProgresso({ cena: CENAS.pocao, fala: Number(pocao[1] ?? 0) });
      this.scene.start(CENAS.pocao);
      return;
    }
    // `#final`, `#creditos` e `#capitulos`, que só aparece depois do fim.
    for (const cena of [CENAS.final, CENAS.creditos] as const) {
      if (!import.meta.env.DEV || location.hash !== `#${cena}`) continue;
      salvamento.gravarProgresso({ cena, fala: 0 });
      this.scene.start(cena);
      return;
    }
    if (import.meta.env.DEV && location.hash === '#capitulos') {
      salvamento.gravarProgresso({ terminou: true });
      this.scene.start(CENAS.capitulos);
      return;
    }
    // Por exemplo, `#torre-gata`, ou `#torre-gata-3` para começar no terceiro ponto seguro.
    const torre = import.meta.env.DEV && /^#torre-([a-z]+)(?:-(\d))?$/.exec(location.hash);
    if (torre && ehAnimal(torre[1])) {
      salvamento.gravarProgresso({ cena: CENAS.torre, fala: Number(torre[2] ?? 0), animal: torre[1] });
      this.scene.start(CENAS.torre);
      return;
    }
    this.scene.start(CENAS.titulo);
  }
}
