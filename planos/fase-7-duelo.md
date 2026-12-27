# fase-7-duelo — O duelo

**Estado:** `etapas A e B prontas; falta o Mário jogar` · 2026-12-27

## Pedido

A Violeta entra no quarto, magoada, e as duas duelam com tinta, luz e vento em três rodadas. No fim, a jogadora leva a
heroína até a Violeta e as duas se reconciliam. Pronto quando é impossível perder, ninguém parece machucado e o
gesto final é da jogadora.

## Classificação

Natureza: feature · Toca: cenas, feitiços, falas, desenhos, salvamento · Dado externo: nenhum · Nível: leve

## Contexto lido

- `docs/ROTEIRO.md` §Capítulo 5, §Dificuldade e §Falas principais — duas falas já estão escritas; errar deixa o cabelo colorido
- `src/scenes/AulaFeiticos.ts` — demonstração, vela, erro e abanadas estão misturados com a história da aula
- `src/systems/spells/dificuldade.ts` — já foi feita para a aula e o duelo; serve sem mudança
- `src/ui/efeitosFeiticos.ts` — o Escudo só sabe receber tinta da planta; a aula e o treino livre usam
- `src/scenes/QuartoSecreto.ts` — acaba com o barulho atrás da estante e segue para “continua em breve”
- `src/scenes/Caderno.ts` — cabem 5 pistas e as 5 estão em uso. Esta fase só cria objetivos
- **Referência:** `AulaFeiticos.ts` (rodadas de feitiço) e `CompararLetras.ts` (arrastar, soltar longe e teclado)

## As rodadas

O ataque se forma devagar e **espera** enquanto ela desenha. Ele só parte quando o desenho termina ou a vela acaba.

| Rodada | Aviso | Feitiço | Acertos | O que acontece |
|---|---|---|---|---|
| 1. Tinta | Uma bolha de tinta cresce sobre a Violeta | Escudo | 2 | A tinta bate na bolha e escorre |
| 2. Sombra | A sombra sai dos cantos e escurece o quarto | Luz | 2 | O clarão desfaz a sombra |
| 3. Fumaça | A fumaça do presente enche a tela | Vento | 3 | Cada abanada abre a fumaça; a última solta o arco-íris no quarto inteiro |

Cada aviso tem forma e movimento próprios, então a cor nunca é a única pista. A instrução diz o nome do feitiço.
O vento leva a fumaça e nunca atinge a Violeta: a magia dela acaba sozinha, em faíscas fraquinhas.

## Falas propostas

| Momento | Quem | Fala |
|---|---|---|
| Entrada | Violeta | Este é o meu quarto! E esse é o meu diário! |
| | Heroína | Violeta! Eu li, e não devia. Me desculpa! Eu queria... |
| | Violeta | Você nem sabia que eu estava lá! *(roteiro)* |
| | Violeta | Então veja como é ficar toda pintada! |
| Rodada 1 | Heroína | Tinta! É hora do Escudo! |
| Rodada 2 | Violeta | Você tem um monte de amigos! Eu só tenho pelúcias! |
| | Heroína | Está ficando escuro! Preciso da Luz! |
| Rodada 3 | Violeta | Eu só queria conversar com ele... Uma vez! |
| | Heroína | Quanta fumaça! Meu leque dá um jeito nisso! |
| Fim do duelo | Violeta | Acabou... Minha magia acabou. |
| | Heroína | A Violeta está chorando. Eu não quero mais duelar. |
| Depois da caminhada | Heroína | Eu não fiz por mal, mas machucou você. Desculpa. Agora eu estou te vendo. *(roteiro)* |
| | Heroína | E desculpa por ler o seu diário. Ele é só seu. |
| | Violeta | Você está... me vendo? De verdade? |
| | Violeta | A pegadinha foi errada. Você levou a culpa por minha causa. Desculpa, {heroina}. |
| | Heroína | Eu desculpo! E se a gente procurar o Seu Bartolomeu juntas? |
| | Violeta | Juntas? Eu... eu quero muito! |

Todas cabem em 2 linhas com o nome mais largo.

## Decisões

| # | Pergunta | Decisão (aprovada pelo Mário) |
|---|---|---|
| Q1 | O que recomeça quando ela erra | Só aquele ataque. Os acertos da rodada ficam. O roteiro diz “a rodada recomeça” |
| Q2 | Ensinar os gestos de novo? | Não. Antes do duelo, um lembrete diz o nome de cada feitiço e contra o que ele serve. O desenho do gesto só aparece, em um balão, depois de um erro |
| Q3 | Como é o gesto final | A jogadora segura para a heroína andar até a Violeta; ao chegar, a conversa começa. A primeira versão, com o braço esticando de perto, ficou estranha e o Mário pediu a troca |
| Q4 | Violeta reage ao cabelo colorido | Ela deixa escapar uma risadinha e tenta disfarçar. Não está no roteiro |

**Premissas:**

- O duelo acontece no quarto da Violeta. A passagem secreta é a estante, que desliza.
- A dificuldade é uma só para as três rodadas. Ao continuar uma partida guardada, volta ao normal, como na aula.
- O tempo da vela só começa depois do aviso. Se ela começar a desenhar antes, vale.
- Na rodada 3, o leque sai sozinho da bolsinha; abrir a bolsinha no meio do duelo quebraria o ritmo.
- O jogo guarda o começo de cada rodada, a caminhada e a conversa.
- No gesto final, soltar faz a heroína parar onde está, sem erro e sem tempo. No teclado, seta para a direita ou espaço.
- A fase acaba com as duas de mãos dadas e o objetivo “Procurem o Seu Bartolomeu.” A busca é da Fase 8.
- As xícaras não mudam: elas são a última imagem do jogo.

**Pendências:** nenhuma de terceiros

## Execução

**Etapa A — o duelo**

1. [x] `src/ui/tentativaFeitico.ts` — o que a aula e o duelo têm em comum: vela, linha-guia, desenho, erro e abanadas
2. [x] `src/scenes/AulaFeiticos.ts` — passa a usar o item 1, sem mudar nada para quem joga
3. [x] `src/ui/efeitosFeiticos.ts` — a tinta do Escudo pode vir de outro lugar além da planta
4. [x] `src/data/duelo.json` — rodadas, feitiços, acertos e falas
5. [x] `src/systems/duelo.ts` — em que rodada está e quando termina; não existe estado de derrota
6. [x] `tests/duelo.test.ts` — errar nunca volta uma rodada; depois de qualquer sequência de erros, acertar termina o duelo;
   as rodadas são Escudo, Luz e Vento, nesta ordem
7. [x] `src/data/ajustes.json` — tempos do aviso, do ataque e do cabelo colorido
8. [x] `src/ui/ataques.ts` — tinta, sombra e fumaça: aviso, espera e fim
9. [x] `src/data/falas-duelo.json` — entrada, rodadas e fim do duelo
10. [x] `src/scenes/Duelo.ts` — entrada pela estante, três rodadas e a Violeta se sentando
11. [x] `public/assets/imagens/` — Violeta brava, lançando magia, cansada e sentada, com retratos; heroína de cabelo colorido
12. [x] `src/data/personagens.json` — os rostos novos da Violeta
13. [x] `src/data/aventura.json` — objetivos do duelo e das pazes; o da busca entra na etapa B
14. [x] `src/systems/salvamento.ts` — versão 9, com as cenas novas; quem parou no fim do capítulo 4 segue para o duelo
15. [x] `tests/salvamento.test.ts` — a conversão da versão 8
16. [x] `src/scenes/QuartoSecreto.ts` — o barulho leva ao duelo
17. [x] `src/scenes/cenas.ts` e `src/main.ts` — as cenas novas
18. [x] `src/scenes/ContinuaEmBreve.ts` — ocupa o fim do capítulo 5
19. [x] `src/scenes/Carregar.ts` — imagens e atalhos `#duelo`, `#duelo-1`, `#duelo-2` e `#duelo-3`, só no desenvolvimento

Também: `src/scenes/salaDosFeiticos.ts` (o espirro da planta saiu dos efeitos), `src/scenes/TreinoLivre.ts` e `src/ui/demonstracao.ts` (o
símbolo pequeno do gesto agora serve ao treino e ao balão). `#duelo` começa na entrada da Violeta e `#duelo-1` na primeira rodada.

**Parada obrigatória:** o Mário joga o duelo e repete a aula de feitiços no Motorola.

**Etapa B — a caminhada e a reconciliação**

20. [x] `src/ui/controleCaminhada.ts` — a ajuda “Segure para andar!”, agora também usada aqui
21. [x] `src/scenes/Reconciliacao.ts` — a caminhada até a Violeta, a conversa e as duas de mãos dadas (móveis e pessoas em `src/scenes/quartoDaVioleta.ts`, junto com o duelo)
22. [x] `src/data/falas-reconciliacao.json` — as falas depois da caminhada
23. [x] `src/data/ajustes.json` — a velocidade da caminhada
24. [x] `public/assets/imagens/` — heroína andando preocupada, Violeta olhando, Violeta sorrindo e as duas de mãos dadas
25. [x] `src/scenes/Carregar.ts` — imagens e atalho `#reconciliacao`, que começa na caminhada
26. [x] `docs/PLANO.md` — marcar a Fase 7

**Parada obrigatória:** o Mário joga do barulho na estante até o fim do capítulo.

## Verificação

- `npm test` · `npm run build`, no fim de cada etapa, com um commit por etapa
- Celular, com `npm run dev` e o endereço “Network”:
  1. Errar 4 vezes seguidas: aparece a linha-guia, some o tempo e nenhum acerto se perde.
  2. Não tocar em nada: a vela acaba, o cabelo muda de cor e o ataque volta.
  3. Fechar no meio da rodada 2 e continuar: volta ao começo da rodada 2.
  4. Soltar no meio da caminhada até a Violeta: a heroína para, e dá para continuar dali.
  5. Jogar a aula de feitiços e o treino livre: nada mudou.
- Computador: o duelo com o mouse; a caminhada e as conversas também com o teclado.
- Versão publicada: a fase inteira em modo avião.

## Revisão

- Olhar cada desenho da Violeta: triste ou cansada, nunca machucada. Nenhum efeito encosta nela.
- Tapar as cores: os três ataques continuam diferentes entre si.
