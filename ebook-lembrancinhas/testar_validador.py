"""Teste do próprio validador: planta erros de propósito e confere se ele acusa."""
import copy
from receita import carregar
from validar import validar

base = carregar()
casos = {
    'total escrito errado (C3 do coração = 20)': lambda ms: ms[1]['pecas'][0]['carreiras'][2].__setitem__('total', 20),
    'sequência que não fecha (C9 do ursinho "(3 pb, 1 dim) x6")': lambda ms: ms[5]['pecas'][0]['carreiras'][5].__setitem__('seq', '(3 pb, 1 dim) x6'),
    'pontas da estrela sobre 5 pontos': lambda ms: ms[2]['pecas'][1]['inicio'].__setitem__('pontos', 5),
    'carreira pulada na nuvem (C3 -> C5)': lambda ms: ms[3]['pecas'][0]['carreiras'][2].__setitem__('c', '4'),
    'vírgula sem aspas na lista de cores': lambda ms: ms[8]['cores'].__setitem__(0, {'nome': 'Azul-bebê', 'uso': 'cabeça', 'tromba e orelhas': None, 'fio': '8 g'}),
    'sigla inexistente ("6 pbb")': lambda ms: ms[4]['pecas'][0]['carreiras'][1].__setitem__('seq', '6 pbb'),
}
falhas = 0
for nome, estragar in casos.items():
    ms = copy.deepcopy(base); estragar(ms)
    erros = validar(ms)[0]
    pegou = bool(erros)
    falhas += not pegou
    print(f"[{'pegou' if pegou else 'NÃO PEGOU'}] {nome}: {erros[0] if erros else '-'}")
print('validador ok' if not falhas else f'{falhas} caso(s) não detectado(s)')
