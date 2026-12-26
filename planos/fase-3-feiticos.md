# fase-3-feiticos — Aula de feitiços e o leque

**Estado:** `implementado` · 2026-12-26

## Pedido

Fase 3 do `docs/PLANO.md`: a jogadora aprende Luz (círculo), Escudo (triângulo) e Vento (vaivém de
leque) desenhando com o dedo. Primeiro o reconhecedor com testes e uma tela para testar com o dedo;
a aula só depois da aprovação do Mário. Pronto quando os testes reconhecem desenhos tortos de
criança, rejeitam rabiscos, e a sala reage a cada feitiço.

## Classificação

Natureza: feature · Toca: cenas, sistemas, desenhos, falas, salvamento · Dado externo: nenhum ·
Nível: leve

## Contexto lido

- `docs/PLANO.md` §Fase 3 — itens, níveis de dificuldade, ordem de trabalho
- `docs/ROTEIRO.md` §Capítulo 2, §Dificuldade — papel do leque; a turma só é limpa no capítulo 6
- `src/systems/salvamento.ts` — versão 3, com conversão de versão antiga
- **Referência:** `src/systems/corrida.ts` — regra pura que recebe tempo e devolve eventos
- **Referência:** `src/scenes/Diretoria.ts` — cena que pede um item da bolsinha e espera a resposta

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Quando o vento sai | A cada abanada, com o dedo ainda na tela; cada ida e volta é mais forte |
| Q2 | Quando o relógio começa | Depois da demonstração, com uma vela que encurta |
| Q3 | Tamanho da aula | 2 acertos de Luz, 2 de Escudo, 3 de Vento (papéis, chapéus, peruca) |
| Q4 | O que Luz e Escudo fazem | Luz acende velas e revela os brigadeiros do professor; Escudo segura a tinta da planta. Piada, sem pista nova |
| Q5 | Como o leque aparece | Ela abre a bolsinha e toca nele; estava no bolsinho de dentro. Origem não é contada |
| Q6 | Onde fica o treino livre | No fim da aula e no leque dentro da bolsinha; ao fechar, volta para onde estava |
| Q7 | Teclado | Desenho só com mouse ou dedo; teclado vale para falas e botões |
| Q8 | Traços reais nos testes | A tela de teste tem um botão que copia o desenho; não vai para o jogo publicado |

**Premissas:**

- Turma, professor e esqueleto continuam pintados, e o presente já não está na mesa.
- O reconhecedor é próprio, pela forma do traço, sem dependência nova.
- O círculo e o triângulo são avaliados um instante depois de levantar o dedo, para aceitar o
  triângulo feito em três riscos. Só o primeiro dedo na tela desenha.
- Cada feitiço só aceita o próprio gesto. Outro gesto conta como erro, com fumacinha engraçada.
- Tempo esgotado conta como erro, mas quem já está desenhando pode terminar. Com um painel aberto, o relógio para.
- "3 acertos seguidos: volta um nível" soma acertos de feitiços diferentes. A dificuldade não é
  salva: ao reabrir, começa em 8 segundos.
- Sair no meio volta ao começo do feitiço em que ela estava.

**Pendências:** nenhuma

## Execução

### Etapa A — reconhecedor e tela de teste

1. [x] `src/data/ajustes.json` — bloco `feiticos`: tolerâncias, espera depois de levantar o dedo, tempos por nível
2. [x] `src/systems/spells/reconhecedor.ts` — recebe os riscos e responde círculo, triângulo, vaivém ou nada, com o motivo
3. [x] `src/systems/spells/abanada.ts` — conta as idas e voltas enquanto o dedo se move, com a força de cada uma (Q1)
4. [x] `tests/reconhecedor.test.ts` — desenhos tortos gerados com semente fixa: tamanho, posição, sentido, inclinação, ponta aberta, três riscos; rabiscos, retas e toques recusados
5. [x] `tests/abanada.test.ts` — vaivém rápido, lento e inclinado; tremida e linha reta não contam
6. [x] `src/ui/rastro.ts` — arco-íris que segue o dedo e se desfaz; brilhos na ponta
7. [x] `src/ui/areaDesenho.ts` — junta toque, rastro e reconhecedor; um traço que começa em botão não desenha
8. [x] `src/scenes/TesteFeiticos.ts` — mostra o que foi entendido e o motivo; botão que copia o traço, também em endereço sem HTTPS (Q8); guarda vários e copia todos juntos
9. [x] `src/scenes/Carregar.ts` — abre a tela de teste com `#feiticos` no endereço, só no modo de desenvolvimento
10. [-] não foi preciso: o Mário aprovou os gestos sem mandar desenhos. `tests/desenhos.json` — traços reais que o Mário mandar, com o resultado esperado; entram no teste do item 4

**Parada obrigatória:** commit da etapa, teste do Mário no celular e aprovação antes de seguir.

### Etapa B — a aula

11. [x] `src/systems/spells/dificuldade.ts` — níveis 8 s, 12 s e sem limite com linha-guia; serve também ao duelo da Fase 7
12. [x] `tests/dificuldade.test.ts` — 2 e 4 erros seguidos, volta com 3 acertos, acerto zera a contagem de erros
13. [x] `public/assets/imagens/` — leque aberto e fechado, vela, brigadeiros, papel, chapéu, peruca, professor pintado sem chapéu e careca; registrar chaves em `Carregar.ts`
14. [~] divergiu: `salaDeAula.ts` não mudou; a sala com professor, chapéus e papéis ficou em `src/scenes/salaDosFeiticos.ts`. Era: `src/scenes/salaDeAula.ts` — permitir a sala pintada sem o presente na mesa; `Sala` e `SalaPintada` ficam iguais
15. [x] `src/ui/demonstracao.ts` — mãozinha que desenha o gesto com o rastro; o mesmo caminho vira a linha-guia
16. [x] `src/ui/efeitosFeiticos.ts`, `leque.ts`, `voadores.ts` e `velaTempo.ts` — clarão da Luz, bolha do Escudo, leque que se abre e rajada do Vento
17. [x] `src/systems/audio.ts` — sons de luz, escudo, vento (mais forte a cada abanada) e feitiço que falha
18. [x] `src/data/falas-aula-feiticos.json` — falas da seção abaixo
19. [x] `src/data/aventura.json` — item `leque` e objetivo `aprender-feiticos`
20. [x] `src/data/textos.json` — nomes dos feitiços, "Usar", "Brincar" e avisos da aula
21. [x] `src/scenes/AulaFeiticos.ts` — as três partes na ordem Luz, Escudo, Vento (Q3, Q4), com o pedido do leque (Q5)
22. [x] `src/scenes/TreinoLivre.ts` — sala com papéis e chapéus que voltam ao lugar; os três feitiços, sem relógio nem erro
23. [x] `src/scenes/Bolsinha.ts` — no leque, "Usar" quando a aula pede e "Brincar" depois da aula (Q6)
24. [x] `src/systems/salvamento.ts` — versão 4 com `aula-feiticos` e `fim-aula`; quem parou em `fim-capitulo-1` vai para a aula; `fala` guarda a parte da aula
25. [x] `tests/salvamento.test.ts` — conversão das versões 2 e 3 sem perder nome, itens e pistas
26. [x] `src/scenes/Diretoria.ts` — segue para a aula
27. [x] `src/scenes/ContinuaEmBreve.ts` — passa a ser o fim da aula
28. [x] `src/main.ts` e `src/scenes/cenas.ts` — registrar as cenas novas
29. [x] `docs/PLANO.md` — marcar o que foi feito e conferido

### Falas propostas

| Momento | Quem | Fala |
|---|---|---|
| Chegada | Rabugildo | Hoje é aula de feitiços. E ninguém ri das minhas bolinhas! |
| Luz | Rabugildo | Quem apagou tudo? Desenhe um círculo e faça a Luz! |
| Luz, no fim | Heroína | Professor... isso aí são brigadeiros escondidos? |
| Luz, no fim | Rabugildo | São... material de aula! Próximo feitiço! |
| Escudo | Rabugildo | Cuidado, a planta vai espirrar! Um triângulo faz o Escudo! |
| Escudo, no fim | Heroína | Saúde, dona Planta! |
| Vento | Rabugildo | Agora o Vento, o mais difícil. Quase ninguém consegue! |
| Vento | Heroína | Vento? Eu tenho a coisa certa no bolsinho de dentro! |
| Leque na mão | Heroína | Meu leque! É só abanar: vai e vem, vai e vem! |
| Peruca voa | Rabugildo | Minha peruca! Quer dizer... meu cabelo natural! |
| Fim | Rabugildo | Hum. Foi o melhor Vento que eu já vi. Não conte a ninguém. |
| Fim | Heroína | Com o meu leque, ninguém me segura! |

## Verificação

- Comandos: `npm test` · `npm run build`
- Roteiro manual da etapa A:
  1. Celular, na rede de casa: rodar `npm run dev`, abrir o endereço "Network" com `#feiticos` no fim.
  2. Fazer 10 círculos, 10 triângulos e 10 vaivéns, tortos e de vários tamanhos; copiar os que falharem.
  3. Fazer 10 rabiscos: nenhum pode virar feitiço.
  4. Conferir se o rastro acompanha o dedo sem atraso.
- Roteiro manual da etapa B:
  1. Celular: do trato com o diretor até o fim da aula, inclusive errando 2 e 4 vezes seguidas.
  2. Fechar no meio de cada feitiço e continuar.
  3. Abrir a bolsinha durante o relógio: o tempo tem de parar.
  4. Treino livre pelo fim da aula e pela bolsinha; fechar volta ao mesmo lugar.
  5. Computador: desenhar com o mouse e usar o teclado nas falas e nos botões.
  6. Versão publicada em modo avião.

## Revisão

- A pasta `src/systems/spells/` não importa Phaser.
- A tela de teste não aparece em `dist/` depois do `npm run build`.
- O professor careca continua pintado, e a heroína continua limpa.
- Nenhuma instrução aparece só em texto: todo feitiço tem demonstração.
- Tempos e tolerâncias estão em `ajustes.json`, não no código.
