# Sabor de Casa — site de encomendas

Site estático (HTML + CSS + JavaScript puro), mobile-first, pronto para o Netlify.
Cardápio com filtros, carrinho salvo no navegador, Pão da Quinta com data
automática e envio da encomenda organizada pelo WhatsApp.

## Como editar o conteúdo

**Edite só `js/config.js`.** Tudo que é temporário está marcado com `[EDITAR]`:

| O quê | Onde no `config.js` |
|---|---|
| Nome, slogan, cidade, logotipo, endereço do site | `negocio` |
| Número do WhatsApp (só números: `55` + DDD + número) | `contato.whatsapp` |
| Instagram (sem @) e horário de atendimento | `contato` |
| Antecedência, formas de pagamento, retirada/entrega | `encomendas` |
| Prazo de reserva e fotos do Pão da Quinta | `paoDaQuinta` |
| Categorias, produtos, preços, sabores, imagens | `categorias`, `produtos` |
| Galeria e fotos da seção do Instagram | `galeria`, `instagramFotos` |
| Depoimentos reais (a seção fica oculta enquanto a lista estiver vazia) | `depoimentos` |
| Foto da família | `sobre.fotoFamilia` |
| Meta Pixel e Google Analytics | `rastreamento` |

- **Preço**: um número (`4.5`) ou `null`. Com `null` aparece “Consulte o valor”.
- **Fotos**: coloque os arquivos em `assets/img/` (de preferência `.webp` ou `.jpg`
  com até ~1000 px de largura) e informe o caminho no produto.
- As fotos atuais são **ilustrativas** (Wikimedia Commons e Unsplash). Os créditos estão em
  `creditos.html`. Quando trocar todas pelas fotos reais, pode apagar essa página e o link no rodapé.

Também precisam ser editados à mão, em `index.html` (são lidos pelo WhatsApp/Google
antes do JavaScript rodar): `<title>`, `meta description`, as tags `og:*` e o
endereço `https://seu-site.netlify.app`. Troque o mesmo endereço em `robots.txt` e `sitemap.xml`.

## Publicar no Netlify

1. Em *Add new site → Import from Git*, escolha este repositório.
2. **Base directory:** `sabor-de-casa` · **Publish directory:** `sabor-de-casa` (ou `.` com base definida) · sem comando de build.
3. Ou arraste a pasta `sabor-de-casa` em *Netlify Drop* (app.netlify.com/drop).

## Rastreamento

`js/analytics.js` só carrega o Meta Pixel / GA4 se os IDs estiverem preenchidos.
Eventos: `ViewContent` (produto visto), `AddToCart`, `InitiateCheckout` (abrir a
encomenda), `Contact` (abrir o WhatsApp). **`Purchase` é bloqueado de propósito**:
abrir o WhatsApp não é venda confirmada. Para ver os eventos no console, abra o site com `?debug=1`.

## Testar localmente

```bash
cd sabor-de-casa && python3 -m http.server 8000
# abra http://localhost:8000
```
