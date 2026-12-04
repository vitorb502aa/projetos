# Essenza Estética Avançada — site institucional

> **Versão de demonstração comercial.** Nome, telefone, endereço, Instagram, horários e imagens são **ilustrativos** até que a clínica envie os dados reais. Os depoimentos são espaços reservados e não há avaliações nem resultados inventados.

Site estático: HTML, CSS e JavaScript puros, sem dependências e sem etapa de build. Pronto para publicar em qualquer hospedagem (Netlify, Vercel, GitHub Pages, Hostinger, servidor próprio).

## Como abrir

```bash
cd essenza
python3 -m http.server 8000
# acesse http://localhost:8000
```

Ou abra o `index.html` direto no navegador.

## Estrutura

```
essenza/
├── index.html          # Estrutura e textos das seções
├── css/style.css       # Identidade visual, animações e layout responsivo
├── js/config.js        # ⭐ DADOS DA CLÍNICA: edite aqui
├── js/main.js          # Interações (menu, FAQ, galeria, filtros, WhatsApp, SEO)
├── assets/
│   ├── favicon.svg
│   └── img/            # Fotografias otimizadas (WebP)
├── robots.txt
└── sitemap.xml
```

## Personalização (js/config.js)

Tudo o que muda de uma clínica para outra fica em **um único arquivo**:

| Campo | O que controla |
|---|---|
| `demo` | `true` mostra a faixa "Demonstração comercial" e os avisos. Mude para `false` ao publicar com os dados reais. |
| `clinic.name`, `fullName`, `descriptor`, `slogan` | Nome no logotipo, no rodapé e nos textos |
| `clinic.whatsappNumber` | Número usado em **todos** os botões de agendamento (formato `55DDDNÚMERO`) |
| `clinic.whatsappMessage` | Mensagem que chega pré-preenchida no WhatsApp |
| `clinic.instagramHandle` / `instagramUrl`, `email`, `phoneDisplay` | Contatos |
| `clinic.address`, `clinic.hours` | Endereço (com link para o Google Maps) e horário de funcionamento |
| `clinic.technicalLead` | Responsável técnico exibido no rodapé |
| `colors` | Paleta da marca (aplicada automaticamente às variáveis CSS) |
| `procedures` | Cards de procedimentos: nome, categoria, descrição, imagem e texto alternativo. Os filtros por categoria são gerados automaticamente. |
| `faq` | Perguntas e respostas do FAQ |

Cada card de procedimento abre o WhatsApp com uma mensagem que já cita o procedimento escolhido.

### Antes de publicar com os dados reais

1. Preencha `js/config.js` e mude `demo: false`.
2. Troque as fotos de `assets/img/` por fotos da clínica, mantendo os mesmos nomes (ou altere os caminhos).
3. Insira os depoimentos reais **autorizados** na seção `#depoimentos` do `index.html` e remova a classe `test-card--placeholder` e a etiqueta "Espaço reservado".
4. Ajuste o domínio em `index.html` (`canonical`), `robots.txt` e `sitemap.xml`.

## Recursos

- Layout responsivo (celular, tablet, desktop) e menu mobile em tela cheia
- Botão flutuante de WhatsApp e botões de conversão em todas as seções
- Navegação suave com destaque do item ativo no menu
- Filtro de procedimentos por categoria
- FAQ em acordeão acessível (teclado e leitores de tela)
- Galeria com ampliação (setas do teclado, deslizar no celular, Esc para fechar)
- Animações de entrada suaves, que respeitam `prefers-reduced-motion`
- SEO: título, descrição, Open Graph, URL canônica, `robots.txt`, `sitemap.xml` e dados estruturados (JSON-LD `BeautySalon`) gerados a partir da configuração
- Imagens em WebP com carregamento sob demanda (*lazy loading*)

## Créditos das imagens

Fotografias de demonstração obtidas no [Unsplash](https://unsplash.com) (Licença Unsplash, uso comercial permitido). Recomenda-se substituí-las por fotos reais da clínica.
