"""Carga un manual (.pdf, .txt o .md) en un objeto. Reemplaza la carga anterior del mismo archivo.

Uso:  .venv\\Scripts\\python scripts\\load_manual.py impresora C:\\ruta\\manual.pdf
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

SIZE = 1200


def pages(path: Path):
    if path.suffix.lower() == ".pdf":
        from pypdf import PdfReader
        for i, page in enumerate(PdfReader(path).pages, 1):
            yield f"página {i}", page.extract_text() or ""
    else:
        yield "documento", path.read_text(encoding="utf-8")


def split(text: str):
    chunk = ""
    for word in text.split():
        if len(chunk) + len(word) > SIZE and chunk:
            yield chunk
            chunk = ""
        chunk = f"{chunk} {word}".strip()
    if chunk:
        yield chunk


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    codigo, path = sys.argv[1], Path(sys.argv[2])
    import psycopg
    from app.config import settings

    rows = [(path.name, section, c) for section, text in pages(path) for c in split(text)]
    if not rows:
        raise SystemExit("No se extrajo texto (¿PDF escaneado sin OCR?)")
    with psycopg.connect(settings.database_url) as conn:
        obj = conn.execute("select id from objects where codigo = %s", (codigo,)).fetchone()
        if not obj:
            raise SystemExit(f"No existe el objeto '{codigo}'")
        conn.execute("delete from manual_chunks where object_id = %s and fuente = %s", (obj[0], path.name))
        conn.cursor().executemany(
            "insert into manual_chunks (object_id, fuente, seccion, contenido) values (%s,%s,%s,%s)",
            [(obj[0], *r) for r in rows])
    print(f"{len(rows)} fragmentos cargados en {codigo}")


if __name__ == "__main__":
    main()
