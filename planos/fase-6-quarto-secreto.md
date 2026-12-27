# fase-6-quarto-secreto — O quarto secreto

**Estado:** `etapa A aprovada; etapas B e C implementadas, à espera de o Mário ver o prólogo e o diário` · 2026-12-27

## Pedido

A heroína sobe a torre como o bicho que escolheu, explora o quarto da Violeta, compara o bilhete com o diário e revê o
prólogo pelos olhos dela. Pronto quando a cena do diário mostra claramente a menina que estava no fundo do prólogo.

O teste com a jogadora e o tempo de cada percurso ficam para o fim do desenvolvimento, por decisão do Mário.

## Classificação

Natureza: feature · Toca: cenas, percursos, falas, desenhos, salvamento · Dado externo: nenhum · Nível: leve

## Contexto lido

- `docs/ROTEIRO.md` §Capítulo 4 — a Violeta só entra no quarto no capítulo 5
- `src/scenes/EncontroFantasma.ts` e `src/data/visoes-fantasma.json` — a cena já aceita outra visão, com chave própria,
  mas o enquadramento é um só do começo ao fim
- `src/ui/desafios.ts` — percurso, chegada e instruções de cada bicho; hoje só serve para a aula
- `src/systems/plataforma.ts` — a gata que cai em um móvel mais baixo não conta como queda. Em uma subida em zigue-zague,
  a ajuda da terceira queda nunca apareceria
- `src/systems/voo.ts` — a coruja só avança para a direita, em uma tela de altura
- `src/systems/nado.ts` — o mapa do peixinho pode ser alto, e já existe correnteza para cima
- `src/scenes/Caderno.ts` — cabem 5 pistas e 4 estão em uso. A desta fase é a última que cabe
- **Referência:** `AulaTransformacao.ts` (percurso com ponto guardado), `Sala.ts` (objetos que respondem ao toque)

## A revelação do diário

| Momento | O que se vê | O que se ouve |
|---|---|---|
| Antes de tudo | Bem perto da Violeta, com o caderno roxo na mão | “Ensaiei a pergunta por três meses. Eu ia dizer ‘oi’.” |
| A heroína passa correndo | A câmera se afasta até o enquadramento exato do prólogo | Só a risada do fantasma |
| O caderno cai | A câmera volta para a Violeta; os dois riem na borda da tela | “Aí ela passou correndo, e ele riu.” |
| Os dois vão embora | A câmera fica na Violeta | “E os dois foram embora.” |
| Corredor vazio | A Violeta sozinha, por um instante a mais | “Ninguém me viu.” |

O diário é o mesmo caderno roxo que caiu no prólogo.

## Decisões

| # | Pergunta | Decisão (aprovada pelo Mário) |
|---|---|---|
| Q1 | Labirinto da gata | Três corredores curtos dentro da parede, ligados por buraquinhos. No segundo, um buraquinho extra leva ao cantinho surpresa: ratinhos tomando chá. É opcional |
| Q2 | Como se vê que a letra é a mesma | Três marcas desenhadas no bilhete e no diário: coração, caracol e estrela. O bilhete do capítulo 1 também ganha as marcas |
| Q3 | Quando o diário abre | Só depois de ela ver o pote de tinta e as xícaras. Os outros objetos são livres |

**Premissas:**

- Coruja: voa por fora do castelo; a subida aparece no fundo, que desce das árvores até o céu e a janela.
- Peixinho: mapa alto, com correntezas para cima, e chegada em um aquário do quarto.
- “Mais difícil” quer dizer passagens e apoios menores. Velocidades, pontos seguros e ajudas são os mesmos da aula.
- A queda da gata continua na espuma, que escorreu do caldeirão para dentro da parede. Assim as poses servem.
- Ela arrasta o bilhete até o diário. Se soltar longe, ele volta sem erro. No teclado, Enter leva o bilhete.
- O diário fica no quarto e não entra na bolsinha: é da Violeta.
- A fase acaba com um barulho atrás da estante. A entrada da Violeta é da Fase 7.

**Pendências:** nenhuma de terceiros

## Execução

**Etapa A — a torre**

1. [x] `src/data/fase-gata-torre-1.json`, `-2` e `-3` — um arquivo por corredor
2. [x] `src/data/fase-coruja-torre.json` — o voo até a janela
3. [x] `src/data/fase-peixe-torre.json` — a subida pelo cano
4. [x] `tests/fases-gata.test.ts`, `tests/fases-coruja.test.ts`, `tests/fases-peixe.test.ts` — o piloto termina a torre sem
   errar; o tempo da gata soma os três corredores; a torre tem menos folga que a aula
5. [x] `src/ui/desafios.ts` — separa o que é da aula do que é da torre, sem mudar a aula
6. [x] `src/ui/percursoCoruja.ts` — nuvens no lugar da espuma quando ela voa lá fora
7. [x] `src/scenes/Torre.ts` — o percurso do bicho guardado, os buraquinhos e o cantinho surpresa
8. [x] `src/data/falas-torre.json` — a transformação, a surpresa e a chegada
9. [x] `public/assets/imagens/` — dentro da parede, castelo por fora, interior do cano, móveis da torre e ratinhos
10. [x] `src/systems/salvamento.ts` — versão 8, com a torre e o quarto; a cena do diário entra na etapa C; quem parou no fim do capítulo 3 segue para a torre
11. [x] `tests/salvamento.test.ts` — a conversão da versão 7
12. [x] `src/scenes/CaminhoParede.ts` — leva à torre
13. [~] `src/scenes/ContinuaEmBreve.ts` — divergiu: ocupa a cena `quarto-secreto` até a etapa B, para quem parar aqui
    continuar no quarto depois. Na etapa B, passa para o fim do capítulo 4
14. [x] `src/scenes/Carregar.ts` — imagens novas e `#torre-gata`, `#torre-coruja` e `#torre-peixe`, só no desenvolvimento

Também: `src/ui/bichoParado.ts` (o bicho parado, que estava dentro da aula) e `src/ui/pedras.ts` (cor do cano).
Um número no fim do atalho começa em outro ponto seguro: `#torre-gata-3` abre no corredor do cantinho surpresa.

**Parada obrigatória:** o Mário joga os três caminhos no Motorola.

**Etapa B — o quarto e a letra**

15. [x] `src/data/quarto.json` — objetos, lugares, falas e quais são necessários para abrir o diário
16. [x] `src/data/falas-quarto.json` — uma fala por objeto; a das xícaras diz que uma nunca foi usada
17. [x] `src/scenes/QuartoSecreto.ts` — volta a ser menina, explora e chega ao diário
18. [x] `src/scenes/CompararLetras.ts` — arrastar o bilhete e ver as marcas iguais brilharem aos pares
19. [x] `src/ui/cartaoItem.ts` — as três marcas no bilhete
20. [x] `src/data/aventura.json` — objetivos do quarto e a pista da letra igual
21. [x] `public/assets/imagens/` — quarto, pelúcias, livros, pote de tinta, xícaras, diário aberto, marcas e pista

Também: `tests/quarto.test.ts`; `mexer`, em `src/ui/tocavel.ts`, é a reação dos objetos que antes ficava só na sala de aula.
`src/scenes/ContinuaEmBreve.ts` agora ocupa a cena `diario`, até a etapa C. `#quarto-2` abre com o diário já liberado.

**Parada obrigatória:** o Mário joga o quarto. `#quarto` abre direto, só no desenvolvimento.

**Etapa C — o diário**

22. [x] `src/systems/visaoFantasma.ts` — um passo pode mudar o enquadramento
23. [x] `src/scenes/EncontroFantasma.ts` — a câmera desliza entre enquadramentos; o prólogo continua igual
24. [x] `src/data/visoes-fantasma.json` — a visão da Violeta, com os mesmos momentos na mesma ordem
25. [x] `src/data/falas-encontro.json` e `src/data/personagens.json` — as falas do diário e a Violeta, com retrato
26. [x] `tests/visaoFantasma.test.ts` — a Violeta fica dentro da tela em todos os enquadramentos da visão dela
27. [x] `src/main.ts` — a cena do diário, com chave própria
28. [x] `src/scenes/QuartoSecreto.ts` — depois do diário: a heroína entende o que fez e ouve o barulho
29. [x] `docs/PLANO.md` — Fase 6, e a Fase 4, que está aprovada mas aparece como “A fazer”

Também: `violeta-triste` e `retrato-violeta`; o objetivo “Encontre a Violeta e peça desculpas.”; o som `toc`; uma fala em
`CompararLetras.ts` que liga a letra ao diário. `src/scenes/ContinuaEmBreve.ts` agora é a cena `fim-capitulo-4`.
`#quarto-3` abre depois do diário.

**Parada obrigatória:** o Mário vê o prólogo e o diário, um depois do outro. `#diario` abre direto, só no desenvolvimento.

## Verificação

- `npm test` · `npm run build`, no fim de cada etapa, com um commit por etapa
- Celular, na rede de casa: `npm run dev` e abrir o endereço "Network" com os atalhos acima.
  1. Subir com os três bichos; errar três vezes no mesmo lugar e ver a ajuda aparecer.
  2. Fechar no meio da torre e do quarto e tocar em Continuar: volta ao mesmo ponto.
  3. Soltar o bilhete longe do diário: ele volta e nada se perde.
  4. Rever o bilhete na bolsinha: as marcas são as mesmas do diário.
  5. Jogar o prólogo de novo: nada mudou, e a Violeta continua sem destaque.
- Computador: a fase inteira só com o teclado.
- Versão publicada: a fase inteira em modo avião.
