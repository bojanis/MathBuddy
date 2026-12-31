"""Bundle the game and its font license into one offline HTML file."""
from pathlib import Path
from base64 import b64encode
from sys import argv

game = Path(__file__).parent / "game"
html = (game / "index.html").read_text()
font = b64encode((game / "fredoka.ttf").read_bytes()).decode()
style = (game / "style.css").read_text().replace("fredoka.ttf", "data:font/ttf;base64," + font)
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + style + '</style>')
for name in ("lessons.js", "app.js"):
    html = html.replace(f'<script src="{name}"></script>', "<script>" + (game / name).read_text() + "</script>")
html += "\n<!--\n" + (game / "OFL.txt").read_text() + "\n-->\n"
Path(argv[1] if len(argv) > 1 else "Math-Buddy.html").write_text(html)
