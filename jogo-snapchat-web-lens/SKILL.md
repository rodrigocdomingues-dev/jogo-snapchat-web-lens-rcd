---
name: jogo-snapchat-web-lens
description: Cria, testa, empacota e publica jogos 2D no Snapchat como Web Lens (HTML5 em .zip), sem abrir o Lens Studio. Use sempre que a pessoa falar em jogo, filtro ou lente de jogo para o Snapchat, Web Lens, converter para o Snapchat um jogo que ela já tem (Effect House, canvas, HTML5), publicar ou atualizar uma lente web, ou ligar a monetização dela, mesmo que não cite "Web Lens".
---

# Jogo 2D para Snapchat (Web Lens)

Um Web Lens é um site estático que roda dentro do Snapchat. Basta HTML, CSS e JavaScript
num .zip: não precisa do Lens Studio.

## Antes de começar

Confirme que o jogo cabe no formato. O Web Lens não mostra a câmera e não tem microfone,
sensores, digitação confiável nem internet. Jogo que depende de rosto, voz ou movimento do
aparelho pede uma lente do Lens Studio, não um Web Lens.

Converta apenas jogos que a pessoa criou ou tem direito de usar. Se o pedido for copiar o
jogo de outra pessoa, proponha um jogo original com nome, arte e fases próprios.

As regras da Snap mudam. Com o CLI instalado (`npm i -g @snap/easylens-cli`),
`easylens docs web-lenses` mostra o guia atual sem login; leia antes de confiar nos limites
daqui. Sem o CLI: https://developers.snap.com/web-lenses

## Limites (conferir no guia)

- `index.html` na raiz do zip, caminhos relativos, nada de CDN ou fonte remota.
- Zip de até 8 MB; `index.html` de até 1 MB.
- Todo arquivo precisa de referência escrita no projeto. Caminho montado em execução
  (`'./tex/' + nome`) é recusado pelo EasyLens; por isso o script gera `tex.js` com a lista.
- Nome da lente no site: até 18 caracteres. Conte antes.
- Prévia: vídeo mp4 720x1280 de 5 a 10 s. Ícone: PNG 512x512, sem texto.

## Fluxo

### 1. Criar o projeto
Copie `assets/exemplo` para a pasta do jogo. Ele traz:
- `web/engine.js`: tela lógica 720x1280, toque e arraste, laço e gancho de teste;
- `web/game.js`: um jogo mínimo completo para trocar pelo seu;
- `web/index.html`.

Imagens vão em `web/tex/*.png` e os nomes (sem `.png`) na lista `files` do jogo.

### 2. Escrever o jogo
O jogo é um objeto passado a `runGame`: `files`, `colors`, `init`, `step(dt)`, `draw`,
`down`/`move`/`up`, `demo(frame)` e `info()`. `demo` é um robô que joga sozinho e serve
para o teste e para a prévia.

A pessoa chega sem contexto, então dê uma instrução curta na própria tela.

**Onde pôr textos e botões.** Antes do primeiro toque, o Snapchat cobre o topo, as laterais
e cerca de 214 px (CSS) de baixo. Depois, só um quadrado de uns 64 px no canto superior
esquerdo. Mantenha instrução e controles na faixa central da tela, entre y 250 e y 950.

### 3. Testar no PC
Sirva a pasta `web` (`python -m http.server 8765 --bind 127.0.0.1 --directory web`) e abra
num navegador automatizado em 720x1280. Confira início, toque errado, derrota, vitória e
reinício, e olhe o console. Se o robô não consegue vencer, teste numa cópia temporária sem
o obstáculo. Depois pare o servidor.

### 4. Gerar o pacote
No navegador, capture 150 quadros e salve o retorno em `quadros.json`
(gravar o canvas com MediaRecorder costuma sair vazio em navegador de teste):

```js
async () => {
  await new Promise(r => setTimeout(r, 1000));
  const c = document.getElementById('app'), g = window.__game, out = [];
  for (let f = 0; f < 150; f++) { g.frame(1 / 30, f); out.push(c.toDataURL('image/jpeg', 0.9).split(',')[1]); }
  return out;
}
```

```bash
python <pasta-da-skill>/scripts/gerar_pacote.py <pasta-do-jogo> quadros.json
```

Precisa de Python com Pillow e do ffmpeg. Saem em `entrega/`: zip, ícone, prévia e
`quadros.png`. Olhe `quadros.png` e o ícone antes de enviar. O ícone é um recorte do
centro; ajuste com `--recorte esquerda,topo,direita,baixo`.

### 5. Publicar
Enviar para o celular e publicar são pedidos diferentes. **Só publique com o ok da pessoa**:
a lente fica pública no perfil dela. Login, senha e aceite de termos são sempre dela.

Pelo site (https://my-lenses.snapchat.com):
1. Web Lenses > Submit a new Web Lens > escolher a pasta.
2. Subir zip, nome, ícone e prévia > Save as Draft.
3. Esperar sair de "Processing" > abrir a lente > Publish > Public.
4. Conferir o status na lista de lentes.

Pelo CLI:
```bash
easylens auth login                      # a própria pessoa executa
easylens lens upload --zip X.zip --name "Nome" --icon icone.png --preview previa.mp4 --json
easylens lens push --conversation ID     # teste no celular, sem publicar
easylens lens publish --conversation ID --name "Nome" --wait --json   # só com ok
```

Dicas do CLI (observadas em uso, podem mudar):
- `lens publish --wait` pode estourar o tempo ou devolver erro 503 mesmo com a publicação
  em andamento. Não repita: confira com `easylens lens status ID` (processing > live) ou
  `easylens lens list --json`.
- `lens upload` às vezes volta sem resposta mas cria o rascunho: pegue o `conversation_id`
  em `lens list --json`.
- Publicar pelo CLI vai para a conta pessoal (pasta "Lens Studio"), não para as
  organizações e pastas criadas pelo site.
- `--payouts` pode exigir verificação de telefone. Nesse caso publique sem a opção e ligue
  o programa pelo site depois.

### 6. Monetização (opcional)
Só se a pessoa quiser. No site: abrir a lente publicada > Lens Creator Rewards > ligar o
programa > Save Changes > confirmar. Pelo CLI há `--payouts` e `easylens payouts status`.
A opção só liga depois que a lente está Published, e ligar costuma mandá-la de volta para
análise (em nosso uso voltou a Published no mesmo dia). Para conferir, a página da lente
mostra "Enrolled in Top Performer Payouts" quando está ligado.
Termos, formulários com dados pessoais e inscrições que tornem a lente exclusiva são
decisão dela. Não prometa ganhos: participar do programa não garante pagamento.

### 7. Atualizar
Web Lenses > Update an existing Lens > subir o zip novo > Update > confirmar em Update.
A versão antiga segue no ar até a análise terminar. No nosso uso, o CLI não listou lentes
criadas pelo site, então atualize essas pelo próprio site.

## Ao terminar
Informe separadamente: o que foi testado no PC, o que foi testado no celular, o que foi
enviado e o status de publicação. Teste no navegador não prova que funciona no Snapchat.
