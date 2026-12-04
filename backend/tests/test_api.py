"""Pruebas contra una base PostgreSQL desechable: definir TEST_DATABASE_URL."""
import os
from pathlib import Path

import pytest

URL = os.environ.get("TEST_DATABASE_URL")
if not URL:
    pytest.skip("Defina TEST_DATABASE_URL con una base desechable", allow_module_level=True)
os.environ.update(DATABASE_URL=URL, JWT_SECRET="x" * 48, GEMINI_API_KEY="")

import psycopg  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import ai  # noqa: E402
from app.auth import hash_password  # noqa: E402
from app.main import _hits, app  # noqa: E402

SQL = Path(__file__).resolve().parents[2] / "database"


@pytest.fixture(scope="module")
def client():
    with psycopg.connect(URL) as conn:
        conn.execute("drop table if exists manual_chunks, events, object_permissions, objects, users cascade")
        for name in ("001_schema.sql", "002_seed.sql", "001_schema.sql"):
            conn.execute((SQL / name).read_text(encoding="utf-8"))
        for email, rol in (("dueno@test.co", "propietario"), ("uso@test.co", "autorizado")):
            uid = conn.execute("insert into users (email,nombre,password_hash) values (%s,%s,%s) returning id",
                               (email, "Nombre Privado", hash_password("clave-segura"))).fetchone()[0]
            conn.execute("insert into object_permissions select %s, id, %s from objects where codigo='impresora'",
                         (uid, rol))
        conn.execute("""insert into manual_chunks (object_id,fuente,seccion,contenido)
                        select id,'prueba.txt','s1','Para un atasco de papel abra la tapa trasera.'
                        from objects where codigo='impresora'""")
    with TestClient(app) as c:
        yield c


@pytest.fixture(autouse=True)
def no_limit():
    _hits.clear()


def auth(client, email):
    token = client.post("/auth/login", json={"email": email, "password": "clave-segura"}).json()["token"]
    return {"Authorization": f"Bearer {token}"}


EVENT = {"tipo": "mantenimiento", "descripcion": "Limpieza", "costo": 5000, "fecha": "2026-12-04"}


def test_visitor_cannot_write(client):
    assert client.post("/objects/impresora/events", json=EVENT).status_code == 401
    assert client.post("/objects/impresora/events/draft", json={"texto": "algo"}).status_code == 401


def test_role_limits(client):
    h = auth(client, "uso@test.co")
    assert client.post("/objects/impresora/events", json=EVENT, headers=h).status_code == 403
    assert client.post("/objects/bicicleta/events", json=EVENT, headers=h).status_code == 403


def test_visitor_privacy(client):
    h = auth(client, "dueno@test.co")
    assert client.post("/objects/impresora/events", json=EVENT, headers=h).status_code == 201
    assert client.post("/objects/impresora/events", headers=h,
                       json={**EVENT, "descripcion": "Visible", "publico": True}).status_code == 201
    public = client.get("/objects/impresora").json()["eventos"]
    assert [e["descripcion"] for e in public] == ["Visible"]
    assert "costo" not in public[0] and "autor" not in public[0]
    assert len(client.get("/objects/impresora", headers=h).json()["eventos"]) == 2


def test_ai_without_key(client):
    assert client.post("/objects/impresora/chat", json={"pregunta": "hola"}).status_code == 503


def test_chat_context_and_warning(client, monkeypatch):
    seen = {}

    def fake(system, prompt, json_mode=False):
        seen["prompt"] = prompt
        return "Respuesta"

    monkeypatch.setattr(ai, "generate", fake)
    r = client.post("/objects/impresora/chat", json={"pregunta": "¿Cómo quito un atasco en el fusor?"}).json()
    assert r["advertencia"]
    assert "tapa trasera" in seen["prompt"] and "Limpieza" not in seen["prompt"]


def test_draft_does_not_save(client, monkeypatch):
    h = auth(client, "dueno@test.co")
    before = len(client.get("/objects/impresora", headers=h).json()["eventos"])
    monkeypatch.setattr(ai, "generate", lambda *a, **k:
                        '{"tipo":"falla","descripcion":"Atasco","costo":null,"fecha":"2026-12-04"}')
    assert client.post("/objects/impresora/events/draft", json={"texto": "se atascó"}, headers=h).json()["tipo"] == "falla"
    assert len(client.get("/objects/impresora", headers=h).json()["eventos"]) == before
    monkeypatch.setattr(ai, "generate", lambda *a, **k: "no es json")
    assert client.post("/objects/impresora/events/draft", json={"texto": "xyz"}, headers=h).status_code == 502
