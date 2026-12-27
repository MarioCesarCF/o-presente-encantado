# fase-8-amizade — A amizade

**Estado:** `etapas A, B e C prontas; falta o Mário jogar tudo no celular` · 2026-12-27

## Pedido

As duas procuram o Seu Bartolomeu, a Violeta enfim conversa com ele e conta a verdade ao diretor. Juntas elas fazem a
poção tira-tinta e assistem à final. Depois vêm os créditos e a escolha de capítulo. Pronto quando dá para jogar do
começo ao fim, offline, sem travar.

## Classificação

Natureza: feature · Toca: cenas, falas, desenhos, salvamento, título · Dado externo: o texto da dedicatória · Nível: leve

## Contexto lido

- `docs/ROTEIRO.md` §Capítulo 6, §Fases e minijogos e §Falas principais — duas falas já estão escritas
- `src/scenes/Caderno.ts` — só cabem 5 pistas, e as 5 estão em uso: as charadas da busca não entram no caderno
- `src/scenes/salaDeAula.ts` — já monta a mesma sala pintada e limpa; serve para a poção
- `src/systems/salvamento.ts` — versão 9; quem terminou a Fase 7 está guardado em `fim-capitulo-5`
- `src/scenes/Torre.ts` — sem bicho escolhido, usa a gata; não trava ao escolher o capítulo 4
- **Referência:** `Salao.ts` (tocar para escolher, errar com graça), `CompararLetras.ts` (arrastar e teclado), `Diretoria.ts`

## As três partes de jogo

**Busca.** Um mapa mostra 6 lugares. A charada fica à vista, com desenho. No lugar certo há um rastro gelado e brilhante;
tocar nele traz a charada seguinte. O jogo guarda também a visita: fechar no meio dela volta ao mesmo rastro.

| # | Charada | Desenho | Lugar | Cena de fundo |
|---|---|---|---|---|
| 1 | Do caderno roxo da Violeta: “Ele almoça onde a sopa canta.” | Prato fumegante | Salão | `salao` |
| 2 | “Fui fazer cócegas em quem só tem ossos!” | Osso | Sala de Feitiços | `sala` |
| 3 | “Agora vou aonde o caldeirão borbulha!” | Bolhas | Sala de Transformação | `sala-transformacao` |
| 4 | “Vou descansar onde as histórias dormem em pé.” | Livros em pé | Biblioteca | `biblioteca`, nova |

Os outros dois lugares do mapa são a diretoria e a torre. Lugar errado: uma fala curta e engraçada, e o mapa continua
igual. Depois de 2 erros na mesma charada, a Violeta aponta o lugar.

**Poção.** Na sala ainda pintada, com o caldeirão no meio e a receita sempre à vista. Ela arrasta um ingrediente de cada vez.

| Passo | Ingrediente | Quantidade |
|---|---|---|
| 1 | Pétala de ipê | 3 |
| 2 | Bolha de sabão | 2 |
| 3 | Pena de coruja | 1 |
| 4 | Gota de orvalho | 4 |
| 5 | Risada engarrafada | 1 |

Ingrediente errado: o caldeirão soluça, sai uma bolha e o ingrediente volta para a mesa. O que já entrou fica. No
segundo erro seguido, a mãozinha mostra o ingrediente certo. No fim, a
fumaça limpa a sala e os colegas, e o professor continua manchado.

**Final.** Cada toque solta confete e faz a torcida pular. Depois de alguns toques sai o gol; sem tocar, ele sai sozinho.

## Falas propostas

| Momento | Quem | Fala |
|---|---|---|
| Busca | Violeta | Eu anotei tudo sobre ele no meu caderno. Vamos seguir as pistas! |
| | Heroína | Você é uma detetive, Violeta! |
| Lugar errado | Violeta | Hum, aqui não tem nem um arrepio. Vamos ler a pista de novo? |
| Ajuda | Violeta | Acho que já sei! Olha ali no mapa! |
| Rastro | Heroína | Brrr! Que friozinho! Ele passou por aqui! |
| Biblioteca | Violeta | É ele... E se eu esquecer o que ia dizer? |
| | Heroína | Eu espero aqui, bem quietinha. A vez é sua. |
| | Violeta | O... oi. |
| | Bartolomeu | Oi! Que voz gentil! Chega mais perto! |
| | Violeta | O senhor me conta como era a magia de antigamente? |
| | Bartolomeu | Passei anos esperando alguém que gostasse de ouvir as minhas histórias! |
| | Bartolomeu | Volte amanhã! Eu tenho histórias para uns trezentos anos. |
| | Violeta | {heroina}, agora eu preciso fazer uma coisa. Vou falar com o diretor. |
| Diretoria | Diretor | Entrem, entrem! Vocês descobriram a verdade? |
| | Violeta | Fui eu. A {heroina} não teve culpa. Eu estava triste e fiz uma coisa errada. *(roteiro)* |
| | Diretor | Você errou, Violeta. Mas foi preciso coragem para vir aqui. |
| | Diretor | Errar é fácil. Contar a verdade é magia avançada. *(roteiro)* |
| | Diretor | {heroina}, o seu castigo acabou. Trato é trato! |
| | Diretor | Violeta, conserte o que você fez: prepare a poção tira-tinta. |
| | Heroína | Eu ajudo! Duas fazem mais rápido! |
| | Violeta | Obrigada, {heroina}! |
| Poção | Violeta | A receita é antiga. Tem que ser na ordem certinha! |
| Errou | Heroína | Hihihi! O caldeirão soluçou! Vamos olhar a receita. |
| Poção pronta | Heroína | Funcionou! A tinta sumiu! |
| | Rabugildo | Estas manchas não saíram! Que... que horror! |
| | Rabugildo | Hum... Até que combinam com o meu chapéu. Não contem a ninguém! |
| Final | Heroína | Chegamos a tempo! Guardei este lugar para você. |
| | Violeta | Eu nunca tinha vindo com uma amiga. |
| | Heroína | Gol do Ipê-Dourado! |
| Chá | Violeta | Mais chá, {heroina}? |

## Decisões

| # | Pergunta | Decisão (respondida pelo Mário) |
|---|---|---|
| Q1 | Como seguir as pistas | Mapa, uma charada por vez |
| Q2 | Como é a receita | Sempre à vista, com desenho e quantidade |
| Q3 | Participar da final? | Sim, torcendo com toques. Não está no roteiro |
| Q4 | Quando dá para escolher capítulo | Depois de terminar o jogo, com todos abertos |

**Premissas:**

- As xícaras usadas são a última imagem, e os créditos passam por cima dela. Assim valem o roteiro e o plano.
- Na conversa da biblioteca a jogadora só avança as falas; a heroína fica parada, mais atrás.
- Escolher um capítulo troca a posição guardada e deixa na bolsinha e no caderno só o que ela teria naquele momento.
- “Jogar”, no menu, continua apagando tudo, inclusive os capítulos abertos. O aviso que já existe passa a dizer isso.
- As charadas e a receita aparecem na tela e não dependem do caderno de pistas.
- Turbo e a dica dos 30 segundos continuam na Fase 9.
- O jogo guarda cada charada resolvida, cada passo da poção e o começo das outras cenas.

**Pendências:** texto da dedicatória — o Mário escreve — bloqueia só o item 27. O repositório é público: sem nome nem
escola. Sugestão: “Para a minha filha, que faz magia todos os dias.”

## Execução

**Etapa A — a busca e o Seu Bartolomeu**

1. [x] `src/data/busca.json` — lugares, charadas, desenhos e ordem
2. [x] `src/systems/busca.ts` — em que charada está, erros e quando a Violeta ajuda
3. [x] `tests/busca.test.ts` — errar nunca volta uma charada; a ajuda vem no segundo erro; toda charada leva a um lugar do mapa
4. [x] `src/data/falas-busca.json` — falas da busca e da biblioteca
5. [x] `src/scenes/Busca.ts` — o mapa e a visita a cada lugar, em uma cena só
6. [x] `src/scenes/Biblioteca.ts` — a conversa da Violeta com o fantasma
7. [x] `public/assets/imagens/` — mapa, ícones dos 6 lugares, 4 desenhos de charada, rastro gelado e biblioteca
8. [x] `src/data/aventura.json` — objetivo de ir ao diretor; os da poção e da final entram com as cenas delas
9. [x] `src/systems/salvamento.ts` — versão 10: as cenas desta etapa e o campo `terminou`; `fim-capitulo-5` vira a busca
10. [x] `tests/salvamento.test.ts` — a conversão da versão 9
11. [x] `src/scenes/ContinuaEmBreve.ts` — deixa de guardar a posição, porque muda de lugar a cada etapa
12. [x] `src/scenes/Reconciliacao.ts` — o botão leva à busca
13. [x] `src/scenes/cenas.ts`, `src/main.ts` e `src/scenes/Carregar.ts` — cenas, imagens e atalhos `#busca`, `#busca-1` a `#busca-3` e `#biblioteca`

**Parada obrigatória:** o Mário joga da busca até a biblioteca.

**Etapa B — a confissão e a poção**

14. [x] `src/data/falas-confissao.json` — falas da diretoria e da poção
15. [x] `src/scenes/Confissao.ts` — cena própria no cenário da diretoria; `Diretoria.ts` tem a lógica do bilhete e não muda
16. [x] `src/data/pocao.json` — ingredientes, ordem e quantidades
17. [x] `src/systems/pocao.ts` — passo atual, ingrediente aceito ou recusado
18. [x] `tests/pocao.test.ts` — errar não perde o que já entrou; qualquer sequência com os certos termina a poção
19. [x] `src/scenes/Pocao.ts` — receita, arrastar, soluço e a sala ficando limpa
20. [x] `public/assets/imagens/` — receita, 5 ingredientes, caldeirão da poção e professor com poucas manchas
21. [x] `src/scenes/Carregar.ts`, `src/scenes/cenas.ts` e `src/main.ts` — cenas, imagens e atalhos `#confissao` e `#pocao`

**Parada obrigatória:** o Mário joga da diretoria até a poção pronta.

**Etapa C — a final, os créditos e os capítulos**

22. [x] `src/data/falas-final.json` — falas da final e do chá
23. [x] `src/scenes/FinalFutebol.ts` — as duas na arquibancada, a torcida e o gol
24. [x] `src/data/ajustes.json` — toques até o gol, tempo do gol sozinho e velocidade dos créditos
25. [x] `public/assets/imagens/` — campo, jogadores em vassouras, a mureta que cobre as pernas das duas e as xícaras usadas
26. [x] `src/scenes/Creditos.ts` — o quarto com as xícaras usadas, os créditos e a volta ao início; grava `terminou`
27. [x] `src/data/creditos.json` — dedicatória e créditos, incluindo a fonte e o Phaser de `docs/CREDITOS.md`
28. [x] `src/data/capitulos.json` — do prólogo ao capítulo 6: nome, desenho, cena, itens e pistas do começo
29. [x] `tests/capitulos.test.ts` — cada capítulo aponta para uma cena, itens e pistas que existem
30. [x] `src/scenes/Capitulos.ts` — a tela com os 7 cartões
31. [x] `src/scenes/Titulo.ts` e `src/data/textos.json` — botão “Capítulos” depois do fim e o aviso de recomeço
32. [x] `src/scenes/ContinuaEmBreve.ts` — apagar a cena, seu texto e suas referências
33. [x] `docs/PLANO.md` — marcar a Fase 8

**Diferenças do plano:** as duas não têm desenho sentado, ficam atrás da mureta. Os créditos só mostram o botão de início
no fim; antes, tocar acelera.

**Parada obrigatória:** o Mário joga o jogo inteiro no celular.

## Verificação

- `npm test` · `npm run build`, no fim de cada etapa, com um commit por etapa
- No fim da etapa C, jogo completo no navegador a partir de um salvamento vazio, com a versão do `build`, sem usar os atalhos
- Celular:
  1. Errar 2 vezes a mesma charada: a Violeta aponta o lugar.
  2. Fechar no meio da poção e continuar: volta ao mesmo passo.
  3. Soltar um ingrediente longe do caldeirão: ele volta para a mesa.
  4. Não tocar em nada na final: o gol sai sozinho.
  5. Escolher o capítulo 2 depois do fim: o caderno mostra só as pistas daquele momento.
- Computador: mapa, poção, final e capítulos também com o teclado.
- Versão publicada: o jogo inteiro em modo avião.

## Revisão

- Tapar as cores: lugares, charadas e ingredientes continuam diferentes entre si pela forma.
- A Violeta conta a verdade porque quer. Nenhuma fala da heroína pede isso a ela.
