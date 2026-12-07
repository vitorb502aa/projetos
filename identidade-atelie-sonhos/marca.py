"""Marca do Ateliê Sonhos da Marina: cores, logo em SVG e ícones dos destaques."""
COR = {
    'creme': '#FBF4EC', 'terracota': '#B85C3E', 'cacau': '#3B2A2C',
    'salvia': '#8DA383', 'mel': '#E3A857', 'argila': '#EBC6B6',
}

def simbolo(aro=None, lua=None, fio=None, estrela=None, tam=200):
    """Bastidor de porta-maternidade com lua, estrela e um fio solto."""
    aro = aro or COR['terracota']; lua = lua or COR['mel']; fio = fio or COR['salvia']; estrela = estrela or COR['argila']
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="{tam}" height="{tam}">
  <defs><mask id="m"><rect width="200" height="200" fill="#fff"/><circle cx="112" cy="88" r="31" fill="#000"/></mask></defs>
  <rect x="91" y="12" width="18" height="16" rx="4" fill="{aro}"/>
  <circle cx="100" cy="104" r="76" fill="none" stroke="{aro}" stroke-width="11"/>
  <circle cx="100" cy="104" r="64" fill="none" stroke="{aro}" stroke-width="2.4" stroke-dasharray="5 5.5" stroke-linecap="round" opacity=".55"/>
  <circle cx="94" cy="108" r="36" fill="{lua}" mask="url(#m)"/>
  <path d="M136 70 l3.6 7.4 8.1 1.2 -5.9 5.7 1.4 8.1 -7.2-3.8 -7.2 3.8 1.4-8.1 -5.9-5.7 8.1-1.2z" fill="{estrela}"/>
  <circle cx="128" cy="124" r="3.4" fill="{estrela}"/>
  <path d="M160 150 c14 10 8 30 -8 28 c-12 -2 -10 -16 2 -14" fill="none" stroke="{fio}" stroke-width="5" stroke-linecap="round"/>
</svg>'''

def logo_horizontal(escuro=False):
    tinta = COR['creme'] if escuro else COR['cacau']
    destaque = COR['argila'] if escuro else COR['terracota']
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 200" width="760" height="200">
  <g transform="translate(0,0)">{simbolo(aro=destaque).split('>',1)[1].rsplit('</svg>',1)[0]}</g>
  <text x="218" y="86" font-family="Poppins" font-weight="500" font-size="30" letter-spacing="9" fill="{destaque}">ATELIÊ</text>
  <text x="214" y="150" font-family="Fraunces" font-weight="600" font-size="66" fill="{tinta}" style="font-variation-settings:'SOFT' 100,'opsz' 72">Sonhos da Marina</text>
</svg>'''

ICONES = {  # traço 64x64
 'comece': '<path d="M32 52 C14 40 8 31 8 23 a11 11 0 0 1 24-5 a11 11 0 0 1 24 5 c0 8-6 17-24 29z"/>',
 'receitas': '<rect x="7" y="13" width="50" height="36" rx="7"/><path d="M27 23 l13 8 -13 8z" fill="currentColor"/><path d="M22 56 h20"/>',
 'alunas': '<path d="M10 14 h44 a4 4 0 0 1 4 4 v24 a4 4 0 0 1-4 4 H28 l-10 9 v-9 h-8 a4 4 0 0 1-4-4 V18 a4 4 0 0 1 4-4z"/><path d="M32 37 c-7-5-10-8-10-12 a5 5 0 0 1 10-2 a5 5 0 0 1 10 2 c0 4-3 7-10 12z"/>',
 'bastidores': '<circle cx="28" cy="36" r="19"/><path d="M11 30 c10-3 22-1 34 9 M12 42 c9-5 21-5 31 4 M20 19 c8 6 14 17 14 34"/><path d="M43 47 c7 3 12 8 11 14"/>',
 'duvidas': '<circle cx="32" cy="32" r="23"/><path d="M24 26 a8 8 0 1 1 11 7 c-2 1-3 3-3 6"/><circle cx="32" cy="46" r="1.6" fill="currentColor"/>',
 'quero': '<path d="M14 22 h36 l-3 32 H17z"/><path d="M24 26 v-6 a8 8 0 0 1 16 0 v6"/>',
}

def icone(nome, cor, tam=64, traco=3.2):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="{tam}" height="{tam}" fill="none" stroke="{cor}" '
            f'stroke-width="{traco}" stroke-linecap="round" stroke-linejoin="round" style="color:{cor}">{ICONES[nome]}</svg>')
