"""Monta o e-book: valida os dados, gera o HTML e converte em PDF.

Uso: python3 montar.py
Saídas em gerado/: ebook.html, lembrancinhas-de-maternidade.pdf, paginas/*.png
"""
import os, sys, html, subprocess
from receita import carregar, rotulo, AQUI
from validar import validar
import graficos as G

E = html.escape
TITULO = 'Lembrancinhas de Maternidade'


def checar_dados(modelos):
    erros = validar(modelos)[0]
    if erros:
        print('A validação encontrou erros. Corrija antes de gerar o PDF:')
        print('\n'.join(erros)); sys.exit(1)


# ---------- peças de página ----------
def pagina(conteudo, cls='', cabecalho=True):
    cab = f'<div class="cab"><span>{TITULO}</span></div>' if cabecalho else ''
    return f'<section class="pg {cls}">{cab}<div class="miolo">{conteudo}</div><div class="num"></div></section>'


def chk():
    return '<span class="chk" aria-hidden="true"></span>'


def linha_receita(c):
    obs = f'<span class="obs">{E(c["obs"])}</span>' if c.get('obs') else ''
    return f'<li>{chk()}<span><b>{rotulo(c["c"])}:</b> {E(c["seq"])} <b class="tot">({c["total"]})</b>{obs}</span></li>'


def bloco_receita(p):
    qtd = p.get('qtd_texto') or f'faça {p["qtd"]}'
    ini = p['inicio']
    extra = ''
    if ini['tipo'] == 'anel_corr':
        extra = f'<li class="ini">Comece com {ini["corr"]} corr e feche em anel com 1 pbx.</li>'
    elif ini['tipo'] == 'base':
        extra = f'<li class="ini">Trabalhe sobre {ini["pontos"]} pontos do {ini["de"].lower()}, em carreiras de ida e volta.</li>'
    elif ini['tipo'] == 'uniao':
        extra = '<li class="ini">Continue a contagem das carreiras a partir da última peça.</li>'
    linhas = ''.join(linha_receita(c) for c in p['carreiras'])
    return (f'<div class="peca"><h4>{E(p["nome"])} <small>{E(qtd)} · {E(p["cor"])}</small></h4>'
            f'<ul class="rec">{extra}{linhas}</ul><p class="fim">{E(p["final"])}</p></div>')


def ilustracao(m):
    nome = f'{m["ordem"]:02d}-{m["id"]}.jpg'
    return nome if os.path.exists(os.path.join(AQUI, 'ilustracoes', nome)) else None


def foto(m):
    img = ilustracao(m)
    if not img:
        return '<div class="foto"><span>FOTO DA PEÇA PRONTA</span></div>'
    return (f'<div class="foto com-img"><img src="../ilustracoes/{img}" alt="Ilustração do chaveirinho {E(m["nome"].lower())} pronto">'
            '<span class="ilus-tag">Ilustração da peça pronta</span></div>')


def galeria(ms):
    cards = ''.join(f'<figure class="gal-i"><img src="../ilustracoes/{ilustracao(m)}" alt=""><figcaption><b>{m["ordem"]:02d}</b> {E(m["nome"])}</figcaption></figure>'
                    for m in ms if ilustracao(m))
    return pagina(f'''<h2 class="t1">Conheça os modelos</h2>
      <p>Os 10 chaveirinhos deste e-book, todos de 3 a 5 cm. As imagens são ilustrações para você ter uma ideia de como
      cada peça fica pronta; a cor e o acabamento da sua dependem do fio que você escolher.</p>
      <div class="galeria">{cards}</div>''')


def modelo_pag1(m):
    cores = ''.join(f'<li><b>{E(c["nome"])}</b>: {E(c["uso"])} <span class="g">({E(c["fio"])})</span></li>' for c in m['cores'])
    pecas = ', '.join(f'{p["nome"].lower()} ({p.get("qtd_texto") or p["qtd"]})' for p in m['pecas'])
    dicas = ''.join(f'<li>{E(d)}</li>' for d in m['dicas'])
    ficha = [('Nível', m['nivel']), ('Tempo médio', m['tempo']), ('Tamanho final', m['tamanho']),
             ('Fio', m['fio']), ('Agulha', m['agulha']), ('Cores', ', '.join(c['nome'] for c in m['cores']))]
    ficha_html = ''.join(f'<div><dt>{a}</dt><dd>{E(b)}</dd></div>' for a, b in ficha)
    return pagina(f'''
      <p class="kicker">Modelo {m["ordem"]:02d}</p>
      <h2 class="titulo-modelo">{E(m["nome"])}</h2>
      <p class="resumo">{E(m["resumo"])}</p>
      <dl class="ficha">{ficha_html}</dl>
      {foto(m)}
      <div class="duas">
        <div><h3>Materiais</h3><ul class="mat">{cores}
          <li>Agulha de crochê {E(m["agulha"])}</li>
          <li>Fibra siliconada (um punhado pequeno)</li>
          <li>Agulha de tapeceira e tesoura</li>
          <li>Marcador de ponto</li>
          <li>Argola de chaveiro de 25 mm com corrente</li></ul>
          <p class="pecas-lista"><b>Peças:</b> {E(pecas)}.</p></div>
        <div><h3>Dicas deste modelo</h3><ul class="dicas">{dicas}</ul>
          <p class="seg">Olhos e detalhes sempre bordados, nunca olhos de segurança.</p></div>
      </div>''', 'modelo')


def modelo_pag2(m):
    pecas = m['pecas']
    principal = max(pecas, key=lambda p: len(p['carreiras']))
    graf = []
    for p in pecas:
        grande = p is principal
        if p['tipo'] == 'carreiras':
            svg = G.grafico(p, mm_por_unidade=0.42, larg_max_mm=70)
        else:
            medio = not grande and len(p['carreiras']) >= 6     # peça pequena com muitas voltas ganha mais espaço
            if medio:
                grande = True
            svg = G.grafico(p, mm_por_unidade=0.36 if grande else 0.3, larg_max_mm=(54 if medio else 88) if grande else 42)
        graf.append(f'<figure class="{"g-grande" if grande else "g-peq"}">{svg}<figcaption>{E(p["nome"])}</figcaption></figure>')
    receitas = ''.join(bloco_receita(p) for p in pecas)
    mont = ''.join(f'<li>{E(s)}</li>' for s in m['montagem'])
    return pagina(f'''
      <h2 class="t2">{E(m["nome"])} <small>gráfico e receita</small></h2>
      <div class="g-r">
        <div class="col-g"><div class="grafs">{"".join(graf)}</div>{G.legenda(pecas)}</div>
        <div class="col-r">{receitas}</div>
      </div>
      <div class="montagem"><h3>Montagem</h3><ol>{mont}</ol></div>''', 'modelo2')


# ---------- páginas fixas ----------
def capa(base):
    svg = G.circular(base, mm_por_unidade=0.42, larg_max_mm=120)
    return f'''<section class="pg capa"><div class="capa-in">
      <p class="capa-k">E-book de receitas em crochê</p>
      <h1>Lembrancinhas<br>de Maternidade</h1>
      <p class="capa-sub">10 chaveirinhos de 3 a 5 cm com gráficos, receitas<br>carreira por carreira e montagem passo a passo</p>
      <div class="capa-arte">{svg}</div>
      <p class="capa-lista">coração · estrelinha · nuvem · chupeta · ursinho · coelhinho<br>patinho · elefantinho · mamadeira · bebê enroladinho</p>
    </div></section>'''


def boas_vindas():
    return pagina('''
      <h2 class="t1">Boas-vindas</h2>
      <p class="lead">Que bom ter você aqui. Este e-book foi feito para quem já faz ou está aprendendo porta-maternidade
      e quer oferecer também as lembrancinhas: aqueles chaveirinhos pequenos que as famílias entregam às visitas
      no quarto da maternidade, no chá de bebê ou no chá revelação.</p>
      <p>São 10 modelos de 3 a 5 cm. Quase todos partem da mesma <b>bolinha base de 24 pontos</b>, que você vai
      aprender uma vez e repetir muitas. Isso é o que torna a produção em quantidade possível: depois das
      primeiras peças, a mão pega o ritmo e o tempo de cada chaveirinho cai bastante.</p>
      <h3>O que você vai encontrar</h3>
      <ul class="lista">
        <li>Como ler os gráficos e as receitas, com tabela de siglas e símbolos.</li>
        <li>Os pontos básicos explicados passo a passo: anel mágico, pb, aumento, diminuição invisível, pbx, troca de cor e fechamento.</li>
        <li>Cada modelo em duas páginas: ficha técnica, materiais, gráfico, receita carreira por carreira e montagem.</li>
        <li>Montagem do chaveiro, produção em lote, precificação e dicas de venda.</li>
      </ul>
      <h3>Materiais usados em todo o e-book</h3>
      <p>Fio para amigurumi de cerca de 2 mm (algodão), agulha de crochê 2,0 mm, fibra siliconada, agulha de tapeceira,
      marcador de ponto, tesoura e argolas de chaveiro de 25 mm. As medidas de cada modelo foram calculadas para esse fio
      e essa agulha. Com fio mais grosso a peça fica maior; com mão mais solta também.</p>
      <div class="aviso"><h3>Segurança em primeiro lugar</h3>
      <p>Lembrancinhas de maternidade circulam perto de recém-nascidos. Por isso, <b>todos os olhos e detalhes deste e-book
      são bordados</b>: nada de olhos de segurança, botões, miçangas ou peças coladas que possam se soltar.
      Mesmo assim, chaveiro com argola de metal não é brinquedo: ele é uma lembrança para os adultos.
      Vale colocar essa frase no cartãozinho que acompanha a peça.</p></div>
      <p class="assina">Boas laçadas!</p>''')


def sumario(modelos):
    itens = [('Conheça os modelos', 4), ('Como ler gráficos e receitas', 5), ('Siglas e símbolos', 6), ('Pontos básicos passo a passo', 7),
             ('A bolinha base de 24 pontos', 9), ('Montagem do chaveiro', 10)]
    pag = 11
    for m in modelos:
        itens.append((f'{m["ordem"]:02d}. {m["nome"]}', pag)); pag += 2
    itens += [('Produção em quantidade', pag), ('Precificação e dicas de venda', pag + 1), ('Obrigada', pag + 3)]
    li = ''.join(f'<li><span>{E(t)}</span><i></i><b>{p}</b></li>' for t, p in itens)
    return pagina(f'<h2 class="t1">Sumário</h2><ul class="sumario">{li}</ul>')


def como_ler(base):
    svg = G.circular(base, mm_por_unidade=0.25, larg_max_mm=70)
    return pagina(f'''
      <h2 class="t1">Como ler gráficos e receitas</h2>
      <div class="duas">
        <div>
          <h3>A receita escrita</h3>
          <p>Cada linha é uma carreira (C). Exemplo:</p>
          <p class="exemplo">{chk()} <b>C3:</b> (1 pb, 1 aum) x6 <b class="tot">(18)</b></p>
          <ul class="lista">
            <li><b>C3</b> é a terceira carreira.</li>
            <li>O que está entre parênteses é repetido: <b>1 pb, 1 aum</b>, seis vezes (<b>x6</b>).</li>
            <li>O número no fim, <b>(18)</b>, é o total de pontos que a carreira precisa ter. Conte sempre.</li>
            <li><b>C5 a C8: 24 pb (24)</b> quer dizer quatro carreiras iguais seguidas.</li>
            <li>Marque o quadradinho ao terminar cada carreira e você nunca se perde.</li>
          </ul>
          <h3>Em espiral</h3>
          <p>As peças redondas são feitas em espiral: ao terminar a carreira, não feche com pbx, siga direto para a
          próxima. Coloque o marcador no 1º ponto de cada carreira e mude-o de lugar a cada volta.</p>
        </div>
        <div>
          <h3>O gráfico circular</h3>
          <figure class="ex-graf">{svg}<figcaption>Bolinha base de 24 pontos</figcaption></figure>
          <ul class="lista">
            <li>Comece pelo centro (anel mágico) e leia de dentro para fora, uma volta por carreira.</li>
            <li>O número no alto de cada volta é a carreira. Voltas iguais aparecem juntas (5-8).</li>
            <li>As cores das voltas se alternam só para facilitar a leitura.</li>
            <li>A seta mostra a direção: as voltas seguem no sentido anti-horário, como no crochê feito com a mão direita.</li>
            <li>As diminuições também ficam em voltas por fora: no gráfico, a peça "cresce" até o fim, mas na mão ela está fechando.</li>
          </ul>
        </div>
      </div>
      <div class="caixa"><h3>Gráfico em linhas</h3><p>As pontinhas da estrela são feitas em carreiras de ida e volta.
      O gráfico é lido de baixo para cima; a seta e a correntinha no começo de cada linha mostram por onde começar.
      As carreiras ímpares vão da direita para a esquerda e as pares voltam da esquerda para a direita.</p></div>''')


def siglas():
    linhas = [('AM', 'am', 'Anel mágico', 'Argola de fio ajustável onde se faz a 1ª carreira das peças redondas.'),
              ('corr', 'corr', 'Correntinha', 'Laçada puxada pela laçada anterior. Usada para virar e para as argolinhas.'),
              ('pbx', 'pbx', 'Ponto baixíssimo', 'Entra no ponto, laçada, puxa por tudo. Une, fecha e desloca o fio.'),
              ('pb', 'pb', 'Ponto baixo', 'O ponto principal do amigurumi: firme e fechado.'),
              ('mpa', 'mpa', 'Meio ponto alto', 'Laçada, entra no ponto, puxa, laçada e puxa pelas 3 alças.'),
              ('pa', 'pa', 'Ponto alto', 'Laçada, entra, puxa, e fecha de 2 em 2 alças.'),
              ('aum', 'aum', 'Aumento', '2 pb no mesmo ponto. Consome 1 ponto e produz 2.'),
              ('dim', 'dim', 'Diminuição', '2 pontos fechados juntos em 1 pb. Consome 2 e produz 1.')]
    tr = ''.join(f'<tr><td class="sig">{s}</td><td class="sim">{G.icone(k, tam_mm=8)}</td><td><b>{n}</b><br>{E(d)}</td></tr>' for s, k, n, d in linhas)
    return pagina(f'''
      <h2 class="t1">Siglas e símbolos</h2>
      <p>As siglas são as usadas no Brasil. Os símbolos dos gráficos seguem o padrão internacional, que você também
      vai encontrar em receitas de outros países.</p>
      <table class="siglas"><thead><tr><th>Sigla</th><th>Símbolo</th><th>Significado</th></tr></thead><tbody>{tr}
      <tr><td class="sig">BLO</td><td class="sim">{G.icone("pb", "tras", tam_mm=8)}</td><td><b>Só na alça de trás</b><br>O arco embaixo do símbolo indica que o ponto entra apenas na alça de trás.</td></tr>
      </tbody></table>
      <div class="caixa"><h3>Outras abreviações</h3><p><b>x6</b>: repetir seis vezes. <b>(18)</b>: total de pontos da carreira.
      <b>C</b>: carreira. <b>C5 a C8</b>: da carreira 5 até a 8, todas iguais.</p></div>''')


TECNICAS = [
    ('am', 'Anel mágico (AM)', ['Enrole o fio duas vezes em volta do dedo indicador, com a ponta solta por baixo.',
        'Entre com a agulha por dentro das voltas, pegue o fio do novelo e puxe uma laçada.',
        'Faça 1 corr para firmar (ela não conta como ponto).',
        'Faça os pb da 1ª carreira por dentro do anel, cobrindo as duas voltas de fio.',
        'Puxe a ponta solta até o centro fechar por completo. Siga em espiral.']),
    ('pb', 'Ponto baixo (pb)', ['Entre com a agulha por baixo das duas alças do ponto.',
        'Laçada e puxe: ficam 2 alças na agulha.',
        'Laçada de novo e puxe pelas 2 alças de uma vez.']),
    ('aum', 'Aumento (aum)', ['Faça 1 pb normal.',
        'Entre de novo no mesmo ponto e faça mais 1 pb.',
        'Um ponto da carreira de baixo virou dois.']),
    ('dim', 'Diminuição invisível (dim)', ['Entre só na alça da frente do próximo ponto, sem puxar fio.',
        'Entre só na alça da frente do ponto seguinte: ficam 3 alças na agulha.',
        'Laçada e puxe pelas 2 primeiras alças; laçada e puxe pelas 2 que restam.',
        'Ela some no tecido e não deixa buraquinho, por isso é a preferida no amigurumi.']),
    ('pbx', 'Ponto baixíssimo (pbx)', ['Entre no ponto indicado.',
        'Laçada e puxe direto por tudo o que está na agulha.',
        'Usado para unir peças, fechar a argolinha e terminar carreiras planas.']),
    (None, 'Troca de cor', ['Faça o último ponto da cor antiga até ficarem 2 alças na agulha.',
        'Pegue o fio da cor nova e puxe pelas 2 alças.',
        'Siga com a cor nova. Dê um nó frouxo entre as pontas por dentro da peça e esconda as sobras no enchimento.']),
    (None, 'Fechar a peça', ['Termine a última carreira (normalmente 6 pontos) e encha bem antes.',
        'Corte o fio deixando 15 cm e puxe pela agulha.',
        'Com a agulha de tapeceira, passe o fio pela alça da frente de cada um dos pontos que restaram.',
        'Puxe para fechar o furinho, entre no centro e saia em outro ponto da peça. Corte rente.']),
]


def tecnica(k, t, passos):
    ic = G.icone(k, tam_mm=9) if k else ''
    li = ''.join(f'<li>{E(p)}</li>' for p in passos)
    return f'<div class="tec"><h3>{ic}{E(t)}</h3><ol>{li}</ol></div>'


def pontos_basicos():
    a = ''.join(tecnica(*x) for x in TECNICAS[:4])
    b = ''.join(tecnica(*x) for x in TECNICAS[4:])
    p1 = pagina(f'<h2 class="t1">Pontos básicos passo a passo</h2><p>Se você já faz porta-maternidade, use estas páginas como consulta rápida. Se está começando, treine cada ponto numa amostra antes do primeiro chaveirinho.</p><div class="tecs">{a}</div>')
    p2 = pagina(f'<h2 class="t1">Pontos básicos <small>continuação</small></h2><div class="tecs">{b}</div>'
                '<div class="caixa"><h3>Tensão: o segredo do amigurumi</h3><p>Os pontos precisam ficar bem fechados, sem deixar o enchimento aparecer. '
                'Se aparecer, segure o fio mais firme ou troque para uma agulha 0,25 mm menor. Num lote de lembrancinhas, '
                'mantenha a mesma agulha e o mesmo fio em todas as peças para elas saírem do mesmo tamanho.</p></div>')
    return p1 + p2


def pagina_base(base):
    svg = G.circular(base, mm_por_unidade=0.3, larg_max_mm=82)
    rec = bloco_receita(base)
    return pagina(f'''
      <h2 class="t1">A bolinha base de 24 pontos</h2>
      <p>É a cabeça do ursinho, do coelhinho e do elefantinho, e o corpinho do patinho. O bebê enroladinho
      usa a mesma lógica de aumentos até 24 pontos. Faça três ou quatro bolinhas seguidas: quando a receita fica
      automática, a produção acelera.</p>
      <div class="g-r base">
        <div class="col-g"><figure class="g-grande">{svg}<figcaption>Bolinha base</figcaption></figure>{G.legenda(base and [base])}</div>
        <div class="col-r">{rec}
          <div class="caixa"><h3>Medida de referência</h3><p>Com fio de cerca de 2 mm e agulha 2,0 mm, a bolinha fica com
          cerca de 2,3 cm de diâmetro. Se a sua passar de 2,6 cm, aperte a mão ou desça meio número de agulha.</p></div>
        </div>
      </div>
      <div class="caixa"><h3>Onde ficam as coisas no rosto</h3><p>Nas receitas, as posições são dadas em carreiras: "olhos entre a C6 e a C7"
      quer dizer no meio da bolinha, na altura da parte reta. Conte as carreiras a partir do anel mágico, que fica no alto da cabeça.</p></div>''')


def montagem_chaveiro():
    return pagina('''
      <h2 class="t1">Montagem do chaveiro</h2>
      <p>A argola precisa ficar bem presa: o chaveiro vai ser puxado, sacudido e pendurado em mochilas. Estes dois
      jeitos são firmes e não deixam nada exposto que possa se soltar.</p>
      <div class="duas">
        <div class="tec"><h3>Jeito 1: alcinha de fio</h3><ol>
          <li>Corte 30 cm de fio da cor da peça e passe pela agulha de tapeceira.</li>
          <li>Entre no ponto do alto da peça e saia dois pontos ao lado, pegando bastante tecido (duas carreiras de profundidade).</li>
          <li>Repita o caminho mais duas vezes, deixando uma alcinha de 1 cm por fora.</li>
          <li>Enrole o fio em volta da base da alcinha, dê dois nós por dentro da peça e esconda a ponta no enchimento.</li>
          <li>Abra o elo da corrente com um alicate, passe pela alcinha e feche bem.</li></ol></div>
        <div class="tec"><h3>Jeito 2: corrente de crochê</h3><ol>
          <li>Prenda o fio no alto da peça com 1 pbx.</li>
          <li>Faça 6 corr e feche com 1 pbx no mesmo ponto de onde saiu.</li>
          <li>Faça 8 pb por dentro da argolinha para ela ficar firme.</li>
          <li>Feche com 1 pbx, arremate por dentro e esconda a ponta.</li>
          <li>Passe a argola de metal pela argolinha de crochê.</li></ol></div>
      </div>
      <div class="caixa"><h3>Acabamento que valoriza a peça</h3><ul class="lista">
        <li>Esconda todas as pontas de fio por dentro, entrando e saindo da peça em pontos distantes.</li>
        <li>Penteie a peça com os dedos e aperte levemente para acomodar o enchimento.</li>
        <li>Prefira argolas de 25 mm com corrente curta, na cor dourada ou prateada, de metal que não escurece.</li>
        <li>Teste puxando a argola com força. Se o tecido abrir, reforce antes de entregar.</li></ul></div>
      <div class="aviso"><h3>Segurança</h3><p>Chaveiros são lembranças para os adultos. Peças com argola de metal não devem
      ficar com o bebê nem dentro do berço. Coloque essa orientação no cartão ou na tag da lembrancinha.</p></div>''')


def producao():
    return pagina('''
      <h2 class="t1">Produção em quantidade</h2>
      <p>Encomenda de lembrancinha costuma vir em 20, 30 ou 50 unidades. Fazer uma peça inteira de cada vez cansa e
      demora. Trabalhar por etapas, em lote, rende muito mais.</p>
      <div class="tecs">
        <div class="tec"><h3>1. Separe tudo antes</h3><p>Corte as argolas, separe os fios por cor, encha um potinho com
        bolinhas de fibra do tamanho certo (uma por peça) e deixe as agulhas de tapeceira já com fio.</p></div>
        <div class="tec"><h3>2. Uma etapa por vez</h3><p>Faça todas as bolinhas base, depois todas as orelhas, depois todos os
        focinhos. Na hora de montar, faça todas as costuras, depois todos os bordados, depois todas as argolas.</p></div>
        <div class="tec"><h3>3. Gabarito de tamanho</h3><p>Desenhe num papel um círculo de 2,3 cm e confira cada bolinha.
        Peça fora da medida fica de lado para amostra ou mostruário.</p></div>
        <div class="tec"><h3>4. Cronometre</h3><p>Marque o tempo das 5 primeiras peças e das 5 últimas. É esse número que
        vai para a sua precificação e para o prazo que você combina com a cliente.</p></div>
      </div>
      <h3>Prazo realista</h3>
      <table class="tab"><thead><tr><th>Encomenda</th><th>Tempo por peça em lote</th><th>Horas de trabalho</th><th>Com 3 h por dia</th></tr></thead>
      <tbody><tr><td>20 ursinhos</td><td>cerca de 35 min</td><td>12 h</td><td>4 dias</td></tr>
      <tr><td>30 corações</td><td>cerca de 30 min</td><td>15 h</td><td>5 dias</td></tr>
      <tr><td>50 nuvens</td><td>cerca de 35 min</td><td>29 h</td><td>10 dias</td></tr></tbody></table>
      <p class="nota">Os tempos são uma referência para quem já fez algumas peças do modelo. Use o seu próprio cronômetro
      e some sempre uns dias de folga para imprevistos, embalagem e entrega.</p>''')


def venda():
    p1 = pagina('''
      <h2 class="t1">Precificação</h2>
      <p>Preço justo cobre material, seu tempo e a embalagem, e ainda deixa lucro. A conta é simples:</p>
      <p class="formula">preço = (material + embalagem + valor do seu tempo) + margem</p>
      <h3>Exemplo com um ursinho</h3>
      <table class="tab"><thead><tr><th>Item</th><th>Como calcular</th><th>Valor</th></tr></thead><tbody>
      <tr><td>Fio</td><td>novelo de R$ 25 com 125 g; a peça usa 7 g</td><td>R$ 1,40</td></tr>
      <tr><td>Fibra e linha de bordado</td><td>estimativa por peça</td><td>R$ 0,40</td></tr>
      <tr><td>Argola com corrente</td><td>pacote de 50 por R$ 30</td><td>R$ 0,60</td></tr>
      <tr><td>Embalagem e tag</td><td>saquinho, fita e cartão</td><td>R$ 1,20</td></tr>
      <tr><td>Seu tempo</td><td>35 min a R$ 15 por hora</td><td>R$ 8,75</td></tr>
      <tr class="sub"><td colspan="2">Custo total</td><td>R$ 12,35</td></tr>
      <tr><td>Margem</td><td>30% sobre o custo</td><td>R$ 3,70</td></tr>
      <tr class="tot"><td colspan="2">Preço por unidade</td><td>R$ 16,05</td></tr></tbody></table>
      <p class="nota">Os valores são só um exemplo para mostrar a conta. Coloque os preços que você paga na sua cidade e o
      valor de hora que faz sentido para você.</p>
      <div class="caixa"><h3>Quando o cliente pede desconto</h3><ul class="lista">
        <li>Ofereça desconto por quantidade, não por peça: por exemplo, 10% a partir de 30 unidades.</li>
        <li>Mostre opções: o mesmo modelo com embalagem simples sai mais barato que com caixinha.</li>
        <li>Nunca corte o valor do seu tempo. Se o preço não fecha, ajuste o modelo (a estrela e o coração são mais rápidos).</li></ul></div>''')
    p2 = pagina('''
      <h2 class="t1">Dicas de venda</h2>
      <div class="tecs">
        <div class="tec"><h3>Monte kits</h3><p>Venda em kits de 10, 20 e 30 unidades com o mesmo tema: céu e sonhos (nuvem e
        estrelinha), safári (elefantinho), bichinhos (ursinho, coelhinho e patinho) ou bebê (chupeta, mamadeira e bebê
        enroladinho). Kit com tema combina com o porta-maternidade e ajuda a vender os dois juntos.</p></div>
        <div class="tec"><h3>Ofereça junto com o porta-maternidade</h3><p>Quem encomenda o porta-maternidade é a cliente mais
        fácil de convencer: as lembrancinhas na mesma cor e tema completam o quarto da maternidade.</p></div>
        <div class="tec"><h3>Fotos que vendem</h3><p>Fotografe com luz natural, perto da janela, sobre fundo claro. Mostre uma
        peça na mão (para dar noção do tamanho), o kit inteiro e a embalagem pronta.</p></div>
        <div class="tec"><h3>Encomendas e sinal</h3><p>Combine o prazo por escrito, peça 50% de sinal para começar e mande uma foto
        da 1ª peça para aprovação antes de produzir o lote.</p></div>
        <div class="tec"><h3>Personalize</h3><p>Uma tag com o nome do bebê e a data de nascimento transforma o chaveiro em
        lembrança. Isso pode ser cobrado à parte.</p></div>
        <div class="tec"><h3>Antecipe as datas</h3><p>Dia das Mães, Páscoa (coelhinho) e o fim do ano movimentam as vendas.
        Deixe um estoque pequeno pronto um mês antes.</p></div>
      </div>
      <div class="caixa"><h3>No cartãozinho de cada peça</h3><p>"Feito à mão com carinho. Lembrança decorativa para adultos:
      mantenha longe do alcance do bebê." Além de proteger, passa cuidado e profissionalismo.</p></div>''')
    return p1 + p2


def obrigada(base):
    svg = G.circular(base, mm_por_unidade=0.26, larg_max_mm=62)
    return pagina(f'''<div class="fim-pg"><div class="capa-arte fim-arte">{svg}</div>
      <h2 class="t1">Obrigada</h2>
      <p class="lead">Obrigada por fazer parte deste ateliê. Cada lembrancinha que sai das suas mãos vai junto com uma
      história: o dia em que uma família conheceu o seu bebê.</p>
      <p>Comece pela bolinha base, escolha o modelo que mais combina com os seus porta-maternidades e monte o seu
      primeiro kit. Depois das primeiras peças, a produção fica leve e rápida.</p>
      <p class="assina">Boas laçadas e boas vendas.</p>
      <p class="direitos">Receitas originais. Este material é para uso pessoal de quem o adquiriu. Você pode vender as peças
      que fizer com ele, mas não pode copiar, revender ou compartilhar o e-book.</p></div>''', 'final')


def montar_html(modelos):
    base = next(m for m in modelos if m['id'] == 'bolinha-base')['pecas'][0]
    ms = sorted((m for m in modelos if m['id'] != 'bolinha-base'), key=lambda m: m['ordem'])
    corpo = [capa(base), boas_vindas(), sumario(ms), galeria(ms), como_ler(base), siglas(), pontos_basicos(),
             pagina_base(base), montagem_chaveiro()]
    for m in ms:
        corpo += [modelo_pag1(m), modelo_pag2(m)]
    corpo += [producao(), venda(), obrigada(base)]
    css = open(os.path.join(AQUI, 'estilo.css'), encoding='utf-8').read()
    return f'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>{TITULO}</title><style>{css}</style></head><body>{"".join(corpo)}</body></html>'


if __name__ == '__main__':
    modelos = carregar()
    checar_dados(modelos)
    out = os.path.join(AQUI, 'gerado')
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, 'ebook.html'), 'w', encoding='utf-8') as f:
        f.write(montar_html(modelos))
    subprocess.run(['node', os.path.join(AQUI, 'pdf.js')], check=True)
