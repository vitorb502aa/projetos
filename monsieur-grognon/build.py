"""Gera index.html (com doctype) a partir de app.html, para abrir direto no navegador."""
from pathlib import Path
here = Path(__file__).parent
body = (here / "app.html").read_text(encoding="utf-8")
html = ('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '</head><body>\n' + body + '\n</body></html>\n')
(here / "index.html").write_text(html, encoding="utf-8")
print("index.html gerado")
