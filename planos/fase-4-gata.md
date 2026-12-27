# fase-4-gata — Aula de transformação

**Estado:** `etapa A aprovada pelo Mário; etapa B pronta, esperando o teste no Motorola` · 2026-12-27

## Pedido

Fase 4 do `docs/PLANO.md`: a heroína vira gata e atravessa a sala pulando pelos móveis, com
esquerda, direita, pular e miar. A fase é descrita em dados, porque a torre da Fase 6 usa o mesmo
sistema. Pronto quando o percurso leva de 1 a 2 minutos e cair nunca faz repetir um trecho longo.

## Classificação

Natureza: feature · Toca: cenas, sistemas, desenhos, falas, salvamento, configuração de toque ·
Dado externo: teste com a jogadora · Nível: leve

## Contexto lido

- `docs/PLANO.md` §Teste com a jogadora, §Fase 4, §Fase 6 — itens e ordem; `docs/TESTES.md` ainda não existe
- `docs/ROTEIRO.md` §Personagens, §Capítulo 2, §Dificuldade — professora meio gata, pista dos fantasmas, 3 quedas
- `src/main.ts` — não define `input.activePointers`; o padrão do Phaser é 1 dedo, e andar pulando precisa de 2
- `src/ui/Botao.ts` — só age ao soltar o dedo; não serve para segurar uma direção
- `src/ui/teclado.ts` — usa as setas para escolher botões; entra em conflito com andar
- `src/systems/salvamento.ts` — versão 4; `converter` precisa encadear 3 → 4 → 5
- **Referência:** `src/systems/corrida.ts` — regra pura em passos fixos, toque adiantado, devolve eventos
- **Referência:** `src/scenes/CorridaCorredor.ts` — o cenário anda dentro de um container e os botões ficam parados

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Teste com a jogadora | Planejar agora; programar só depois do teste e das anotações em `docs/TESTES.md` |
| Q2 | Por que ir pelos móveis | O caldeirão transbordou e o chão é espuma. Ao cair: "ploft", touca de espuma, e uma bolha leva a gata ao último ponto seguro |
| Q3 | Como vira gata | Ela toca em uma patinha brilhante e a animação roda |
| Q4 | Etapas | Duas: pulo e percurso de teste primeiro; a aula só depois da aprovação do Mário no Motorola |

**Premissas:**

- Os móveis são plataformas de mão única: a gata sobe por baixo e não bate a cabeça.
- O percurso tem 4 trechos, separados por almofadas, que são os pontos seguros. O primeiro trecho ensina a andar e a pular.
- "Mesmo lugar" é o mesmo trecho. Na terceira queda, uma bolha firme vira plataforma no vão em que ela caiu e fica até o fim.
- A altura do pulo é sempre a mesma, não importa quanto tempo ela segure o botão.
- Não há relógio, contagem de quedas na tela nem itens para coletar.
- Teclado: setas ou A/D andam; espaço, seta para cima ou W pulam; M mia. No percurso, os botões do alto só usam mouse ou dedo, mais as teclas B e C que já existem.
- A professora Miau tem orelhas, bigodes e rabo de gata. Não está pintada: não estava na sala da explosão.
- Ao chegar, a heroína volta a ser menina. A pista entra no caderno e o objetivo passa a ser falar com os fantasmas.
- Sair no meio volta ao último ponto seguro. A contagem de quedas não é salva.
- Quem parou em `fim-aula` segue para a aula nova sem perder nada.

**Pendências:**

- Teste com a jogadora: o Mário anota em `docs/TESTES.md`. Bloqueava a Etapa A; em 27/12/2026 ele pediu para começar
  mesmo sem as notas. Se elas mudarem alguma decisão, este plano é revisto antes da Etapa B.

## Execução

### Etapa A — o pulo e um percurso de teste

1. [x] `src/main.ts` — aceitar 3 dedos ao mesmo tempo; conferir depois que as falas e o desenho dos feitiços continuam iguais
2. [x] `src/data/ajustes.json` — bloco `gata`: velocidade, aceleração, pulo, folga antes e depois da borda, quedas para ajudar, tempo da bolha
3. [x] `src/data/fase-gata-aula.json` — tamanho do mundo (largura e altura, para servir à torre), plataformas com posição, tamanho e desenho, pontos seguros e chegada. A bolha extra não está no JSON: é calculada a partir do vão, e um teste confere todas
4. [x] `src/systems/plataforma.ts` — regra pura da gata: andar, pular com tolerância, pousar, cair, voltar, plataforma extra; confere o JSON ao ler
5. [x] `tests/plataforma.test.ts` — pulo um pouco antes de pousar e um pouco depois da borda; terceira queda cria a plataforma, a segunda não; quedas em trechos diferentes não somam; mesmo resultado em 30, 60 e 120 quadros por segundo
6. [x] `tests/fases-gata.test.ts` — vale para todo `fase-gata-*.json`: um piloto automático chega ao fim, todo vão cabe no pulo com sobra, todo trecho tem ponto seguro e tamanho máximo
7. [x] `public/assets/imagens/` — gata parada, andando (3), pulando, miando e com touca de espuma, sempre com a bolsinha em miniatura; móveis, almofada, espuma e bolha
8. [x] `src/scenes/Carregar.ts` — registrar as imagens; abrir a tela de teste com `#gata`, só no modo de desenvolvimento
9. [x] `src/ui/controlesGata.ts` — botões de segurar, com pelo menos 120 px: direções à esquerda, pular e miar à direita; o dedo pode escorregar de uma direção para a outra; tudo é solto ao abrir painel, virar o aparelho ou perder o foco
10. [x] `src/ui/percursoGata.ts` — desenha a fase a partir dos dados, move o cenário nos dois eixos e anima gata, queda e bolha; usado pela aula e pela torre
11. [x] `src/systems/audio.ts` — sons de miado, ploft e bolha
12. [x] `src/scenes/TesteGata.ts` — percurso com tempo e quedas por trecho na tela, para calibrar

**Parada obrigatória:** commit da etapa, teste do Mário no Motorola e aprovação antes de seguir.

### Etapa B — a aula

13. [x] `public/assets/imagens/` — sala de Transformação, professora Miau, retratos da professora e da gata, patinha; registrar em `Carregar.ts`
14. [x] `src/data/personagens.json` — `miau` e `gata` (nome `{heroina}`, retrato de gata)
15. [x] `src/data/falas-aula-transformacao.json` — falas da seção abaixo
16. [x] `src/data/aventura.json` — pista `fantasmas-antigos`; objetivos `atravessar-sala` e `falar-fantasmas`
17. [x] `src/data/textos.json` — "Toque na patinha!" e avisos da aula
18. [x] `src/ui/transformacao.ts` — brilho em arco-íris que troca menina por gata e gata por menina; reutilizável na Fase 6
19. [x] `src/systems/salvamento.ts` — versão 5 com `aula-transformacao` e `fim-capitulo-2` no lugar de `fim-aula`; `fala` guarda a parte da aula ou o ponto seguro; valor fora do percurso volta ao começo da aula
20. [x] `tests/salvamento.test.ts` — versões 2, 3 e 4 chegam à 5; quem estava em `fim-aula` vai para a aula nova com itens e pistas
21. [x] `src/scenes/AulaTransformacao.ts` — chegada, patinha, percurso, volta a ser menina, pista; mãozinha mostra andar e depois pular, no primeiro trecho
22. [x] `src/scenes/AulaFeiticos.ts` — "Continuar" segue para a aula nova
23. [x] `src/scenes/ContinuaEmBreve.ts` — passa a ser o fim do capítulo 2, com o objetivo `falar-fantasmas`
24. [x] `src/main.ts` e `src/scenes/cenas.ts` — registrar as cenas
25. [x] `docs/PLANO.md` — marcar o que foi feito e conferido

### Falas propostas

| Momento | Quem | Fala |
|---|---|---|
| Chegada | Miau | Bem-vinda à aula de Transformação! Hoje você vai virar... miau! |
| Chegada | Heroína | Virar miau? Professora, a senhora está com rabo! |
| Chegada | Miau | Meu caldeirão transbordou! Só uma gata chega até mim sem se molhar. |
| Patinha | Miau | Pense em um novelo de lã e toque na patinha! |
| Virou gata | Gata | Eu tenho bigodes! E a minha bolsinha encolheu comigo! |
| Chegou | Miau | Purr-feito! Nem eu pulava assim na minha primeira aula! |
| De volta | Heroína | Professora, quem conhece magia muito, muito antiga? |
| Pista | Miau | Quem viveu naquela época, ora! Pergunte aos fantasmas. |
| Fim | Heroína | Fantasmas? Oba! Eu adoro cosquinha! |

Pista no caderno: "Os fantasmas conhecem magia antiga." · Objetivos: "Atravesse a sala pelos móveis."
e "Converse com os fantasmas."

## Verificação

- Comandos: `npm test` · `npm run build`
- Roteiro manual da etapa A:
  1. Celular, na rede de casa: `npm run dev` e abrir o endereço "Network" com `#gata` no fim.
  2. Andar e pular ao mesmo tempo, com os dois polegares; escorregar o dedo de uma direção para a outra.
  3. Cair 3 vezes no mesmo trecho: a bolha firme aparece.
  4. Terminar sem pressa e anotar o tempo: entre 1 e 2 minutos.
  5. Rever a aula de feitiços: um segundo dedo na tela não atrapalha o desenho.
- Roteiro manual da etapa B:
  1. Celular: do fim da aula de feitiços até a pista da professora.
  2. Fechar no meio do percurso e continuar: volta ao último ponto seguro.
  3. Abrir a bolsinha segurando uma direção e fechar: a gata não sai andando sozinha.
  4. Virar o aparelho no meio de um pulo e desvirar.
  5. Computador: percurso inteiro pelo teclado.
  6. Versão publicada em modo avião.

## Revisão

- `src/systems/plataforma.ts` não importa Phaser nem cita a sala da aula.
- Uma fase nova da gata só precisa de um JSON e dos desenhos.
- A bolsinha em miniatura aparece em todas as imagens da gata.
- Os controles não cobrem plataformas nem a gata.
- A tela de teste não aparece em `dist/` depois do `npm run build`.
- Velocidades e tolerâncias estão em `ajustes.json`, não no código.
