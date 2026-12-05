"""Leitura das receitas (YAML) e interpretação da sequência de pontos.

Regras de contagem usadas em todo o projeto:
  pb, mpa, pa, pbx  -> consome 1, produz 1
  aum               -> consome 1, produz 2
  dim               -> consome 2, produz 1
  corr              -> consome 0, produz 1
  "N pb no AM"      -> consome 0 (trabalhado no anel mágico), produz N
"""
import re, glob, os, yaml

PONTOS = {'pb': (1, 1), 'mpa': (1, 1), 'pa': (1, 1), 'pbx': (1, 1),
          'aum': (1, 2), 'dim': (2, 1), 'corr': (0, 1)}
AQUI = os.path.dirname(os.path.abspath(__file__))


def _partes(s):
    """Divide por vírgulas que não estão dentro de parênteses."""
    out, nivel, atual = [], 0, ''
    for ch in s:
        if ch == '(':
            nivel += 1
        elif ch == ')':
            nivel -= 1
        if ch == ',' and nivel == 0:
            out.append(atual.strip()); atual = ''
        else:
            atual += ch
    if atual.strip():
        out.append(atual.strip())
    return out


def interpretar(seq):
    """Transforma '(1 pb, 1 aum) x6' numa lista plana de pontos.
    Cada item: {'p': 'pb', 'am': False}."""
    ops = []
    for parte in _partes(seq.strip()):
        m = re.fullmatch(r'\((.*)\)\s*x\s*(\d+)', parte)
        if m:
            ops += interpretar(m.group(1)) * int(m.group(2))
            continue
        m = re.fullmatch(r'(\d+)\s+(pb|mpa|pa|aum|dim|pbx|corr)(\s+no AM)?', parte)
        if not m:
            raise ValueError(f'trecho não reconhecido: "{parte}"')
        ops += [{'p': m.group(2), 'am': bool(m.group(3))}] * int(m.group(1))
    return ops


def contar(seq):
    ops = interpretar(seq)
    consome = sum(0 if o['am'] else PONTOS[o['p']][0] for o in ops)
    produz = sum(PONTOS[o['p']][1] for o in ops)
    return consome, produz, ops


def faixa(c):
    """'5-8' -> [5, 6, 7, 8]"""
    a, _, b = str(c).partition('-')
    return list(range(int(a), int(b or a) + 1))


def rotulo(c, prefixo='C'):
    n = faixa(c)
    return f'{prefixo}{n[0]}' if len(n) == 1 else f'{prefixo}{n[0]} a {prefixo}{n[-1]}'


def carregar():
    modelos = []
    for f in sorted(glob.glob(os.path.join(AQUI, 'dados', '*.yaml'))):
        with open(f, encoding='utf-8') as fh:
            d = yaml.safe_load(fh)
        d['_arquivo'] = os.path.relpath(f, AQUI)
        modelos.append(d)
    return modelos
