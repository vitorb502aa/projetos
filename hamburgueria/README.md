# 🍔 Grill Mania · Cardápio Digital

Cardápio digital para uma hamburgueria artesanal. O cliente monta o pedido no celular e o envia pronto pelo WhatsApp da loja.
Site estático: só HTML, CSS e JavaScript puro, sem framework, sem build e sem servidor.

**Visual:** noite, fumaça e brasa. O topo é um carrossel de destaques: o lanche entra em três camadas (pão, recheio e base) e se monta no lugar, sobre fumaça animada e o nome da casa em letras gigantes. Abaixo, categorias com foto redonda e a grade de produtos. O carrinho é uma comanda de papel térmico (bordas serrilhadas, fonte de impressora, pontilhado entre item e preço) que vai sendo "impressa" a cada item.

> **Versão demonstrativa:** loja, produtos, preços, telefone e chave Pix são fictícios. As imagens são ilustrativas (Unsplash).

## Funcionalidades

- **Cabeçalho:** logotipo, banner, descrição, status *Aberto agora / Fechado* calculado pelo horário e pelo fuso da loja, tempo de entrega, taxa e pedido mínimo. Um toque abre os horários da semana, o endereço, o contato e as taxas por bairro.
- **Destaques:** carrossel no topo com setas, miniaturas, deslizar no celular e troca automática (pausa ao interagir e respeita "reduzir movimento").
- **Cardápio:** filtro por categoria (com "Todos") e busca sem diferenciar acentos, que funcionam juntos.
- **Cards** com foto, selo, descrição, preço e preço antigo riscado. Cada card mostra quantas unidades daquele produto já estão na comanda. Selos ("Mais pedido", "Novo") aparecem como carimbo.
- **Produto:** adicionais obrigatórios e opcionais, com escolha única ou múltipla e limites de mínimo e máximo. Também há observação (até 140 caracteres), quantidade e total atualizado na hora.
- **Comanda (carrinho):** alterar a quantidade e remover itens. Itens iguais (mesmas opções e mesma observação) são somados numa linha só.
- **Checkout:**
  - entrega ou retirada;
  - nome e endereço (bairro, rua, número, complemento e referência);
  - taxa fixa, taxa por bairro ou entrega grátis acima de um valor;
  - pagamento por Pix, cartão na entrega ou dinheiro;
  - troco com validação: o valor precisa ser maior que o total, ou o cliente marca "vou pagar o valor exato".
- **Validações:** campos obrigatórios, pedido mínimo e loja fechada (bloqueio opcional). Os erros aparecem destacados no próprio campo.
- **WhatsApp:** gera uma mensagem organizada com o número do pedido, os itens, os adicionais com preço, as observações, as quantidades, o subtotal, a taxa e o total. Inclui também a forma de pagamento, o troco e o endereço ou o local de retirada. Abre `https://wa.me/<número>?text=<mensagem codificada>` para o cliente revisar e enviar.
- **Privacidade:** não há cadastro nem pagamento online. Nome e endereço ficam só na memória da página e na mensagem enviada. Apenas os itens da comanda ficam salvos no navegador, e por até 6 horas.
- **Mobile first:** a tela de produto sobe de baixo (bottom sheet), o botão "voltar" do celular fecha a janela aberta e o layout respeita a área segura do iPhone. No computador, a comanda abre como gaveta lateral pelo botão do cabeçalho, que mostra o total. Também tem manifesto PWA (dá para adicionar à tela inicial).

## Estrutura

```
hamburgueria/
├── index.html              # Estrutura da página
├── css/style.css           # Visual (cores no topo, em :root)
├── js/config.js            # ⭐ TUDO que se personaliza fica aqui
├── js/app.js               # Lógica (não precisa editar)
├── img/logo.svg            # Logotipo
├── img/banner.jpg          # Foto de capa
├── img/produtos/*.jpg      # Fotos dos produtos (4:3, ~720x540)
├── img/icon-192.png, icon-512.png
└── manifest.webmanifest
```

## Personalizar (`js/config.js`)

| O quê | Onde |
|---|---|
| Nome, descrição, endereço, Instagram, tempos | `loja` |
| **WhatsApp que recebe os pedidos** | `loja.whatsapp`: só dígitos, com país e DDD (`5511987654321`) |
| Pedido mínimo | `loja.pedidoMinimo` (`0` desativa) |
| Horários | `horarios`: `0` = domingo … `6` = sábado; vários intervalos por dia; aceita passar da meia-noite (`["18:00","02:00"]`) |
| Bloquear pedidos fora do horário | `aceitarPedidosFechado: false` |
| Taxa de entrega | `entrega.taxaFixa`, ou a lista `entrega.bairros` (se preenchida, o cliente escolhe o bairro) |
| Entrega grátis | `entrega.gratisAcimaDe` |
| Retirada no local | `entrega.permitirRetirada` |
| Formas de pagamento e chave Pix | `pagamento` |
| Adicionais (ponto da carne, extras, molhos, bebida do combo…) | `gruposAdicionais` |
| Categorias e ordem | `categorias` (opcional: `imagem` para a foto redonda) |
| Destaques do topo | `destaques`: produto e `camadas` (onde cortar a foto para a montagem); `loja.palavraFundo` é a palavra gigante |
| Produtos | `produtos`: `id`, `categoria`, `nome`, `descricao`, `preco`, `imagem`, `adicionais`, e opcionalmente `selo`, `precoAntigo` e `disponivel: false` |

Preços usam ponto decimal (`32.9` = R$ 32,90). Os cálculos são feitos em centavos inteiros, sem erros de arredondamento.

Além do `config.js`, troque também:

- o título e as tags `og:` no `index.html` (usados quando o link é compartilhado);
- o nome no `manifest.webmanifest`;
- as imagens em `img/`.

As cores ficam nas variáveis do início do `css/style.css`.

## Testar localmente

```bash
cd hamburgueria
python3 -m http.server 8000
# abra http://localhost:8000
```

Abrir o `index.html` direto também funciona.

## Publicar

É um site estático. Envie a pasta `hamburgueria/` para qualquer hospedagem:

- **Netlify / Cloudflare Pages:** arraste a pasta no painel ou aponte para o repositório com o diretório `hamburgueria`. Não há comando de build.
- **Vercel:** importe o repositório e defina *Root Directory* = `hamburgueria`, framework "Other".
- **GitHub Pages:** publique a pasta (ou copie o conteúdo para um repositório próprio).
- **Hospedagem comum (cPanel/FTP):** envie os arquivos para `public_html`.

Use HTTPS (todas as opções acima já oferecem).

## Créditos das imagens

Fotos de produtos e banner: [Unsplash](https://unsplash.com) (Licença Unsplash), usadas como imagens ilustrativas. Substitua pelas fotos reais da sua loja antes de usar em produção.
