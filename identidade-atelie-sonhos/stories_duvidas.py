"""Stories do destaque "Dúvidas" (1080x1920), com as mesmas respostas da página de vendas."""
import os, json, subprocess
from marca import COR as C, simbolo, icone
from gerar import pag, ARROBA

AQUI = os.path.dirname(os.path.abspath(__file__))
PERGUNTAS = [
    ('O que vem nas 50 receitas?',
     '<p>50 videoaulas de porta-maternidade em crochê: os personagens, os apliques e as etapas de montagem para combinar tudo numa peça só.</p><p>Algumas aulas são divididas em partes, para você ir no seu ritmo.</p>'),
    ('As receitas são em vídeo ou em PDF?',
     '<p>Em vídeo. São tutoriais selecionados do YouTube, organizados num lugar só, com o crédito de cada canal.</p><p>No plano completo, os bônus vêm em PDF e planilha.</p>'),
    ('Em que idioma estão as aulas?',
     '<p>Português, espanhol e inglês.</p><p>O idioma aparece na ficha de cada vídeo, e o crochê dá para acompanhar olhando as mãos.</p>'),
    ('Preciso ter experiência com crochê?',
     '<p>Saber os pontos básicos ajuda bastante.</p><p>Você pode pausar e voltar o vídeo quantas vezes precisar, em cada etapa.</p>'),
    ('Funciona no celular?',
     '<p>Sim. Abre no navegador do celular, do tablet ou do computador, com internet.</p><p>Não precisa instalar nada.</p>'),
    ('Qual a diferença entre os planos?', 'PLANOS'),
    ('Como recebo o acesso?',
     '<p>Depois que o pagamento é aprovado, o acesso chega no e-mail que você usou na compra.</p><p>Não achou? Olhe a caixa de spam ou me chame no direct.</p>'),
    ('E se eu não gostar?',
     '<p>Você tem 7 dias de garantia.</p><p>Se não for para você, é só pedir o reembolso dentro desse prazo.</p>'),
]
N = len(PERGUNTAS)

CSS = f'''body{{padding:300px 90px 0}}
.chip{{font-size:28px}}
h1{{font-size:104px;margin-top:34px}}
.r{{margin-top:64px;font-size:50px;line-height:1.48}}
.r p+p{{margin-top:34px}}
.rod{{position:absolute;left:90px;right:90px;bottom:300px;display:flex;align-items:center;gap:16px;font-size:28px;font-weight:500}}
.rod .pg{{margin-left:auto}}
.planos{{display:grid;gap:26px;margin-top:56px}}
.pl{{border-radius:36px;padding:34px 40px;font-size:36px;line-height:1.45}}
.pl b{{display:block;font-family:Fraunces,serif;font-variation-settings:'SOFT' 100;font-weight:600;font-size:56px;line-height:1.1}}
.pl span{{display:block;font-weight:600;font-size:40px;margin:6px 0 10px}}
.tag{{display:inline-block;font-size:24px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;padding:8px 20px;border-radius:99px;margin-bottom:14px}}'''

def rod(cor, pagina):
    return (f'<div class="rod" style="color:{cor}">{simbolo(tam=60, aro=cor, estrela=cor, lua=C["mel"], fio=cor)}'
            f'<span>{ARROBA}</span><span class="pg">{pagina}</span></div>')

def story(i, pergunta, resposta):
    escuro = i % 2 == 1
    fundo, tinta, chip = (C['terracota'], C['creme'], C['argila']) if escuro else (C['creme'], C['cacau'], C['terracota'])
    if resposta == 'PLANOS':
        corpo = f'''<div class="planos">
          <div class="pl" style="background:#fff;color:{C['cacau']};border:3px solid {C['argila']}"><b>Básico</b><span>R$ 17,90</span>Acesso às 50 receitas em vídeo.</div>
          <div class="pl" style="background:{C['terracota']};color:{C['creme']}"><div class="tag" style="background:{C['salvia']};color:#fff">Mais escolhido</div>
            <b>Completo</b><span style="color:{C['mel']}">R$ 29,90</span>As 50 receitas no app do ateliê, 5 bônus e as atualizações do acervo.</div></div>'''
    else:
        corpo = f'<div class="r">{resposta}</div>'
    return pag(1080, 1920, CSS + f'body{{background:{fundo};color:{tinta}}}.chip{{color:{chip}}}',
               f'<span class="chip">Dúvida {i} de {N}</span><h1 class="f">{pergunta}</h1>{corpo}{rod(tinta, f"{i + 1}/{N + 2}")}')

def capa():
    return pag(1080, 1920, CSS + f'''body{{background:{C["terracota"]};color:{C["creme"]};text-align:center;padding-top:280px}}
      .s{{display:flex;justify-content:center}}h1{{font-size:140px;margin-top:44px}}.r{{font-size:40px;margin-top:30px}}
      .lista{{margin:56px auto 0;max-width:840px;text-align:left;font-size:34px;line-height:1.3;display:grid;gap:16px;color:{C["argila"]}}}
      .lista span{{display:flex;gap:18px;align-items:baseline}}.lista i{{font-style:normal;font-family:Fraunces,serif;font-weight:600;color:{C["creme"]};width:40px;flex:none}}''',
      f'''<div class="s">{icone("duvidas", C["creme"], tam=180, traco=3)}</div><h1 class="f">Dúvidas<br>frequentes</h1>
      <div class="r">Toque para passar</div>
      <div class="lista">{''.join(f'<span><i>{k+1}</i>{p}</span>' for k, (p, _) in enumerate(PERGUNTAS))}</div>''')

def final():
    return pag(1080, 1920, CSS + f'''body{{background:{C["creme"]};color:{C["cacau"]};text-align:center;padding-top:440px}}
      h1{{font-size:120px}}.r{{font-size:44px}}.s{{display:flex;justify-content:center;margin-bottom:60px}}
      .bt{{display:inline-block;margin-top:80px;background:{C["terracota"]};color:{C["creme"]};font-size:40px;font-weight:600;padding:30px 60px;border-radius:99px}}
      .link{{margin-top:34px;font-size:32px;color:{C["terracota"]};font-weight:500}}''',
      f'''<div class="s">{simbolo(tam=300)}</div><h1 class="f">Ainda ficou<br>alguma dúvida?</h1>
      <div class="r"><p>Me chama no direct que eu respondo você.</p></div>
      <div class="bt">Quero o meu</div><div class="link">Toque no link e garanta o seu acesso</div>
      {rod(C["cacau"], f"{N + 2}/{N + 2}")}''')

if __name__ == '__main__':
    pasta = os.path.join(AQUI, 'png', 'stories-duvidas'); os.makedirs(pasta, exist_ok=True)
    htmls = [('01-capa', capa())] + [(f'{i + 1:02d}-duvida-{i}', story(i, p, r)) for i, (p, r) in enumerate(PERGUNTAS, 1)] + [(f'{N + 2:02d}-final', final())]
    lista = []
    for nome, h in htmls:
        p = os.path.join(AQUI, 'html', f'duvidas-{nome}.html'); open(p, 'w', encoding='utf-8').write(h)
        lista.append({'html': p, 'png': os.path.join(pasta, nome + '.png'), 'w': 1080, 'h': 1920})
    j = os.path.join(AQUI, 'html', 'duvidas.json'); json.dump(lista, open(j, 'w'))
    subprocess.run(['node', '-e', '''const { chromium } = require('playwright'); const l = require(process.argv[1]);
(async () => { const b = await chromium.launch(); for (const x of l) { const p = await b.newPage({ viewport: { width: x.w, height: x.h } });
  await p.goto('file://' + x.html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const o = await p.evaluate(() => { const r = [...document.querySelectorAll('h1,.r,.planos,.lista,.bt,.link')].map(e => e.getBoundingClientRect().bottom); return Math.max(...r); });
  if (o > 1600) console.log('ATENÇÃO conteúdo na área do rodapé:', x.png, Math.round(o));
  await p.screenshot({ path: x.png }); await p.close(); } await b.close(); console.log(l.length + ' stories'); })();''', j], check=True)
