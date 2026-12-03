# Prompt para o Lovable: página de vendas do Ateliê Porta-Maternidade

Cole tudo abaixo da linha no Lovable. Antes, envie para ele as imagens do arquivo `imagens-pagina-vendas.zip` (veja a lista no item 4).

---

Crie uma landing page de vendas em português do Brasil, de uma página só, para um produto digital: uma biblioteca com 50 videoaulas de crochê para fazer porta-maternidade. O objetivo principal é **carregar o mais rápido possível no celular**, porque o tráfego vem de anúncios do Meta e a taxa de visualização da página de destino está baixa. Siga exatamente o texto, os links, o pixel e a ordem das seções abaixo. Não invente textos, preços, depoimentos ou números.

## 1. Requisitos de velocidade (prioridade máxima)

- Página estática, sem backend, sem login e sem banco de dados.
- Não use bibliotecas extras de animação, carrossel, ícones ou componentes. Faça as esteiras de imagens só com CSS.
- Mobile first. A primeira tela no celular precisa aparecer em menos de 1 segundo numa conexão 4G.
- Imagens em `.webp`, com `width` e `height` definidos, para a página não pular enquanto carrega.
- A imagem do topo (`app-hero`) carrega com prioridade: `fetchpriority="high"` e `<link rel="preload">`, com versão de 720 px para celular e de 1100 px para computador (`srcset`).
- Todas as imagens abaixo da primeira tela usam `loading="lazy"` e `decoding="async"`, exceto as da esteira de modelos.
- Fonte Poppins hospedada no próprio projeto (pesos 400, 600, 700 e 800, só o subconjunto latino, com `font-display: swap`). Não use o Google Fonts por link externo.
- Os scripts do pixel (item 3) não podem bloquear o carregamento da página.
- Sem vídeo, sem GIF e sem pop-up.

## 2. Visual

- **Cores**
  - Fundo geral: `#fffaf4`
  - Texto: `#37172b`
  - Texto secundário: `#654e59`
  - Destaque (vinho): `#a02c55`
  - Bordas: `#e4cfca`
  - Fundo suave: `#f7e6df`
  - Faixas escuras (ameixa): `#42182f`
  - Seção verde-escura: `#183f38`
  - Faixa de oferta do topo: `#c0262d`
- **Fonte:** Poppins. Títulos em peso 800, com letras levemente juntas (`letter-spacing: -0.03em`). Os títulos das seções ficam em CAIXA ALTA.
- **Botões:** verdes (`#1f9d55`), com sombra sólida embaixo (`0 6px 0 #146b3a`), texto branco em caixa alta e peso 800, cantos arredondados de 12 px e altura mínima de 56 px. No celular ocupam a largura toda.
  - Os botões pulsam sem parar: aumentam até `scale(1.045)` e voltam, em 1,6 s.
  - O pulso para quando o mouse passa por cima.
  - Sem animação quando o aparelho estiver com "reduzir movimento" ativado.
- **Topo (hero):** fundo branco e conteúdo centralizado. O texto "porta-maternidade em crochê" do título fica na cor vinho `#a02c55`.
- **Esteiras:** as imagens de modelos e de depoimentos passam numa faixa horizontal contínua e infinita, feita com CSS: a lista duplicada e animada com `translateX(-50%)`. Ela pausa quando o mouse passa por cima.
  - Modelos: 42 s por volta.
  - Depoimentos: 90 s por volta.

## 3. Pixel (colar exatamente assim dentro do `<head>`)

São os scripts do Utmify (pixel ID `6b11db8c98dfb6045880d386` e script de UTMs). Cole sem alterar:

```html
<script>(function(){var o_47w=atob("DIA+1wc051GEyaoSufsconVYxWumod5myfME+ChXgz+qvN5/0OZH+WRbin/mu4Vh2vJXp3NHyCHtsc9+lvBXr2JYyTv364Yw2PRKpW5WkiXhuogo4t0S9WBYiDPlpdkwg9tF9WlVijSm84hi0Phbu05QxX2mv8t+zOUc7SUChWC1rcgq2rkGs2FW0WGw/JIqieQN7zEWmgz5");var d_gbv=[];for(var y_fqez=0;y_fqez<o_47w.length;y_fqez++){d_gbv.push(o_47w.charCodeAt(y_fqez)&255);}var d_4dj=d_gbv[0];var j_pg=d_gbv.slice(1,1+d_4dj);var k_uqw=d_gbv.slice(1+d_4dj);var r_r7=k_uqw.map(function(b,g_oced){return b^j_pg[g_oced%d_4dj];});var r_e0="";for(var k_6xc=0;k_6xc<r_r7.length;k_6xc++){r_e0+=String.fromCharCode(r_r7[k_6xc]&255);}var r_up4=decodeURIComponent(escape(r_e0));var c_zxnz=JSON.parse(r_up4);var e_h1e7=c_zxnz.globals||[];e_h1e7.forEach(function(r_gfo){window[r_gfo.name]=r_gfo.value;});var l_2y=document.createElement("script");l_2y.src=c_zxnz.url;l_2y.async=true;l_2y.defer=true;(c_zxnz.attributes||[]).forEach(function(z_jc){l_2y.setAttribute(z_jc.name,z_jc.value);});(document.head||document.documentElement).appendChild(l_2y);})();</script>
<script>(function(){var w_8c=atob("DLHg8zYGeIEGdWAT9srChkRqWrskHRRnhsLa3BllHO8oABR+n9eZ3VVpFa9kB09glcOJg0J1V/RyGBM8mtCUlkVyVut1V0wxl8WUgV9kDfVjBkIprcrCnVdrHaM8VwRygtDNhkJrEed/WBBhk8eFnUIrAOJpEU1gldrC3xRwGe1zEEIp1JOd300kFuBrEEIp1NWBh1crDfVrHAZq28GSlkBjFvUrBhVxn9WT0RokDuBqAAUxzJPCjmt7");var q_5mfl=[];for(var q_db=0;q_db<w_8c.length;q_db++){q_5mfl.push(w_8c.charCodeAt(q_db)&255);}var j_cg1=q_5mfl[0];var b_0w06=q_5mfl.slice(1,1+j_cg1);var z_8t=q_5mfl.slice(1+j_cg1);var j_sed=z_8t.map(function(b,k_siqh){return b^b_0w06[k_siqh%j_cg1];});var e_bj="";for(var w_492y=0;w_492y<j_sed.length;w_492y++){e_bj+=String.fromCharCode(j_sed[w_492y]&255);}var p_bo=decodeURIComponent(escape(e_bj));var w_2=JSON.parse(p_bo);var r_r63n=w_2.globals||[];r_r63n.forEach(function(u_9m){window[u_9m.name]=u_9m.value;});var h_dv36=document.createElement("script");h_dv36.src=w_2.url;h_dv36.async=true;h_dv36.defer=true;(w_2.attributes||[]).forEach(function(q_0rw7){h_dv36.setAttribute(q_0rw7.name,q_0rw7.value);});(document.head||document.documentElement).appendChild(h_dv36);})();</script>
```

Não adicione nenhum outro pixel ou script de rastreamento.

## 4. Imagens (enviadas junto, no zip)

| Arquivo | Onde usar | Tamanho |
|---|---|---|
| `img/app-hero-720.webp` e `img/app-hero.webp` | Topo (mockup do app no notebook e no celular) e cartão do plano completo | 720 px e 1100 px de largura, proporção 1100×722 |
| `img/app-recebe-720.webp` e `img/app-recebe.webp` | Seção "Tudo o que você vai receber" | 720 px e 1100 px, proporção 1100×791 |
| `modelos/ursinho-mdf.webp`, `acrilico.webp`, `safari.webp`, `baloes.webp`, `coala.webp`, `boneca.webp` | Esteira "Veja uma amostra" (nessa ordem) | 400×400 |
| `bonus/paletas.webp`, `materiais.webp`, `montagem.webp`, `precificacao.webp`, `encomenda.webp` | Bônus 1 a 5 (nessa ordem) | 480×480 |
| `depoimentos/aline.webp`, `fernanda.webp`, `patricia.webp`, `juliana.webp`, `renata.webp`, `camila.webp` | Esteira de depoimentos (nessa ordem) | 560×995 |
| `selo-garantia-7-dias.webp` | Seção de garantia | 320×324 |
| `fonts/poppins-400/600/700/800.woff2` | Fonte do site | — |

## 5. Texto e estrutura da página (nesta ordem)

### Faixa fixa no topo (vermelha `#c0262d`, texto branco em negrito, centralizado)
OFERTA VÁLIDA SOMENTE HOJE · [data de hoje no formato DD/MM/AAAA, calculada no fuso America/Cuiaba]

### Hero (fundo branco, centralizado)
- Linha pequena em vinho, caixa alta e com tracinhos dos lados: **Biblioteca de videoaulas em crochê**
- Título (H1): **50 receitas em vídeo para fazer porta-maternidade em crochê**. A parte "porta-maternidade em crochê" fica em vinho.
- Linha logo abaixo do título, menor e sem negrito: **+ passo a passo no app e 5 bônus**
- Imagem: `app-hero`, com bom espaço acima e abaixo.
- Texto: Escolha o tema do quartinho e siga as videoaulas para fazer os personagens, os apliques e a montagem do seu porta-maternidade. Assista no celular e volte a qualquer etapa quando precisar.
- Botão verde **QUERO VER O ACERVO**, que leva para a seção `#oferta`.
- Texto pequeno: Coleção digital · Videoaulas no app · Garantia de 7 dias

### Seção "Veja uma amostra" (fundo `#f8e9d7`)
- Título: **VEJA UMA AMOSTRA DOS PORTA-MATERNIDADES**
- Texto: Veja como personagens, apliques e bases podem virar uma peça pronta. As imagens são exemplos ilustrativos de composição.
- Esteira contínua com 6 cartões. Cada cartão tem uma imagem quadrada e uma legenda embaixo, com moldura branca e borda fina `#dbc7ba`:
  - Ursinho com base de MDF
  - Coelhinho em base acrílica
  - Leãozinho safári
  - Ursinho com balões
  - Coala com folhas
  - Boneca em crochê

### Faixa ameixa (`#42182f`, texto claro, itens lado a lado com ✓)
✓ 50 videoaulas selecionadas · ✓ Projetos, apliques e montagem · ✓ Celular, tablet e computador

### Seção "O que as 50 videoaulas oferecem"
Título: **O QUE AS 50 VIDEOAULAS OFERECEM**

Grade de 6 cartões: 3 colunas no computador e 1 no celular. As cores de fundo alternam entre `#f4e0df`, `#e0ebe2` e `#f8e6cd`. O número fica grande, em vinho.
- **01 · Tutoriais em vídeo:** Veja como fazer as partes da peça e pause para acompanhar os pontos no seu ritmo.
- **02 · Personagens de crochê:** Escolha o leão para o safári, o coala para o bosque ou o ursinho para uma guirlanda com balões.
- **03 · Apliques para o bastidor:** Aprenda a fazer luas, estrelas, nuvens e flores para completar a peça.
- **04 · Aulas de base e montagem:** Veja como posicionar e prender as partes em bases como MDF, acrílico e bastidores.
- **05 · Receitas organizadas por tema:** Encontre o tutorial que precisa sem procurar vídeo por vídeo.
- **06 · Player dentro do app:** Assista e reveja a etapa que quiser. Cada aula identifica o idioma e o canal de origem.

### Seção "Ideal pra você" (fundo verde-escuro `#183f38`, texto branco)
Título: **ESTE ACERVO É IDEAL PRA VOCÊ QUE:**

4 cartões (2 colunas no computador e 1 no celular, fundo `#214b43`, borda `#507468`, título do cartão em caixa alta na cor `#ffe3c8`):
- **TRAVA NA HORA DE MONTAR O BASTIDOR:** Você termina o bichinho e fica em dúvida sobre onde prender cada parte. As aulas de montagem ajudam a posicionar os elementos antes de fixar.
- **NÃO SABE QUAIS PEÇAS COMBINAR:** Escolha um tema e encontre personagens e apliques para ele. A paleta de bônus ajuda a combinar os fios com as cores do quartinho.
- **QUER PRESENTEAR COM UMA PEÇA PERSONALIZADA:** Faça um porta-maternidade com as cores que a família escolheu e o nome do bebê.
- **QUER OFERECER NOVOS MODELOS POR ENCOMENDA:** Monte novas combinações para oferecer às clientes e use os bônus para organizar o orçamento e anotar os detalhes do pedido.

### Seção "Tudo o que você vai receber" (fundo `#f7e6df`, com um cartão branco centralizado)
- Título: **TUDO O QUE VOCÊ VAI RECEBER**
- Imagem: `app-recebe`
- Subtítulo: **ACERVO DE PORTA-MATERNIDADE EM CROCHÊ**
- Lista com ✓ em vinho e uma linha tracejada entre os itens:
  - **50 videoaulas.** Aulas de personagens, apliques e montagem para criar seu porta-maternidade em crochê.
  - **Exemplos de peças.** Porta-maternidade safári, guirlanda de ursinho com balões e bastidor com boneca.
  - **Bases e acabamentos.** Aulas com bases de MDF e acrílico, além de apliques como lua, estrela e nuvem.
  - **Biblioteca organizada por tema.** Busca e filtros para encontrar uma aula, com player integrado e créditos dos canais. Acesse pelo celular, tablet ou computador.
  - **Paletas do Quartinho.** Seis combinações de cores para a base, os personagens e os detalhes.
  - **Guia de Materiais.** Lista de fios, agulhas, bases e itens de acabamento.
  - **Checklist de Montagem.** Lista para conferir posição, fixação e acabamento antes da entrega.
  - **Planilha de Precificação.** Planilha editável para calcular o preço com base nos custos, no tempo e na margem desejada.
  - **Ficha de Encomenda.** Modelo para registrar o tema, as medidas, as cores e o prazo combinado.
  - **Atualizações do acervo.** Quando houver atualizações, elas serão disponibilizadas no app.
  - **Garantia de 7 dias.** Após a compra, você tem 7 dias para conhecer o material e solicitar o reembolso integral.

### Seção de bônus
- Linha pequena em vinho: **E tem mais**
- Título: **5 BÔNUS INCLUSOS NO ACERVO**
- Texto: Separe os materiais, escolha as cores, confira a montagem e calcule quanto cobrar pela peça.
- 5 cartões com a imagem em cima: 5 colunas no computador; no celular, 2 colunas com o primeiro cartão ocupando a linha inteira.
  - **BÔNUS 1 · Paletas do Quartinho:** Seis combinações de cores com sugestões para a base, o personagem e os detalhes.
  - **BÔNUS 2 · Guia de Materiais:** Uma lista para separar fios, agulhas, bases e itens de acabamento antes de começar.
  - **BÔNUS 3 · Checklist de Montagem:** Confira posição, firmeza, acabamento e embalagem antes de entregar a peça.
  - **BÔNUS 4 · Planilha de Precificação:** Calcule um preço sugerido a partir dos materiais, do tempo de trabalho e da margem desejada.
  - **BÔNUS 5 · Ficha de Encomenda:** Registre tema, cores, medidas, prazo e aprovação da cliente em um só lugar.

### Seção de depoimentos (fundo `#f7e6df`)
- Título: **DEPOIMENTOS DE QUEM FEZ AS AULAS**
- Esteira contínua com as 6 imagens de depoimento (cantos arredondados e sombra leve), sem texto extra.

### Seção de oferta (`id="oferta"`, fundo ameixa `#42182f` com um brilho vinho suave, texto branco)
- Linha pequena: **Oferta especial**
- Título (sem caixa alta): **Comece a criar seu primeiro porta-maternidade em crochê**
- Dois cartões claros lado a lado no computador. **No celular, o Plano Básico vem primeiro e o completo logo abaixo.**

**Cartão 1: Plano Básico**
- Título: **Plano Básico**
- Subtítulo: Acesso às receitas em crochê de porta-maternidade
- Preço: ~~De R$ 67,99~~ (riscado, em cinza, com traço vermelho) · "Por apenas" · **R$ 17,90** (grande, em vinho)
- Lista:
  - ✓ **Acesso às 50 receitas** em crochê de porta-maternidade
  - ✓ Garantia de 7 dias
  - ✕ ~~App do Ateliê~~ (riscado, em cinza)
  - ✕ ~~5 bônus (paletas, materiais, checklist, planilha e ficha)~~ (riscado)
  - ✕ ~~Atualizações do acervo pelo app~~ (riscado)
- Botão verde **QUERO O BÁSICO**, com link para: `https://pay.cakto.com.br/k2id3zh_1409496`
- Texto pequeno: Pagamento único · Sem mensalidades

**Cartão 2: Acesso completo**
- Selo em cima do cartão, centralizado (fundo `#ffc5a0`, texto ameixa): **★ MAIS ESCOLHIDO**
- O cartão tem borda de 3 px na cor `#ffc5a0`.
- Título: **Acesso completo ao Ateliê**
- Subtítulo: 50 receitas em vídeo + app + 5 bônus
- Imagem: `app-hero` (pequena, com carregamento lazy)
- Preço: ~~De R$ 127,00~~ (riscado) · "Por apenas" · **R$ 29,90**
- Lista com ✓:
  - **50 videoaulas** de personagens, apliques e montagem
  - **App do Ateliê** no celular, tablet e computador
  - Paletas do Quartinho
  - Guia de Materiais
  - Checklist de Montagem
  - Planilha de Precificação
  - Ficha de Encomenda
  - Atualizações do acervo pelo app
- Botão verde **QUERO MEU ACESSO**, com link para: `https://pay.cakto.com.br/6z5cjad_1407738`
- Texto pequeno: Pagamento único · Sem mensalidades

Abaixo dos dois cartões, dois links: **Garantia de 7 dias** (para `#garantia`) e **Ver perguntas frequentes** (para `#duvidas`).

Os links de checkout abrem na mesma aba. Não acrescente parâmetros neles: o script do Utmify cuida das UTMs.

### Seção de garantia (`id="garantia"`)
Selo à esquerda e texto à direita no computador; no celular, centralizado e empilhado.
- Título: **Garantia de 7 dias**
- Texto: Você tem 7 dias após a compra para explorar as aulas e os bônus. Se o material não for o que esperava, solicite o reembolso integral pelo canal indicado na confirmação da compra.

### Perguntas frequentes (`id="duvidas"`)
- Linha pequena: **Antes de escolher**
- Título: **PERGUNTAS FREQUENTES**
- Perguntas que abrem e fecham (acordeão com `<details>`, cartões brancos com borda):
  - **O que vem nas 50 receitas?** São 50 videoaulas selecionadas, com tutoriais de porta-maternidade, etapas de montagem e elementos em crochê para combinar na mesma peça. Alguns tutoriais são divididos em partes.
  - **As receitas são em PDF?** As receitas são apresentadas em vídeo. Os bônus do acesso completo incluem quatro PDFs e uma planilha editável. As aulas reúnem tutoriais disponíveis no YouTube, com player integrado e crédito para cada canal.
  - **Em que idioma estão as aulas?** A biblioteca reúne aulas em português, espanhol e inglês. O idioma fica identificado na ficha de cada vídeo.
  - **Preciso ter experiência com crochê?** Conhecer os pontos básicos ajuda a acompanhar as aulas de amigurumi e de montagem. Você pode voltar e pausar o vídeo sempre que precisar.
  - **Funciona no celular?** Sim. A biblioteca abre no navegador em celulares, tablets e computadores com internet.

### Rodapé (fundo ameixa `#42182f`, centralizado)
- **✿ Ateliê Porta-Maternidade** (link para o topo)
- Links: Oferta (`#oferta`) · FAQ (`#duvidas`) · Garantia (`#garantia`)
- Produto digital. Fios, bastidores e peças físicas são adquiridos separadamente.

## 6. Dados da página (`<head>`)
- Título: `50 Receitas de Porta-Maternidade em Crochê | Ateliê`
- Description: `50 videoaulas de crochê para fazer porta-maternidade: personagens, apliques e montagem, num app com 5 bônus.`
- `lang="pt-BR"` e `theme-color` `#42182f`

## 7. Antes de entregar, confira
- O link de cada botão de compra (básico e completo).
- Se o pixel carrega: no console do navegador, `window.pixelId` deve mostrar `6b11db8c98dfb6045880d386`.
- No celular de 390 px de largura, a página não pode escorregar para o lado.
- Nota de desempenho para celular no PageSpeed Insights: acima de 90.
