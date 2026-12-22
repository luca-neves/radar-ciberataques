"""Reproduz o estudo publicado, sem consultar APIs."""
import shutil
import subprocess
import sys
from pathlib import Path

raiz = Path(__file__).resolve().parent
npm = shutil.which("npm.cmd" if sys.platform == "win32" else "npm")
if not npm:
    raise SystemExit("Instale Node.js com npm.")
subprocess.run([sys.executable, "-X", "utf8", "pipeline/processar_dados.py"], cwd=raiz, check=True)
subprocess.run([npm, "run", "build"], cwd=raiz/"app", check=True)

dist = raiz / 'app' / 'dist'
(dist / 'index.html').replace(dist / 'catalogo.html')
from pipeline.edicao import montar
montar(dist / 'index.html')
