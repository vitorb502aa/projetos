"""Confere a contagem de pontos de todas as receitas.

Para cada carreira:
  1. os pontos CONSUMIDOS pela sequência = total da carreira anterior
  2. os pontos PRODUZIDOS pela sequência = total escrito na receita
Também confere a numeração das carreiras, o início de cada peça
(anel mágico, corrente fechada, união de peças, base de pontas) e,
nas peças que partem da bolinha base, se a receita é idêntica à base.

Uso: python3 validar.py   -> imprime o relatório e grava gerado/relatorio-validacao.txt
Sai com código 1 se houver qualquer erro.
"""
import sys, os
from receita import carregar, contar, faixa, rotulo, AQUI


def validar(modelos):
    erros, linhas, n_carreiras = [], [], 0
    base = next(m for m in modelos if m['id'] == 'bolinha-base')['pecas'][0]['carreiras']
    for m in modelos:
        linhas.append(f"\n{m['nome'].upper()}  ({m['_arquivo']})")
        ultimo = {}       # nome da peça -> (total final, última carreira)
        for cor in m.get('cores', []):            # pega vírgula solta que quebra o YAML
            if set(cor) != {'nome', 'uso', 'fio'} or not all(cor.values()):
                erros.append(f"{m['nome']}: cor mal escrita no arquivo: {cor}")
        for p in m['pecas']:
            for c in p['carreiras']:
                extra = set(c) - {'c', 'seq', 'total', 'obs', 'alca'}
                if extra:
                    erros.append(f"{m['nome']} / {p['nome']} {c['c']}: campo inesperado {extra} (vírgula sem aspas?)")
        for p in m['pecas']:
            ini = p['inicio']; tipo = ini['tipo']
            if tipo == 'am':
                anterior, prox = 0, 1
                desc = 'anel mágico'
            elif tipo == 'anel_corr':
                anterior, prox = ini['corr'], 1
                desc = f"{ini['corr']} corr fechadas em anel"
            elif tipo == 'uniao':
                anterior = sum(ultimo[x['peca']][0] * x['vezes'] for x in ini['pecas'])
                prox = max(ultimo[x['peca']][1] for x in ini['pecas']) + 1
                desc = 'união de ' + ' + '.join(f"{x['vezes']}x {x['peca']} ({ultimo[x['peca']][0]})" for x in ini['pecas']) + f' = {anterior}'
            elif tipo == 'base':
                tot_base = ultimo[ini['de']][0]
                usado = ini['pontos'] * ini['repete']
                ok = usado == tot_base
                desc = f"{ini['repete']} pontas x {ini['pontos']} pts = {usado} de {tot_base} pts do {ini['de']}"
                if not ok:
                    erros.append(f"{m['nome']} / {p['nome']}: as pontas usam {usado} pontos, mas o {ini['de']} tem {tot_base}")
                anterior, prox = ini['pontos'], 1
            else:
                erros.append(f"{m['nome']} / {p['nome']}: início desconhecido {tipo}"); continue
            linhas.append(f"  {p['nome']} (x{p['qtd']}) - início: {desc}")
            for i, c in enumerate(p['carreiras']):
                nums = faixa(c['c'])
                if nums[0] != prox:
                    erros.append(f"{m['nome']} / {p['nome']}: esperava C{prox}, encontrei C{nums[0]}")
                try:
                    consome, produz, ops = contar(c['seq'])
                except ValueError as e:
                    erros.append(f"{m['nome']} / {p['nome']} {rotulo(c['c'])}: {e}"); continue
                if i == 0 and tipo == 'am' and any(not o['am'] for o in ops):
                    erros.append(f"{m['nome']} / {p['nome']}: a 1ª carreira deve ser feita no AM")
                for n in nums:
                    n_carreiras += 1
                    ok = consome == anterior and produz == c['total']
                    status = 'ok ' if ok else 'ERRO'
                    linhas.append(f"    [{status}] C{n:<3} {c['seq']:<22} consome {consome:>2} (anterior {anterior:>2})  produz {produz:>2} (escrito {c['total']:>2})")
                    if consome != anterior:
                        erros.append(f"{m['nome']} / {p['nome']} C{n}: consome {consome}, mas a carreira anterior tem {anterior}")
                    if produz != c['total']:
                        erros.append(f"{m['nome']} / {p['nome']} C{n}: produz {produz}, mas o total escrito é {c['total']}")
                    anterior = produz
                prox = nums[-1] + 1
            ultimo[p['nome']] = (anterior, prox - 1)
            if p.get('base'):
                iguais = [(c['c'], c['seq'], c['total']) for c in p['carreiras']] == [(c['c'], c['seq'], c['total']) for c in base]
                linhas.append(f"    [{'ok ' if iguais else 'ERRO'}] idêntica à bolinha base de 24 pontos")
                if not iguais:
                    erros.append(f"{m['nome']} / {p['nome']}: marcada como bolinha base, mas difere da base")
    return erros, linhas, n_carreiras


if __name__ == '__main__':
    modelos = carregar()
    erros, linhas, n = validar(modelos)
    pecas = sum(len(m['pecas']) for m in modelos)
    cab = ['RELATÓRIO DE VALIDAÇÃO - Lembrancinhas de Maternidade',
           f'Arquivos: {len(modelos)} | peças: {pecas} | carreiras conferidas: {n}',
           'Regra: pb/mpa/pa/pbx 1->1 | aum 1->2 | dim 2->1 | corr 0->1 | pontos no AM 0->1']
    rod = ['', f'RESULTADO: {len(erros)} erro(s)'] + [f'  - {e}' for e in erros]
    texto = '\n'.join(cab + linhas + rod)
    os.makedirs(os.path.join(AQUI, 'gerado'), exist_ok=True)
    with open(os.path.join(AQUI, 'gerado', 'relatorio-validacao.txt'), 'w', encoding='utf-8') as f:
        f.write(texto + '\n')
    print(texto)
    sys.exit(1 if erros else 0)
