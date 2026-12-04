"""Genera los QR en backend/qr/ apuntando a PUBLIC_WEB_URL (o a la URL pasada como argumento)."""
import sys
from pathlib import Path

import psycopg
import qrcode

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))
from app.config import settings  # noqa: E402

base = (sys.argv[1] if len(sys.argv) > 1 else settings.public_web_url).rstrip("/")
out = BACKEND / "qr"
out.mkdir(exist_ok=True)
with psycopg.connect(settings.database_url) as conn:
    for (codigo,) in conn.execute("select codigo from objects"):
        qrcode.make(f"{base}/o/{codigo}").save(out / f"{codigo}.png")
        print(f"{codigo}: {base}/o/{codigo}")
if "localhost" in base:
    print("Aviso: un QR con localhost no abre desde otro celular.")
