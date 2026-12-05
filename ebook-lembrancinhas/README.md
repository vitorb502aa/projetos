# Lembrancinhas de Maternidade (e-book)

10 chaveirinhos de crochê de 3 a 5 cm, para vender como order bump do curso de porta-maternidade.

## Pastas
- `dados/`: uma receita por arquivo YAML (a fonte de tudo: texto, gráficos e contagens).
- `gerado/`: PDF final, HTML, relatório de validação e as páginas em PNG usadas na revisão.
- `ilustracoes/`: uma ilustração de cada modelo (usada na página do modelo e na página "Conheça os modelos").
- `fontes/`: Nunito (títulos). O corpo usa Inter.

## Como gerar de novo
    python3 validar.py            # confere todas as carreiras (sai com erro se algo não fechar)
    python3 testar_validador.py   # prova que o validador acusa erros plantados de propósito
    python3 montar.py             # valida, gera o HTML e o PDF (precisa de Playwright)

Para mudar uma receita, edite só o YAML: o texto, o gráfico e a validação saem do mesmo dado.
