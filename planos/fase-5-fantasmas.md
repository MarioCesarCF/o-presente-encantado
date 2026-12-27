# fase-5-fantasmas — Almoço com fantasmas

**Estado:** `implementado; falta o Mário jogar a etapa B no Motorola` · 2026-12-27

## Pedido

No salão, a jogadora ouve três pistas e elimina fantasmas até sobrar a Dona Filó, que a leva até a parede com o
buraquinho. Pronto quando as pistas levam a uma única resposta e dá para resolver sem chutar.

## Classificação

Natureza: feature · Toca: cenas, falas, desenhos, salvamento · Dado externo: nenhum · Nível: leve

## Contexto lido

- `docs/ROTEIRO.md` §Capítulo 3 — os fantasmas são péssimos com nomes, por isso descrevem em vez de dizer quem é
- `src/scenes/Caderno.ts` — cabem 5 pistas; 3 já estão em uso
- **Referência:** `src/scenes/Sala.ts` — tocar em coisas e conversar

## Fantasmas e pistas

| Fantasma | Cabeça | Mão | Bolinhas |
|---|---|---|---|
| Dona Filó | touca | colher de pau | avental |
| Capitão Ventania | chapéu | luneta | não (listras) |
| Madame Pirueta | coroa | não | saia |
| Maestro Sustenido | não | batuta | gravata |
| Zé Soneca | não | não | não |

| Pista | Quem conta | Quem sai |
|---|---|---|
| 1. Usava uma coisa na cabeça | Zé Soneca | Zé e Maestro |
| 2. Não largava uma coisa da mão | Madame Pirueta | Pirueta |
| 3. A roupa era cheia de bolinhas | Capitão Ventania | Capitão |

Só a Dona Filó tem as três marcas, e tirar qualquer pista deixa dois candidatos.

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Eliminação | A cada pista ela toca em quem não combina |
| Q2 | Caminhada | Ela joga: segura o dedo para seguir a Dona Filó. Curta, sem obstáculos; a Filó erra o caminho uma vez |
| Q3 | A parede | Mostra buraquinho, janela alta e cano; a heroína repara no caminho do seu bicho. Ajustar o roteiro |
| Q4 | Seu Bartolomeu | O Maestro comenta que faz tempo que ninguém o vê |

**Premissas:** as três pistas do salão são cartões na cena e não entram no caderno, por falta de espaço. Quem sai fica
no lugar, comendo brigadeiro em uma mesinha. Quem conta a pista ainda está em jogo, e a própria pista o elimina.

**Pendências:** nenhuma

## Execução

**Etapa A — salão e pistas**

1. [x] `src/data/salao.json` — fantasmas, marcas, lugares e ordem das pistas
2. [x] `src/systems/fantasmas.ts` — quem combina, quem fica e quem sai
3. [x] `tests/fantasmas.test.ts` — a prova de que só um serve e de que as três pistas são necessárias
4. [x] `src/data/falas-salao.json` — conversas, pistas, saídas e respostas a quem toca em quem combina
5. [x] `src/data/personagens.json` — os cinco fantasmas
6. [x] `public/assets/imagens/` — salão, cinco fantasmas, cinco retratos e três cartões
7. [x] `src/ui/tocavel.ts` — o toque com contorno que estava dentro de `Sala.ts`
8. [x] `src/scenes/Salao.ts` — a cena; `#salao` abre direto, só no modo de desenvolvimento

**Parada obrigatória:** o Mário joga no Motorola e aprova antes da etapa B.

**Etapa B — Dona Filó e a parede**

9. [x] `src/scenes/CaminhoParede.ts` — a caminhada e a chegada
10. [x] `src/data/aventura.json` — objetivo da parede e pista da aluna que treinava às escondidas
11. [x] `src/systems/salvamento.ts` — versão 7; quem parou no fim do capítulo 2 continua no salão
12. [x] `src/scenes/ContinuaEmBreve.ts` — passa para o fim do capítulo 3
13. [x] `docs/ROTEIRO.md` — a parede com os três caminhos

## Verificação

- `npm test` · `npm run build`
- Celular, na rede de casa: `npm run dev` e abrir o endereço "Network" com `#salao` ou `#parede` no fim.
  1. Resolver sem ajuda, lendo só os cartões.
  2. Tocar de propósito em quem combina: vem uma piada e nada se perde.
  3. Fechar no meio e tocar em Continuar: volta na mesma pista.
  4. Seguir a Dona Filó, soltar no meio e ver se ela espera; conferir a passagem que brilha para o bicho escolhido.
