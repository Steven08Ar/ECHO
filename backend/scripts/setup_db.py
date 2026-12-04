"""Crea la base 'echo', el esquema, los 3 objetos, el archivo .env y un usuario propietario.

Uso (desde backend/):  .venv\\Scripts\\python scripts\\setup_db.py
Las contraseñas se piden por teclado y no se muestran.
"""
import getpass
import secrets
import sys
from pathlib import Path
from urllib.parse import quote

import psycopg

BACKEND = Path(__file__).resolve().parent.parent
DATABASE = BACKEND.parent / "database"
sys.path.insert(0, str(BACKEND))


def main():
    host = input("Host [localhost]: ").strip() or "localhost"
    port = input("Puerto [5433]: ").strip() or "5433"
    user = input("Usuario de PostgreSQL [postgres]: ").strip() or "postgres"
    password = getpass.getpass("Contraseña de PostgreSQL: ")
    base = f"postgresql://{quote(user)}:{quote(password, safe='')}@{host}:{port}"

    with psycopg.connect(f"{base}/postgres", autocommit=True) as conn:
        if not conn.execute("select 1 from pg_database where datname = 'echo'").fetchone():
            conn.execute("create database echo")
    url = f"{base}/echo"

    env = BACKEND / ".env"
    if not env.exists():
        text = (BACKEND / ".env.example").read_text(encoding="utf-8")
        lines = []
        for line in text.splitlines():
            if line.startswith("DATABASE_URL="):
                line = f"DATABASE_URL={url}"
            elif line.startswith("JWT_SECRET="):
                line = f"JWT_SECRET={secrets.token_urlsafe(48)}"
            lines.append(line)
        env.write_text("\n".join(lines) + "\n", encoding="utf-8")
        print("Creado backend/.env")
    else:
        print("backend/.env ya existe: no se modificó")

    from app.auth import hash_password

    with psycopg.connect(url) as conn:
        for name in ("001_schema.sql", "002_seed.sql"):
            conn.execute((DATABASE / name).read_text(encoding="utf-8"))
        print("Esquema y objetos listos")
        email = input("Correo del propietario (Enter para omitir): ").strip().lower()
        if email:
            nombre = input("Nombre: ").strip() or email
            pwd = getpass.getpass("Contraseña para ECHO: ")
            if len(pwd) < 8:
                raise SystemExit("La contraseña debe tener al menos 8 caracteres")
            uid = conn.execute(
                """insert into users (email, nombre, password_hash) values (%s,%s,%s)
                   on conflict (email) do update set nombre = excluded.nombre,
                   password_hash = excluded.password_hash returning id""",
                (email, nombre, hash_password(pwd))).fetchone()[0]
            conn.execute("""insert into object_permissions (user_id, object_id, rol)
                            select %s, id, 'propietario' from objects
                            on conflict do nothing""", (uid,))
            print("Usuario propietario de los 3 objetos")


if __name__ == "__main__":
    main()
