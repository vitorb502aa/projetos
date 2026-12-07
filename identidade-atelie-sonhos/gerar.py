"""Gera os PNGs da identidade (perfil, destaques, posts e story) e os SVGs do logo."""
import os, subprocess, json
from marca import COR, simbolo, logo_horizontal, icone

AQUI = os.path.dirname(os.path.abspath(__file__))
FONTES = '<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght,SOFT@9..144,500..700,100&family=Poppins:wght@400;500;600&display=block" rel="stylesheet">'
ARROBA = '@ateliesonhosdamarina'
C = COR
BASE = f'''*{{box-sizing:border-box;margin:0}}body{{width:var(--w);height:var(--h);overflow:hidden;font-family:Poppins,sans-serif;color:{C['cacau']}}}
.f{{font-family:Fraunces,serif;font-variation-settings:'SOFT' 100,'opsz' 96;font-weight:600;letter-spacing:-.01em;line-height:1.04}}
.chip{{display:inline-block;font-weight:500;letter-spacing:.14em;text-transform:uppercase}}'''

def pag(w, h, css, corpo):
    return f'<!doctype html><html><head><meta charset="utf-8">{FONTES}<style>:root{{--w:{w}px;--h:{h}px}}{BASE}{css}</style></head><body>{corpo}</body></html>'

def rodape(cor):
    return f'<div class="rod" style="color:{cor}">{simbolo(tam=54, aro=cor, estrela=cor, lua=C["mel"], fio=cor)}<span>{ARROBA}</span></div>'

ROD_CSS = '.rod{position:absolute;left:80px;bottom:64px;display:flex;align-items:center;gap:16px;font-size:26px;font-weight:500}'

pecas = {}

# 1. foto de perfil (área circular segura)
pecas['perfil'] = (1080, 1080, pag(1080, 1080,
    f'body{{background:{C["terracota"]};display:grid;place-items:center}}',
    simbolo(tam=760, aro=C['creme'], lua=C['mel'], fio=C['argila'], estrela=C['creme'])))

# 2. destaques
DEST = [('comece', 'Comece aqui', C['terracota']), ('receitas', 'Receitas', C['salvia']), ('alunas', 'Alunas', C['terracota']),
        ('bastidores', 'Bastidores', C['salvia']), ('duvidas', 'Dúvidas', C['terracota']), ('quero', 'Quero o meu', C['salvia'])]
for k, nome, cor in DEST:
    pecas[f'destaque-{k}'] = (1080, 1080, pag(1080, 1080,
        f'body{{background:{C["creme"]};display:grid;place-items:center}}.c{{width:720px;height:720px;border-radius:50%;background:{cor};display:grid;place-items:center}}',
        f'<div class="c">{icone(k, C["creme"], tam=400, traco=3)}</div>'))

# 3. post de peça (foto real da coleção)
pecas['post-peca'] = (1080, 1350, pag(1080, 1350,
    f'''body{{background:{C["creme"]}}}.ft{{height:860px;background:url(../fotos/colecao.jpg) center 40%/cover}}
    .tx{{padding:56px 80px}}.chip{{color:{C["terracota"]};font-size:24px}}h1{{font-size:78px;margin-top:18px}}p{{font-size:30px;margin-top:20px;color:#5b4a4c}}{ROD_CSS}''',
    f'''<div class="ft"></div><div class="tx"><span class="chip">Coleção do ateliê</span><h1 class="f">Leão e Lua, feitos<br>à mão em crochê</h1>
    <p>Porta-maternidade com receita em vídeo, do primeiro ponto à montagem.</p></div>'''))

# 4. carrossel de dica: capa e slide
pecas['post-dica-capa'] = (1080, 1350, pag(1080, 1350,
    f'''body{{background:{C["terracota"]};color:{C["creme"]};padding:96px 80px}}.chip{{font-size:24px;color:{C["argila"]}}}
    h1{{font-size:112px;margin-top:40px}}.seta{{position:absolute;right:80px;bottom:64px;font-size:28px;font-weight:500}}
    .bola{{position:absolute;right:-120px;top:540px;opacity:.95}}{ROD_CSS}''',
    f'''<span class="chip">Dica de crochê</span><h1 class="f">3 cuidados para o amigurumi não ficar torto</h1>
    <div class="bola">{simbolo(tam=560, aro=C["argila"], lua=C["mel"], fio=C["creme"], estrela=C["creme"])}</div>
    {rodape(C["creme"])}<span class="seta">arraste para o lado &rarr;</span>'''))

pecas['post-dica-slide'] = (1080, 1350, pag(1080, 1350,
    f'''body{{background:{C["creme"]};padding:96px 80px}}.n{{font-size:220px;color:{C["terracota"]};line-height:.9}}
    h2{{font-size:96px;margin-top:32px}}p{{font-size:42px;line-height:1.5;margin-top:44px;color:#5b4a4c;max-width:900px}}
    .faixa{{position:absolute;left:0;right:0;top:0;height:22px;background:{C["salvia"]}}}{ROD_CSS}''',
    f'''<div class="faixa"></div><div class="n f">1</div><h2 class="f">Marque o início de cada carreira</h2>
    <p>Prenda um marcador no primeiro ponto e mude-o de lugar a cada volta. Assim você nunca soma ou perde pontos sem perceber, e a peça cresce reta.</p>
    {rodape(C["terracota"])}'''))

# 5. prova social: moldura para print REAL de aluna
pecas['post-depoimento'] = (1080, 1350, pag(1080, 1350,
    f'''body{{background:{C["argila"]};padding:84px 80px}}.chip{{font-size:24px;color:{C["terracota"]}}}h1{{font-size:68px;margin-top:16px}}
    .slot{{margin-top:44px;height:840px;border-radius:36px;background:#fff;border:4px dashed {C["terracota"]};display:grid;place-items:center;text-align:center;color:{C["terracota"]};font-size:30px;font-weight:500}}
    .slot small{{display:block;font-size:24px;font-weight:400;color:#7a6466;margin-top:10px}}''',
    f'''<span class="chip">Depoimento de aluna</span><h1 class="f">O que elas contam depois<br>da primeira peça</h1>
    <div class="slot"><div>Cole aqui o print da conversa<small>Use só prints reais, com a autorização da aluna</small></div></div>'''))

# 6. apresentação: foto real da Marina
pecas['post-apresentacao'] = (1080, 1350, pag(1080, 1350,
    f'''body{{background:{C["creme"]};padding:96px 80px}}.foto{{width:520px;height:520px;border-radius:50%;border:4px dashed {C["terracota"]};display:grid;place-items:center;color:{C["terracota"]};font-size:28px;font-weight:500;text-align:center;margin:0 auto;background:#fff}}
    h1{{font-size:96px;text-align:center;margin-top:56px}}p{{font-size:34px;line-height:1.5;text-align:center;margin:28px auto 0;max-width:820px;color:#5b4a4c}}
    {ROD_CSS}.rod{{left:0;right:0;justify-content:center}}''',
    f'''<div class="foto">Sua foto aqui,<br>sorrindo com uma peça</div><h1 class="f">Oi, eu sou a Marina</h1>
    <p>Faço porta-maternidade em crochê e ensino você a fazer os seus, passo a passo, com receitas em vídeo.</p>{rodape(C["terracota"])}'''))

# 7. story
pecas['story-novidade'] = (1080, 1920, pag(1080, 1920,
    f'''body{{background:{C["terracota"]};color:{C["creme"]};padding:200px 90px}}.chip{{font-size:28px;color:{C["argila"]}}}
    h1{{font-size:110px;margin-top:30px}}.ft{{margin-top:70px;height:760px;border-radius:44px;background:url(../fotos/safari.jpg) center/cover;box-shadow:0 0 0 14px {C["creme"]}}}
    .link{{position:absolute;left:50%;bottom:250px;transform:translateX(-50%);background:{C["creme"]};color:{C["terracota"]};font-size:34px;font-weight:600;padding:26px 48px;border-radius:99px;white-space:nowrap}}''',
    f'''<span class="chip">Novidade no ateliê</span><h1 class="f">Porta-maternidade Safári</h1><div class="ft"></div>
    <div class="link">Toque no link e veja a receita</div>'''))

if __name__ == '__main__':
    os.makedirs(os.path.join(AQUI, 'html'), exist_ok=True)
    lista = []
    for nome, (w, h, html) in pecas.items():
        p = os.path.join(AQUI, 'html', nome + '.html')
        open(p, 'w', encoding='utf-8').write(html)
        lista.append({'html': p, 'png': os.path.join(AQUI, 'png', nome + '.png'), 'w': w, 'h': h})
    open(os.path.join(AQUI, 'logo.svg'), 'w').write(logo_horizontal())
    open(os.path.join(AQUI, 'logo-claro.svg'), 'w').write(logo_horizontal(escuro=True))
    open(os.path.join(AQUI, 'simbolo.svg'), 'w').write(simbolo())
    json.dump(lista, open(os.path.join(AQUI, 'html', 'lista.json'), 'w'))
    subprocess.run(['node', '-e', '''
const { chromium } = require('playwright'); const l = require(process.argv[1]);
(async () => { const b = await chromium.launch();
  for (const x of l) { const p = await b.newPage({ viewport: { width: x.w, height: x.h } });
    await p.goto('file://' + x.html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: x.png }); await p.close(); }
  await b.close(); console.log(l.length + ' imagens'); })();''', os.path.join(AQUI, 'html', 'lista.json')], check=True)
