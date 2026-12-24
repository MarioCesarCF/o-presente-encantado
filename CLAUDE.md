# O Presente Encantado

Jogo 2D de história e puzzles para uma menina de 8 anos. Roda no navegador, instala como PWA e funciona offline em celular, tablet e computador.

- História, personagens e falas: `docs/ROTEIRO.md`
- Fases de desenvolvimento e critérios de pronto: `docs/PLANO.md`

## Como trabalhar

- Faça uma fase do `PLANO.md` por vez. Não adiante a próxima.
- Antes de programar, apresente um plano curto da fase e espere aprovação.
- No fim, rode `npm run build` e `npm test`, confira cada item de "Pronto quando", marque o que foi feito no `PLANO.md` e faça um commit.
- Se o roteiro e o plano se contradisserem, pergunte.
- Explique as mudanças em português simples.

## Stack

- Phaser + TypeScript (modo `strict`) + Vite
- `vite-plugin-pwa` para instalação e uso offline
- Vitest para a lógica pura
- Instale as versões estáveis atuais e compatíveis entre si, e mantenha o lockfile no repositório. Consulte a documentação da versão instalada do Phaser em vez de confiar na memória.
- Não adicione outras dependências sem perguntar.

## Estrutura

```
src/
  main.ts            configuração do Phaser
  scenes/            uma classe por cena
  systems/           diálogo, salvamento, áudio, dicas, feitiços
  systems/spells/    reconhecedor de gestos, sem depender do Phaser
  ui/                botões, caixa de fala, transições
  data/              falas, fases e configurações em JSON
public/assets/       imagens e sons
tests/
docs/
```

## Regras do projeto

- **Textos em JSON:** nenhuma fala fica dentro do código.
- **Nome da heroína:** digitado pela jogadora no começo e guardado só no aparelho, junto com o salvamento. As falas usam `{heroina}`, nunca o nome direto; "Nina" no roteiro é só exemplo.
  - De 2 a 12 caracteres: letras com acento, espaço, hífen e apóstrofo. Tirar espaços sobrando.
  - Campo vazio usa "Nina", que fica em `src/data/config.json`.
  - Um teste automático troca `{heroina}` por um nome de 12 letras largas (WWWWWWWWWWWW) e confere se todas as falas cabem em 2 linhas.
  - A heroína é sempre tratada no feminino.
- **Números de ajuste:** tempos, tolerâncias e velocidades ficam em `src/data/ajustes.json`.
- **Lógica separada:** reconhecimento de gestos, dificuldade e salvamento têm testes e não dependem de cena.
- **Offline:** nada é carregado da internet durante o jogo, nem fontes. Sem login, anúncios, compras, analytics ou links externos.
- **Salvamento:** `localStorage`, com versão no formato e `try/catch`. Um salvamento inválido volta ao início sem travar.

## Tela e toque

- Formato horizontal, base de 1280 × 720, com escala que preserva a proporção.
- Na vertical, mostrar "Vire o aparelho". No iPhone e no iPad não dá para contar com a trava de orientação.
- Botões com pelo menos 88 px na base de 1280 × 720 e longe das bordas arredondadas.
- Bloquear zoom, rolagem e seleção de texto na área do jogo.
- O áudio só começa depois do primeiro toque.
- No computador, também aceitar mouse e teclado.

## Regras para a jogadora

- Não existe "game over". Errar é engraçado e a tentativa recomeça na hora.
- Falas de no máximo 2 linhas, em português do Brasil. Ela avança tocando.
- Toda instrução tem um desenho ou animação junto com o texto.
- Nada de sustos, sangue ou alguém machucado. O duelo é de tinta, luz e vento.
- Cor nunca é a única pista de um puzzle.

## Visual

- Desenho simples e colorido, contornos suaves, formas arredondadas.
- Heroína: menina de pele clara, cabelo castanho, sem óculos. **Bolsinha de lado** sempre visível, porque é o que a diferencia dos outros alunos. O cabelo pode ser solto ou rabo de cavalo.
- Leque dourado guardado na bolsinha. A magia dela deixa um rastro de arco-íris.
- A gata tem pelo castanho e usa uma bolsinha igual, em miniatura.
- Personagens e cenários originais. Não copiar o visual de filmes, séries ou outros jogos.
- Comece com desenhos feitos em código ou SVG. Cada imagem tem uma chave única, para ser trocada depois sem mexer nas cenas.
- Só usar imagens e sons próprios ou de uso livre. Registrar origem e licença em `docs/CREDITOS.md`.
