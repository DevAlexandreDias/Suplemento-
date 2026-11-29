# Ímpeto — e-commerce de suplementos com embalagens 3D (protótipo)

Protótipo navegável de loja de suplementos com hero cinematográfico em WebGL, catálogo com
busca e filtros, página de produto com visualizador 3D e checkout demonstrativo.

> **Marca e dados demonstrativos.** "Ímpeto" é uma marca fictícia. Produtos, preços, estoques e
> tabelas nutricionais são ilustrativos e estão marcados assim na interface. Nenhum pedido ou
> pagamento é processado.

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # gera dist/ (site estático, pode ir para qualquer hospedagem)
npm run preview
```

Node 20+ recomendado.

## Stack

| Camada | Escolha | Por quê |
| --- | --- | --- |
| App | React 19 + TypeScript + Vite | SPA estática, build rápido |
| Rotas | React Router (HashRouter) | funciona em hospedagem estática sem configuração de servidor |
| 3D | three.js + React Three Fiber + Drei | embalagens, luz de estúdio, sombra de contato |
| Rolagem | GSAP + ScrollTrigger | cena do hero, troca de linhas, revelações |
| Microinterações | Motion | carrinho, menus, filtros, troca de página |
| Estado | Zustand (carrinho persistido no navegador) | leve, sem boilerplate |
| Estilo | CSS Modules + tokens em `src/styles/tokens.css` | sem framework de CSS |
| Fonte | Archivo variável (peso e largura), servida localmente | a largura é o principal recurso de hierarquia |

O código 3D fica em chunks separados (`three`), carregados só no hero e na página de produto.

## Estrutura

```
src/
  data/products.ts      catálogo demonstrativo (trocar pelos dados reais)
  data/faq.ts, site.ts  dúvidas, contato, políticas
  three/
    Packaging.tsx       pote, frasco e coqueteleira procedurais + rótulos
    labelTexture.ts     rótulo desenhado em canvas a partir dos dados do produto
    HeroScene.tsx       cena do hero (giro automático, arraste, rolagem, luz por linha)
    ProductViewer.tsx   visualizador da página de produto (giro, zoom, ângulos, teclado)
    RenderStage.tsx     palco usado para gerar as imagens do catálogo
    stage.ts            estado compartilhado rolagem ↔ 3D e roteiro das linhas
  pages/                Home, Loja, Produto, Marca, Dúvidas, Checkout, Políticas, 404
  components/           Header (mega menu, menu mobile), busca, carrinho, cards, etc.
scripts/
  render-products.mjs   gera public/renders/*.webp a partir do modelo 3D
```

## Imagens de produto

As fotos do catálogo são renderizadas do próprio modelo 3D, com fundo transparente:

```bash
npm run dev
node scripts/render-products.mjs http://127.0.0.1:5173            # só as que faltam
FORCE=1 node scripts/render-products.mjs http://127.0.0.1:5173    # todas
```

Requer Google Chrome (`CHROME=/caminho/do/chrome` para outro executável).

## Teste de fluxo

`npm run test:fluxo` (com `npm run dev` rodando) percorre loja, busca sem acento, filtro,
página de produto, carrinho e checkout com validação, e aponta erros de console.

## Para virar a loja real

1. **Dados:** substituir `src/data/products.ts` pelos produtos reais (ou ligar a uma API/CMS).
2. **Rótulos:** trocar o desenho em `labelTexture.ts` pela arte final aprovada (PNG/WebP com a
   mesma proporção) ou por modelos GLB das embalagens.
3. **Fotos:** usar fotografia real em WebP/AVIF quando existir; o componente `ProductImage`
   centraliza isso.
4. **Checkout:** integrar gateway (Pix, cartão, boleto), cálculo de frete e ViaCEP.
5. **Conteúdo legal:** políticas de privacidade (LGPD), trocas, termos, CNPJ e contatos.

## Acessibilidade e desempenho

- Navegação completa por teclado, link "Pular para o conteúdo", foco preso em painéis e devolvido ao fechar.
- `prefers-reduced-motion` respeitado; botão para pausar o movimento automático do hero.
- Alternativas ao arraste: botões de giro, ângulos prontos e zoom por botão ou teclado.
- Sem WebGL: o site usa as imagens renderizadas (2.5D) no lugar das cenas.
- A renderização 3D pausa quando a cena sai da tela; densidade de pixels e partículas reduzidas em aparelhos modestos.

## Publicar no GitHub Pages

O site é servido pela branch `gh-pages`, que guarda só o build (o código-fonte fica na `main`).
Para atualizar: `npm run deploy` (gera o build e envia a pasta `dist/` para a `gh-pages`).
