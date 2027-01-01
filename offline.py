"""Deutsche Startseite oder eigenständige HTML-Datei aus derselben Spielvorlage erzeugen."""
from pathlib import Path
from base64 import b64encode
from sys import argv
import re

game = Path(__file__).parent / "game"
html = (game / "index.html").read_text()
if "--startseite" in argv:
    # Die Startseite und /game/ laden dieselben versionierten Dateien.
    start = re.sub(r'(href|src)="(style\.css|lessons\.js|puzzles\.js|play\.js|texte\.js|voice\.js|topics\.js|mixed\.js|study\.js|app\.js)(?=[?"])', r'\1="game/\2', html)
    (game.parent / "index.html").write_text(start)
    raise SystemExit

font = b64encode((game / "fredoka.ttf").read_bytes()).decode()
style = (game / "style.css").read_text().replace("fredoka.ttf", "data:font/ttf;base64," + font)
html = re.sub(r'<link rel="stylesheet" href="style\.css[^"]*">', lambda _: '<style>' + style + '</style>', html)
for name in ("lessons.js", "puzzles.js", "topics.js", "mixed.js", "app.js", "study.js", "texte.js", "voice.js", "play.js"):
    script = "<script>" + (game / name).read_text() + "</script>"
    html = re.sub(r'<script src="' + re.escape(name) + r'[^"]*"></script>', lambda _: script, html)
html += "\n<!--\n" + (game / "OFL.txt").read_text() + "\n-->\n"
Path(argv[1] if len(argv) > 1 else "Mathe-Dino.html").write_text(html)
