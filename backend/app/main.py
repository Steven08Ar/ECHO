import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import ai
from .auth import create_token, optional_user, verify_password
from .config import settings
from .db import one, pool, query


@asynccontextmanager
async def lifespan(_: FastAPI):
    pool.open()
    yield
    pool.close()


app = FastAPI(title="ECHO API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
                   allow_methods=["*"], allow_headers=["*"])

# Tipos de evento que puede registrar cada rol.
ALLOWED = {"propietario": {"compra", "uso", "falla", "mantenimiento"},
           "tecnico": {"uso", "falla", "mantenimiento"},
           "autorizado": {"uso", "falla"}}

# Límite en memoria: suficiente para una sola instancia del backend.
_hits: dict[str, deque] = defaultdict(deque)


def rate_limit(request: Request):
    key = request.client.host if request.client else "?"
    now, hits = time.monotonic(), _hits[key]
    while hits and now - hits[0] > 60:
        hits.popleft()
    if len(hits) >= settings.chat_limit_per_minute:
        raise HTTPException(429, "Demasiadas consultas; espere un minuto")
    hits.append(now)


def get_object(codigo: str) -> dict:
    obj = one("select * from objects where codigo = %s", codigo)
    if not obj:
        raise HTTPException(404, "Objeto no encontrado")
    return obj


def role_of(user: dict | None, object_id: int) -> str | None:
    if not user:
        return None
    row = one("select rol from object_permissions where user_id = %s and object_id = %s", user["id"], object_id)
    return row["rol"] if row else None


def require_role(user: dict | None, object_id: int) -> str:
    if not user:
        raise HTTPException(401, "Debe iniciar sesión")
    role = role_of(user, object_id)
    if not role:
        raise HTTPException(403, "No tiene permiso sobre este objeto")
    return role


def list_events(object_id: int, role: str | None) -> list[dict]:
    """Un visitante solo ve eventos públicos, sin costo ni autor."""
    if role:
        return query("""select e.id, e.fecha, e.tipo, e.descripcion, e.costo, e.rol_autor, e.origen, e.publico,
                               u.nombre as autor
                        from events e left join users u on u.id = e.autor_id
                        where e.object_id = %s order by e.fecha desc, e.id desc""", object_id)
    return query("""select id, fecha, tipo, descripcion, rol_autor from events
                    where object_id = %s and publico order by fecha desc, id desc""", object_id)


def relevant_chunks(object_id: int, question: str) -> list[dict]:
    # Coincidencia de cualquier palabra, ordenada por relevancia (búsqueda de texto en español).
    return query("""with q as (
                      select nullif(replace(plainto_tsquery('spanish', %s)::text, '&', '|'), '')::tsquery as t)
                    select fuente, seccion, contenido from manual_chunks, q
                    where object_id = %s
                    order by coalesce(ts_rank(to_tsvector('spanish', contenido), q.t), 0) desc, id
                    limit 8""", question, object_id)


class Login(BaseModel):
    email: str
    password: str


class Question(BaseModel):
    pregunta: str = Field(min_length=2, max_length=600)


class Story(BaseModel):
    texto: str = Field(min_length=3, max_length=2000)


class NewEvent(ai.EventDraft):
    origen: Literal["manual", "ia"] = "manual"
    publico: bool = False


@app.get("/health")
def health():
    one("select 1 as ok")
    return {"ok": True, "ia_configurada": bool(settings.gemini_api_key)}


@app.post("/auth/login", dependencies=[Depends(rate_limit)])
def login(data: Login):
    user = one("select * from users where email = %s", data.email.strip().lower())
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(401, "Correo o contraseña incorrectos")
    return {"token": create_token(user["id"]), "nombre": user["nombre"]}


@app.get("/objects")
def objects():
    return query("select codigo, nombre, marca, modelo from objects order by id")


@app.get("/objects/{codigo}")
def object_detail(codigo: str, user: dict | None = Depends(optional_user)):
    obj = get_object(codigo)
    role = role_of(user, obj["id"])
    return {"objeto": {k: obj[k] for k in ("codigo", "nombre", "marca", "modelo", "descripcion")},
            "rol": role,
            "tipos_permitidos": sorted(ALLOWED.get(role, set())),
            "eventos": list_events(obj["id"], role)}


@app.post("/objects/{codigo}/chat", dependencies=[Depends(rate_limit)])
def chat(codigo: str, data: Question, user: dict | None = Depends(optional_user)):
    obj = get_object(codigo)
    events = list_events(obj["id"], role_of(user, obj["id"]))[:50]
    return ai.answer(obj, relevant_chunks(obj["id"], data.pregunta), events, data.pregunta)


@app.post("/objects/{codigo}/events/draft", dependencies=[Depends(rate_limit)])
def draft(codigo: str, data: Story, user: dict | None = Depends(optional_user)):
    """Propone un registro. No guarda nada: la persona debe confirmarlo."""
    require_role(user, get_object(codigo)["id"])
    return ai.draft_event(data.texto)


@app.post("/objects/{codigo}/events", status_code=201)
def confirm_event(codigo: str, data: NewEvent, user: dict | None = Depends(optional_user)):
    obj = get_object(codigo)
    role = require_role(user, obj["id"])
    if data.tipo not in ALLOWED[role]:
        raise HTTPException(403, f"Su rol no puede registrar eventos de tipo {data.tipo}")
    return one("""insert into events (object_id, fecha, tipo, descripcion, costo, autor_id, rol_autor, origen, publico)
                  values (%s,%s,%s,%s,%s,%s,%s,%s,%s) returning id""",
               obj["id"], data.fecha, data.tipo, data.descripcion, data.costo, user["id"], role,
               data.origen, data.publico)
