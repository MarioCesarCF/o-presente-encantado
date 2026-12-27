# fase-4-tres-animais — Gata, coruja ou peixinho

**Estado:** `etapas 1, 2 e 3 aprovadas pelo Mário; os caminhos da torre ficam para a Fase 6` · 2026-12-27

## Pedido

Na aula de Transformação, a jogadora escolhe virar gata, coruja ou peixe-palhaço. O desafio da aula, a
professora e a entrada no quarto da Violeta (Fase 6) mudam conforme a escolha. A gata fica como está.

## Decisões

| # | Pergunta | Decisão |
|---|---|---|
| Q1 | Diferença entre os três | Gata: precisão no pulo. Coruja: ritmo, avança sozinha. Peixinho: exploração, sem pressa |
| Q2 | Ordem | Coruja, peixinho e só depois a aula com a escolha. O Mário joga e aprova cada etapa |
| Q3 | Torre | Fica na Fase 6, com um caminho para cada animal |

## Etapa 1 — voo da coruja e percurso de teste

- Segurar em qualquer lugar da tela faz subir; soltar faz planar. No teclado: espaço, seta para cima ou W.
- Paredes têm uma passagem. Bater solta penas, ela fica tonta e uma bolha a leva ao último poleiro.
- Em cada poleiro ela pousa sozinha e espera o próximo toque. Assim, depois de bater, ninguém sai voando desprevenido.
- Encostar no teto ou voar rente à espuma não é erro.
- Anéis dourados mostram o caminho e tocam uma nota cada vez mais aguda. Perder um anel não custa nada.
- Na terceira batida no mesmo trecho, a passagem em que ela bateu fica mais larga até o fim.
- Botão de piar, só por diversão. Tecla M.

Arquivos: `src/systems/voo.ts` (regras), `src/data/fase-coruja-aula.json` (percurso), `src/ui/percursoCoruja.ts`,
`src/ui/controlesCoruja.ts`, `src/scenes/TesteCoruja.ts` (`#coruja`, só no modo de desenvolvimento).
`src/ui/toques.ts` guarda o cuidado com dedos perdidos, que antes estava dentro dos controles da gata.

**Parada obrigatória:** o Mário joga no Motorola e aprova antes da etapa 2.

## Etapa 2 — nado do peixinho e percurso de teste

- Segurar em qualquer lugar da tela chama o peixinho para lá; soltar o deixa parado. No teclado: setas ou W, A, S, D.
- Não há pressa: ele nunca avança sozinho, só nas correntezas, que empurram em um sentido.
- Encostar nas pedras não é erro. Só o baiacu cheio e a água-viva fazem "glub!", e uma bolha o leva à última anêmona.
- O ponto é guardado só de passar pela anêmona, em qualquer altura: ela abre, solta estrelas e diz "Salvou!".
  Não há caminho que desvie dela.
- O rosto do peixinho aponta para onde ele nada. Parado, ele volta a ficar deitado.
- O baiacu avisa antes de inchar: bochechas cheias, tremor e "!". Murcho, é manso.
- Na terceira vez no mesmo trecho, o bicho em que ele encostou dorme até o fim.
- As pérolas mostram o caminho, há algumas em cantinhos fora dele, e as que ele pegou continuam pegas.
- Botão "Blub!", só por diversão. Tecla M.

Arquivos: `src/systems/nado.ts` (regras), `src/data/fase-peixe-aula.json` (labirinto desenhado com letras, explicadas em
`nado.ts`), `src/ui/percursoPeixe.ts`, `src/ui/pedras.ts`, `src/ui/controlesPeixe.ts`, `src/scenes/TestePeixe.ts`
(`#peixe`, só no modo de desenvolvimento).

**Parada obrigatória:** o Mário joga no Motorola e aprova antes da etapa 3.

## Etapa 3 — a aula com a escolha

- Três cartões com os animais. O primeiro toque escolhe e um botão confirma, porque a escolha vale até o fim do jogo.
- A professora continua se chamando Miau. Ela vira meio coruja ou meio peixe para acompanhar e volta a ser meio gata no fim.
- Fora da água, o peixinho fica dentro de uma bolha.
- Salvamento na versão 6, com o animal. Quem já tinha virado gata continua gata; quem não tinha pode escolher.
- Fechar o jogo no meio do percurso volta ao último ponto seguro do mesmo animal.

Arquivos: `src/systems/animais.ts`, `src/ui/escolhaBicho.ts`, `src/ui/desafios.ts` (o percurso, a chegada e as instruções de
cada animal), `src/scenes/AulaTransformacao.ts`. `#aula` abre direto na aula, só no modo de desenvolvimento, e recomeça a aula
da partida guardada naquele endereço.

**Parada obrigatória:** o Mário joga a aula no Motorola com os três animais.

## Verificação

- `npm test` · `npm run build`
- Celular, na rede de casa: `npm run dev` e abrir o endereço "Network" com `#coruja` no fim.
  1. Terminar sem pressa e anotar o tempo: entre 1 e 2 minutos.
  2. Bater 3 vezes na mesma parede: a passagem abre mais.
  3. Abrir a bolsinha segurando o dedo e fechar: a coruja não sobe sozinha.
  4. Conferir `#gata`: andar e pular com dois dedos continua igual.
