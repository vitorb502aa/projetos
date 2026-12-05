"""Gráficos de crochê em SVG, gerados a partir dos mesmos dados das receitas.

- Peças em espiral: gráfico circular, uma volta por carreira (faixas de
  carreiras iguais, como C5 a C8, viram uma volta só com o rótulo "5-8").
- Peças em carreiras de ida e volta: gráfico em linhas, lido de baixo para
  cima, com setas mostrando a direção.
"""
import math
from receita import interpretar, faixa

COR_A, COR_B = '#FBE1E7', '#DDEBF7'      # faixas alternadas das carreiras
TINTA = '#4A3A40'
CINZA = '#B9AEB1'
S = 6.0                                   # meia-largura dos símbolos (unidades)


def simbolo(p, x, y, ang=0, cor=TINTA, alca=None):
    """Símbolo internacional do ponto, centrado em (x, y), 'para cima' = fora."""
    a = S
    w = f'stroke="{cor}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"'
    if p == 'pb':
        g = f'<path d="M{-a*.62},{-a*.62}L{a*.62},{a*.62}M{-a*.62},{a*.62}L{a*.62},{-a*.62}" {w}/>'
    elif p == 'aum':
        g = f'<path d="M{-a*.8},{-a*.85}L0,{a*.8}L{a*.8},{-a*.85}" {w}/>'
    elif p == 'dim':
        g = f'<path d="M{-a*.8},{a*.85}L0,{-a*.8}L{a*.8},{a*.85}" {w}/>'
    elif p == 'mpa':
        g = f'<path d="M0,{a}L0,{-a}M{-a*.6},{-a}L{a*.6},{-a}" {w}/>'
    elif p == 'pa':
        g = f'<path d="M0,{a}L0,{-a}M{-a*.6},{-a}L{a*.6},{-a}M{-a*.45},{a*.15}L{a*.45},{-a*.35}" {w}/>'
    elif p == 'pbx':
        g = f'<ellipse rx="{a*.42}" ry="{a*.3}" fill="{cor}"/>'
    elif p == 'corr':
        g = f'<ellipse rx="{a*.62}" ry="{a*.34}" {w}/>'
    elif p == 'am':
        g = f'<circle r="{a*.75}" {w}/>'
    else:
        raise ValueError(p)
    if alca == 'tras':
        g += f'<path d="M{-a*.5},{a*1.15}Q0,{a*1.75} {a*.5},{a*1.15}" {w}/>'
    return f'<g transform="translate({x:.2f},{y:.2f}) rotate({ang:.2f})">{g}</g>'


def _svg(w, h, corpo, larg_mm):
    alt_mm = larg_mm * h / w
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.1f} {h:.1f}" '
            f'width="{larg_mm:.1f}mm" height="{alt_mm:.1f}mm" font-family="Inter, sans-serif">{corpo}</svg>')


def circular(peca, mm_por_unidade=0.25, larg_max_mm=80):
    ini = peca['inicio']; t = ini['tipo']
    voltas = []                            # (rótulo, lista de pontos, alça)
    if t == 'anel_corr':
        voltas.append(('corr', [{'p': 'corr', 'am': False}] * ini['corr'], None))
    for c in peca['carreiras']:
        n = faixa(c['c'])
        rot = str(n[0]) if len(n) == 1 else f'{n[0]}-{n[-1]}'
        voltas.append((rot, interpretar(c['seq']), c.get('alca')))
    DR, ESP, VAO = 16.0, 11.5, 19.0         # distância entre voltas, espaço mínimo por ponto, vão dos rótulos
    r = {'am': 5.0, 'anel_corr': 5.0, 'uniao': 26.0}[t]
    raios = []
    for rot, ops, _ in voltas:
        r = max(r + DR, (len(ops) * ESP + VAO) / (2 * math.pi))
        raios.append(r)
    R = raios[-1] + DR * .5 + 14
    cx = cy = R
    out = []
    # faixas alternadas
    for i in reversed(range(len(raios))):
        ri = raios[i]; ext = ri + DR / 2
        out.append(f'<circle cx="{cx}" cy="{cy}" r="{ext:.2f}" fill="{COR_A if i % 2 == 0 else COR_B}"/>')
    interno = raios[0] - DR / 2
    out.append(f'<circle cx="{cx}" cy="{cy}" r="{interno:.2f}" fill="#fff"/>')
    if t == 'am':
        out.append(simbolo('am', cx, cy))
    elif t == 'uniao':
        out.append(f'<text x="{cx}" y="{cy-2}" text-anchor="middle" font-size="12" font-weight="700" fill="{TINTA}">união</text>'
                   f'<text x="{cx}" y="{cy+11}" text-anchor="middle" font-size="10" fill="{TINTA}">das peças</text>')
    # pontos
    for (rot, ops, alca), ri in zip(voltas, raios):
        vao = VAO / ri                     # vão angular para o rótulo, no alto
        passo = (2 * math.pi - vao) / len(ops)
        for k, o in enumerate(ops):
            ang = -math.pi / 2 - vao / 2 - passo * (k + .5)    # anti-horário a partir do alto
            x, y = cx + ri * math.cos(ang), cy + ri * math.sin(ang)
            rotg = math.degrees(ang) + 90
            out.append(simbolo(o['p'], x, y, rotg, alca=alca))
        tam = 9 if len(rot) <= 2 else 7.6
        out.append(f'<text x="{cx:.2f}" y="{cy-ri+3:.2f}" text-anchor="middle" font-size="{tam}" font-weight="700" fill="#8E3B57">{rot}</text>')
    # seta de direção na volta externa
    ra = raios[-1] + DR / 2 + 6
    a0, a1 = -math.pi / 2 - .35, -math.pi / 2 - .95
    p0 = (cx + ra * math.cos(a0), cy + ra * math.sin(a0)); p1 = (cx + ra * math.cos(a1), cy + ra * math.sin(a1))
    out.append(f'<path d="M{p0[0]:.1f},{p0[1]:.1f}A{ra:.1f},{ra:.1f} 0 0 0 {p1[0]:.1f},{p1[1]:.1f}" stroke="#8E3B57" stroke-width="1.2" fill="none" marker-end="url(#seta)"/>')
    defs = '<defs><marker id="seta" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L6,3L0,6z" fill="#8E3B57"/></marker></defs>'
    lado = 2 * R
    return _svg(lado, lado, defs + ''.join(out), min(lado * mm_por_unidade, larg_max_mm))


def linhas(peca, mm_por_unidade=0.25, larg_max_mm=80):
    """Gráfico de carreiras de ida e volta (lido de baixo para cima)."""
    ini = peca['inicio']
    filas = [('base', [{'p': 'pb', 'am': False}] * ini['pontos'])]
    for c in peca['carreiras']:
        for n in faixa(c['c']):
            filas.append((str(n), interpretar(c['seq'])))
    passo, alt = 16.0, 17.0
    larg = max(len(o) for _, o in filas) * passo + 70
    h = len(filas) * alt + 26
    cx = larg / 2
    out = []
    for i, (rot, ops) in enumerate(filas):
        y = h - 14 - i * alt
        if rot != 'base':
            out.append(f'<rect x="20" y="{y-alt/2:.1f}" width="{larg-40:.1f}" height="{alt:.1f}" fill="{COR_A if i % 2 else COR_B}"/>')
        n = len(ops); x0 = cx - (n - 1) * passo / 2
        impar = rot != 'base' and int(rot) % 2 == 1   # ímpares: da direita para a esquerda
        desenho = list(reversed(ops)) if impar else ops   # 1º ponto da sequência fica do lado onde a carreira começa
        for k, o in enumerate(desenho):
            out.append(simbolo(o['p'], x0 + k * passo, y, cor=CINZA if rot == 'base' else TINTA))
        if rot == 'base':
            out.append(f'<text x="{cx}" y="{y+12}" text-anchor="middle" font-size="8" fill="#7a6a70">4 pontos da C4 do centro</text>')
            continue
        xi = x0 + (n - 1) * passo + passo * .9 if impar else x0 - passo * .9
        out.append(simbolo('corr', xi, y, 0))
        xs, xe = (larg - 6, larg - 22) if impar else (6, 22)
        xt = larg - 12 if impar else 12
        out.append(f'<text x="{xt}" y="{y-3.5:.1f}" text-anchor="middle" font-size="9" font-weight="700" fill="#8E3B57">{rot}</text>')
        out.append(f'<path d="M{xs},{y+3:.1f}L{xe},{y+3:.1f}" stroke="#8E3B57" stroke-width="1.2" marker-end="url(#seta)"/>')
    defs = '<defs><marker id="seta" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L6,3L0,6z" fill="#8E3B57"/></marker></defs>'
    return _svg(larg, h, defs + ''.join(out), min(larg * mm_por_unidade, larg_max_mm))


def grafico(peca, **kw):
    return linhas(peca, **kw) if peca['tipo'] == 'carreiras' else circular(peca, **kw)


NOMES = [('am', 'anel mágico (AM)'), ('corr', 'correntinha (corr)'), ('pbx', 'ponto baixíssimo (pbx)'),
         ('pb', 'ponto baixo (pb)'), ('mpa', 'meio ponto alto (mpa)'), ('pa', 'ponto alto (pa)'),
         ('aum', 'aumento: 2 pb no mesmo ponto (aum)'), ('dim', 'diminuição: 2 pb juntos (dim)')]


def icone(p, alca=None, tam_mm=6):
    return _svg(18, 18, simbolo(p, 9, 8 if alca else 9, alca=alca), tam_mm)


def legenda(pecas=None, completa=False):
    usados = set()
    blo = False
    for p in (pecas or []):
        if p['inicio']['tipo'] == 'am': usados.add('am')
        if p['inicio']['tipo'] == 'anel_corr' or p['tipo'] == 'carreiras': usados.add('corr')
        for c in p['carreiras']:
            usados |= {o['p'] for o in interpretar(c['seq'])}
            blo |= c.get('alca') == 'tras'
    itens = [(k, n) for k, n in NOMES if completa or k in usados]
    html = ''.join(f'<span class="leg-i">{icone(k)}<span>{n}</span></span>' for k, n in itens)
    if blo or completa:
        html += f'<span class="leg-i">{icone("pb", "tras")}<span>arco embaixo: só na alça de trás</span></span>'
    return f'<div class="legenda"><b>Legenda</b>{html}</div>'
