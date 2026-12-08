# Almeida's — site de encomendas

Site estático (HTML + CSS + JavaScript puro), mobile-first, pronto para o Netlify.
Apresenta as opções (salgados fritos e assados, tortas, pudins e pão da sexta)
e leva o cliente ao WhatsApp com uma mensagem pronta pelos botões
“Faça sua encomenda”. O Pão da Sexta tem reserva com data automática.

## Como editar o conteúdo

**Edite só `js/config.js`.** Tudo que é temporário está marcado com `[EDITAR]`:

| O quê | Onde no `config.js` |
|---|---|
| Nome, slogan, cidade, logotipo, endereço do site | `negocio` |
| Número do WhatsApp (só números: `55` + DDD + número) | `contato.whatsapp` |
| Instagram (sem @) e horário de atendimento | `contato` |
| Antecedência, formas de pagamento, retirada/entrega (usados no FAQ) | `encomendas` |
| Prazo de reserva e fotos do Pão da Sexta | `paoDaSexta` |
| Grupos de produtos, itens de cada grupo e fotos | `categorias` |
| Galeria e fotos da seção do Instagram | `galeria`, `instagramFotos` |
| Depoimentos reais (a seção fica oculta enquanto a lista estiver vazia) | `depoimentos` |
| Foto da família | `sobre.fotoFamilia` |
| Meta Pixel e Google Analytics | `rastreamento` |

- **Itens**: para incluir ou tirar um salgado, torta ou pudim, edite a lista `itens` do grupo.
- **Fotos**: coloque os arquivos em `assets/img/` (de preferência `.webp` ou `.jpg`
  com até ~1000 px de largura) e informe o caminho em `imagem`.
- As fotos atuais são **ilustrativas** (Wikimedia Commons e Unsplash). Os créditos estão em
  `creditos.html`. Quando trocar todas pelas fotos reais, pode apagar essa página e o link no rodapé.

Também precisam ser editados à mão, em `index.html` (são lidos pelo WhatsApp/Google
antes do JavaScript rodar): `<title>`, `meta description`, as tags `og:*` e o
endereço `https://seu-site.netlify.app`. Troque o mesmo endereço em `robots.txt` e `sitemap.xml`.

## Design

Versão divertida (2026-12): topo marrom com borda “derretendo” no creme, tipografia arredondada Bagel Fat One + Outfit. Paleta oficial: #543322 (marrom), #C58B32 (caramelo), #FFF5E5 (creme), #181818 (quase preto) e #FFFFFF — definida no topo de css/styles.css. Os produtos aparecem como **fotos recortadas, sem fundo** (`assets/png/*.webp`, com transparência), flutuando sobre a página. “Nossas opções” é um carrossel com abas, setas e arraste no celular (moldura vermelha inclinada), seguido de fitas com os nomes dos itens, Pão da Sexta em caramelo com contagem regressiva real, grade de eventos com cards bege, barra fixa “Faça sua encomenda” no celular e botão flutuante no desktop.

**Trocar as fotos recortadas:** cada categoria em `js/config.js` tem o campo `recorte`. Use uma foto real do produto com fundo removido (PNG ou WebP transparente — ex.: remove.bg, Canva “Removedor de fundo” ou o app de Fotos do celular) e salve em `assets/png/`. As fotos recortadas atuais derivam das fotos ilustrativas listadas em `creditos.html`.

Movimento e detalhes seguem as skills de Emil Kowalski guardadas em `.claude/skills/` (ver `.claude/skills/pagina-de-vendas/SKILL.md`): só `transform`/`opacity`/`clip-path`, curvas fortes, hover só em mouse, `prefers-reduced-motion` respeitado.

## Publicar no Netlify

1. Em *Add new site → Import from Git*, escolha este repositório.
2. **Base directory:** `sabor-de-casa` · **Publish directory:** `sabor-de-casa` (ou `.` com base definida) · sem comando de build.
3. Ou arraste a pasta `sabor-de-casa` em *Netlify Drop* (app.netlify.com/drop).

## Rastreamento

`js/analytics.js` só carrega o Meta Pixel / GA4 se os IDs estiverem preenchidos.
Eventos: `ViewContent` (grupo de produtos visto) e `Contact` (clique em qualquer
botão de WhatsApp: encomenda, reserva do pão, orçamento ou dúvida). **`Purchase` é bloqueado de propósito**:
abrir o WhatsApp não é venda confirmada. Para ver os eventos no console, abra o site com `?debug=1`.

## Testar localmente

```bash
cd sabor-de-casa && python3 -m http.server 8000
# abra http://localhost:8000
```
