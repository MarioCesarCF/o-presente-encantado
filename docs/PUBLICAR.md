# Publicar e instalar

O jogo fica no GitHub Pages: gratuito e com HTTPS, que é obrigatório para funcionar offline.
Endereço: **https://mariocesarcf.github.io/o-presente-encantado/**

> No plano gratuito, o repositório precisa ser **público**. O código, o roteiro e o plano ficam
> visíveis. Não coloque nome completo, escola ou foto de criança em nenhum arquivo.

## Primeira vez

Rode no PowerShell, dentro da pasta do jogo.

1. Use a conta pessoal e confira se aparece `MarioCesarCF`. Se aparecer outra, pare.

   ```powershell
   $env:GH_CONFIG_DIR = "C:/Users/Europa/.config/gh-pessoal"; gh auth status
   ```

2. Crie o repositório, ainda vazio.

   ```powershell
   gh repo create MarioCesarCF/o-presente-encantado --public
   ```

3. Ligue o GitHub Pages com publicação automática.

   ```powershell
   gh api -X POST repos/MarioCesarCF/o-presente-encantado/pages -f build_type=workflow
   ```

   Pelo site: *Settings → Pages → Source → GitHub Actions*.

4. Envie o jogo.

   ```powershell
   git remote add origin git@github.com:MarioCesarCF/o-presente-encantado.git
   ```

   ```powershell
   git push -u origin main
   ```

5. Acompanhe na aba *Actions*. Quando "Publicar" ficar verde, o jogo está no ar.

## Próximas versões

Todo push na `main` testa e publica. Se um teste falhar, a versão que está no ar continua.
O jogo instalado procura a versão nova quando abre com internet e só troca na tela de título.

## Instalar

### Celular Android (o Motorola)

1. Abra o endereço no **Chrome**, com internet.
2. Espere aparecer **"Pronto para jogar offline"** na tela de título.
3. Toque em **Instalar**, na tela de título, e confirme. Se o botão mostrar um passo a passo, siga-o:
   menu ⋮ → **Adicionar à tela inicial** → **Instalar**.
4. Abra pelo ícone uma vez, ainda com internet.

### iPhone ou iPad

1. Abra no **Safari** e toque em Compartilhar → **Adicionar à Tela de Início**. O botão
   **Instalar** da tela de título mostra esses passos; no iPhone, nenhum site consegue instalar sozinho.
2. Abra pelo ícone, com internet, e espere "Pronto para jogar offline". O jogo instalado guarda o
   progresso separado do Safari.

### Computador

No Chrome ou no Edge, use o botão **Instalar** da tela de título ou o da barra de endereço.

## Teste em modo avião

Fase 0: passou no Motorola em 26/12/2026. Repita a lista quando mudar algo da instalação.

- [ ] Fechar o jogo e ligar o modo avião, com o Wi-Fi também desligado
- [ ] Abrir pelo ícone: a tela de título aparece em tela cheia
- [ ] Tocar em Jogar e avançar algumas falas
- [ ] Fechar o jogo no meio da conversa, tirando-o dos aplicativos recentes
- [ ] Abrir de novo e tocar em Continuar: volta na mesma fala
- [ ] Ligar e desligar o som

## Testar em casa, sem publicar

`npm run dev` mostra um endereço "Network" para abrir no celular, na mesma rede. Serve para jogar com
internet; instalar e jogar offline só funcionam na versão publicada.

## Se der errado

- **Não aparece "Pronto para jogar offline":** confira se o endereço começa com `https://` e se não é
  uma aba anônima.
- **Versão antiga:** abra com internet, espere alguns segundos na tela de título, feche e abra de novo.
- **O progresso sumiu:** limpar os dados do Chrome apaga o salvamento, que só existe no aparelho.
