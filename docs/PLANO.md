# Plano de desenvolvimento

Cada fase termina com algo que dá para jogar no celular. As fases 0 a 3 formam a **primeira versão**. Depois delas, pare e veja sua filha jogar antes de continuar.

| Fase | Entrega | Situação |
| --- | --- | --- |
| 0 | Base do projeto, instalada e offline no aparelho | Pronta |
| 1 | Prólogo: a corrida e o fantasma | Pronta |
| 2 | Capítulo 1: o presente e o diretor | Pronta |
| 3 | Capítulo 2, parte 1: aula de feitiços e leque | Pronta |
| — | **Teste com a jogadora** | A fazer |
| 4 | Capítulo 2, parte 2: aula de transformação | Pronta |
| 5 | Capítulo 3: almoço com fantasmas | Pronta |
| 6 | Capítulo 4: o quarto secreto | Pronta |
| 7 | Capítulo 5: o duelo | A fazer |
| 8 | Capítulo 6: a amizade | A fazer |
| 9 | Acabamento: Turbo, sons e arte final | A fazer |
| 10 | Opcional: gravações de voz e versão para as amigas | Mais para a frente |

## Como usar com o Claude Code

1. Crie uma pasta para o jogo e abra o Claude Code nela.
2. Coloque `CLAUDE.md` na raiz, e `PLANO.md` e `ROTEIRO.md` dentro de `docs/`.
3. Comece uma conversa nova para cada fase, em modo de planejamento, e cole o pedido da fase.
4. Leia o plano, aprove e deixe executar.
5. Teste no celular. Só passe para a próxima fase quando os itens de "Pronto quando" estiverem certos.

Pedido para corrigir algo: "Na fase X, quando eu faço A, acontece B. Eu esperava C. Encontre a causa antes de mudar o código."

---

## Fase 0: base do projeto

**Objetivo:** provar que o jogo instala e abre offline antes de criar conteúdo.

- [x] Projeto com Phaser, TypeScript, Vite e Vitest
- [x] Escala para celular, tablet e computador, com aviso "Vire o aparelho"
- [x] Tela de título com Jogar, Continuar e som ligado/desligado
- [x] Troca de cenas com transição
- [x] Caixa de fala que lê JSON, com nome e retrato de quem fala
- [x] Salvamento do progresso
- [x] PWA com ícone, tela cheia e aviso "Pronto para jogar offline"
- [x] Instruções de publicação em hospedagem estática com HTTPS, em `docs/PUBLICAR.md`

**Pronto quando:** o jogo abre pela tela inicial do aparelho em modo avião, mostra um diálogo de teste e lembra onde parou.

> O uso offline precisa ser testado na versão publicada com HTTPS. Pelo endereço da rede de casa, serve só para testar o jogo com internet.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md e docs/ROTEIRO.md. Planeje somente a Fase 0.
Diga quais versões vai usar e por quê, e qual hospedagem gratuita recomenda.
Espere minha aprovação antes de programar.
```

## Fase 1: prólogo

**Objetivo:** apresentar a heroína, ensinar a se mover e esconder a cena que explica o mistério.

- [x] Tela "Qual é o seu nome?", com limite de 12 letras, contador e botão de confirmar
- [x] Nome aplicado em todas as falas e mantido ao continuar o jogo
- [x] Campo visível com o teclado do celular aberto
- [x] Apresentação curta da heroína e da escola
- [x] Corrida no corredor: ela corre sozinha e a jogadora toca para pular
- [x] Obstáculos leves; tropeçar só atrasa um pouco
- [x] Encontro com Seu Bartolomeu, risada e brincadeira
- [x] Ao fundo, a menina de óculos derruba o caderno roxo, sem nenhum destaque
- [x] Passagem para "Um ano depois"
- [x] Marcar no salvamento que o prólogo foi visto, para reutilizar a cena no diário

**Pronto quando:** nomes com acento e com 12 letras cabem em todas as falas, uma criança entende o pulo sem ajuda, a fase dura entre 1 e 2 minutos, e a menina ao fundo aparece sem chamar atenção.

> Testada no Motorola. Se o pulo se explica sozinho, conferir no teste com a jogadora.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md e docs/ROTEIRO.md. Planeje somente a Fase 1.
A cena do fantasma precisa ser reutilizável, porque volta na Fase 6 pelo ponto
de vista da Violeta. Espere minha aprovação antes de programar.
```

## Fase 2: o presente

**Objetivo:** criar o mistério e o sistema de investigação.

- [x] Sala de aula com objetos que respondem ao toque
- [x] Presente e bilhete com tinta roxa
- [x] Explosão de fumaça colorida que pinta todos, menos a heroína
- [x] Cena com o professor Rabugildo e conversa com o diretor
- [x] Bolsinha como inventário; o bilhete é o primeiro item
- [x] Caderno de pistas com o objetivo atual, escrito em uma frase

**Pronto quando:** dá para rever o bilhete a qualquer momento e o próximo objetivo está sempre claro.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md e docs/ROTEIRO.md. Planeje somente a Fase 2.
A bolsinha e o caderno de pistas serão usados até o fim do jogo, então faça os
dois como sistemas reutilizáveis. Espere minha aprovação antes de programar.
```

## Fase 3: aula de feitiços e o leque

**Objetivo:** fazer o desenho com o dedo ficar gostoso. É a mecânica mais importante do jogo.

| Feitiço | Gesto | Efeito |
| --- | --- | --- |
| Luz | Círculo | Acende velas e revela coisas escondidas |
| Escudo | Triângulo | Bolha que segura tinta |
| Vento | Vaivém, como quem abana um leque | O leque dourado se abre e solta uma rajada de arco-íris |

- [x] Reconhecedor de gestos com tolerância de tamanho, posição e sentido do traço
- [x] Rastro de arco-íris seguindo o dedo
- [x] Demonstração animada antes de cada tentativa
- [x] Vento por último, como descoberta: ela tira o leque da bolsinha e é ótima nisso
- [x] Efeitos engraçados do vento: voam papéis, chapéus e a peruca do professor
- [x] Dificuldade adaptável:
  - começa com 8 segundos
  - 2 erros seguidos: 12 segundos
  - 4 erros seguidos: sem limite e com linha-guia
  - 3 acertos seguidos: volta um nível
- [x] Modo de treino livre, para brincar com o leque sem objetivo

**Pronto quando:** os testes reconhecem desenhos tortos de criança, rejeitam rabiscos aleatórios, e a sala reage a cada feitiço.

> Aprovada pelo Mário. Conferir na versão publicada o modo avião.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md e docs/ROTEIRO.md. Planeje somente a Fase 3.
Faça primeiro o reconhecedor com testes e uma tela para eu testar com o dedo.
Só depois da minha aprovação monte a aula. O vento com o leque é a parte
favorita da jogadora, então capriche na sensação dele.
```

## Teste com a jogadora

Deixe sua filha jogar sem explicar nada e observe:

- [ ] Em que momento ela perguntou o que fazer?
- [ ] Ela leu as falas ou pulou?
- [ ] Os feitiços falharam quando ela achou que tinha acertado?
- [ ] Em que momento ela riu?
- [ ] Ela pediu para jogar de novo? Qual parte?

Anote as respostas em `docs/TESTES.md` e peça ao Claude Code para propor ajustes antes da Fase 4.

## Fase 4: aula de transformação

- [x] Animação de menina para gata
- [x] Controles na tela: esquerda, direita e pular
- [x] Pulo tolerante, que funciona mesmo tocando um pouco antes ou depois da borda
- [x] Percurso curto sobre os móveis, com pontos seguros
- [x] Depois de 3 quedas no mesmo lugar, aparece uma plataforma extra
- [x] Botão de miar, só por diversão
- [x] Pista da professora Miau sobre os fantasmas

**Ampliação: a jogadora escolhe virar gata, coruja ou peixe-palhaço** (`planos/fase-4-tres-animais.md`)

- [x] Voo da coruja e percurso de teste (`#coruja`), aprovados pelo Mário
- [x] Nado do peixinho e percurso de teste (`#peixe`), aprovados pelo Mário
- [x] Aula com a escolha, a professora e as falas de cada animal, e a escolha guardada no salvamento; aprovada pelo Mário

> Pulo, voo, nado e aula aprovados pelo Mário. Falta anotar o tempo de cada percurso (`#aula` abre direto na aula)
> e conferir o modo avião.

**Pronto quando:** o percurso termina em 1 a 2 minutos e cair nunca faz repetir um trecho longo.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md, docs/ROTEIRO.md e docs/TESTES.md. Planeje somente
a Fase 4. As fases da gata devem ser descritas em dados, porque a torre da Fase 6
usa o mesmo sistema. Espere minha aprovação antes de programar.
```

## Fase 5: almoço com fantasmas

- [x] Salão com 5 fantasmas, cada um com aparência e fala próprias
- [x] Três pistas que eliminam candidatos até sobrar Dona Filó
- [x] Escolha errada rende uma conversa engraçada e uma dica
- [x] Caminhada até a parede com o buraquinho, a janela alta e o cano

> Aprovada pelo Mário. Conferir na versão publicada o modo avião. `#salao` e `#parede` abrem direto em cada parte.

**Pronto quando:** as pistas levam a uma única resposta e dá para resolver sem chutar.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md e docs/ROTEIRO.md. Planeje somente a Fase 5.
Mostre no plano os 5 fantasmas, as 3 pistas e a prova de que só um serve.
Espere minha aprovação antes de programar.
```

## Fase 6: o quarto secreto

- [x] Caminho da gata: buraquinho e labirinto pequeno, com um cantinho surpresa
- [x] Caminho da coruja: voo até uma janela alta
- [x] Caminho do peixinho: subida por um cano d'água
- [x] Os três um pouco mais difíceis que a aula, seguindo o animal guardado no salvamento
- [x] Quarto da Violeta com objetos para explorar
- [x] Comparar o bilhete com o diário
- [x] Cena do prólogo repetida pelo ponto de vista da Violeta

> Aprovada pelo Mário. Conferir na versão publicada o modo avião.
> `#torre-gata`, `#torre-coruja`, `#torre-peixe`, `#quarto` e `#diario` abrem direto em cada parte.

**Pronto quando:** a cena do diário mostra claramente a menina que estava no fundo do prólogo.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md e docs/ROTEIRO.md. Planeje somente a Fase 6.
A revelação do diário é o momento mais importante da história: reutilize a cena
do prólogo e mude o enquadramento. Espere minha aprovação antes de programar.
```

## Fase 7: o duelo

- [x] Três rodadas: Escudo contra tinta, Luz contra sombra, Vento contra fumaça
- [x] Aviso visual do ataque com tempo de sobra para reagir
- [x] A mesma dificuldade adaptável da aula
- [x] Vento do leque como feitiço decisivo
- [x] Final em que a jogadora leva a heroína até Violeta
- [x] Conversa de reconciliação

> Falta o Mário jogar no celular e conferir o modo avião. `#duelo`, `#duelo-1` a `#duelo-3` e `#reconciliacao` abrem direto em cada parte.

**Pronto quando:** é impossível perder, ninguém parece machucado e o gesto final é da jogadora.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md e docs/ROTEIRO.md. Planeje somente a Fase 7.
Reaproveite os feitiços da Fase 3. O tom é de mágoa e brincadeira, nunca de
violência. Espere minha aprovação antes de programar.
```

## Fase 8: a amizade

- [x] Busca por Seu Bartolomeu, com pistas em ordem e Violeta ajudando
- [x] Conversa de Violeta com o fantasma
- [x] Confissão ao diretor
- [x] Poção tira-tinta: ingredientes na ordem da receita
- [x] Final do Futebol de Bruxo e as duas xícaras usadas
- [x] Créditos com uma dedicatória para a sua filha
- [x] Escolher capítulo para jogar de novo

> Falta o Mário jogar tudo no celular e em modo avião. A dedicatória fica em `src/data/creditos.json`.
> Com `npm run dev`, `#busca`, `#busca-1` a `#busca-3`, `#biblioteca`, `#confissao`, `#pocao` e `#pocao-1` a
> `#pocao-5`, `#final`, `#creditos` e `#capitulos` abrem direto em cada parte.

**Pronto quando:** dá para jogar do começo ao fim, offline, sem travar.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md e docs/ROTEIRO.md. Planeje somente a Fase 8.
No fim, teste o jogo completo a partir de um salvamento vazio.
Espere minha aprovação antes de programar.
```

## Fase 9: acabamento

- [ ] **Turbo, o jabuti:** aparece depois de 30 segundos sem progresso, conta por onde andou procurando a heroína e dá uma dica. O caminho citado usa as salas que ela visitou de verdade.
- [ ] Sons e música, com volumes separados
- [ ] Escolha entre cabelo solto e rabo de cavalo
- [ ] Escolha da cor da magia: arco-íris, dourado, roxo, rosa ou magenta
- [ ] Troca dos desenhos provisórios pela arte final
- [ ] Teste no aparelho em que ela vai jogar

**Pronto quando:** Turbo nunca interrompe um feitiço ou um pulo, e a versão final passa no teste em modo avião.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md e docs/ROTEIRO.md. Planeje a Fase 9 em etapas
pequenas, começando pelo Turbo. Espere minha aprovação antes de cada etapa.
```

## Fase 10: vozes e versão para as amigas (opcional)

Só começa com o jogo completo e aprovado. As fases anteriores não dependem dela.

- [ ] Lista de falas para gravar, em ordem e separada por personagem
- [ ] Um arquivo de áudio por fala, ligado pelo identificador da fala no JSON
- [ ] Fala sem gravação continua só com texto, para gravar aos poucos
- [ ] Sua filha como voz da heroína, se ela quiser
- [ ] Versões gravadas das falas sem o nome da heroína, porque cada jogadora digita o seu
- [ ] Opção de ligar e desligar as vozes
- [ ] Link para compartilhar com as amigas, cada uma com seu nome e seu progresso

> Quem tiver o link também ouve as gravações. Decidam em família se a versão compartilhada leva a voz dela, e deixem o nome completo e a escola fora do jogo.

**Pronto quando:** o jogo funciona offline com vozes ligadas, desligadas ou incompletas.

**Pedido:**

```
Leia CLAUDE.md, docs/PLANO.md e docs/ROTEIRO.md. Planeje somente a Fase 10.
Comece gerando a lista de falas para gravar e aponte as que citam {heroina},
com uma versão sem o nome. Espere minha aprovação antes de programar.
```
