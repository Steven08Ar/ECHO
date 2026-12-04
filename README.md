# ECHO: memoria física inteligente

> Todo objeto tiene una historia. Ahora puede contártela.

| Carpeta | Contenido |
|---|---|
| `app/` | Expo (React Native): web, Android e iOS con un solo código |
| `backend/` | API en Python (FastAPI) y scripts |
| `database/` | Esquema PostgreSQL (local; compatible con Supabase) |

## Primera vez (PowerShell)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python scripts\setup_db.py      # pide la clave de PostgreSQL y crea .env
cd ..\app
npm install
```

Luego, poner `GEMINI_API_KEY` en `backend\.env`.

## Cada día (dos terminales)

```powershell
cd backend; .venv\Scripts\python -m uvicorn app.main:app --reload --host 0.0.0.0
cd app; npx expo start          # w abre la web
```

API y documentación interactiva: http://localhost:8000/docs

## Probar desde un celular en la misma red

- Permitir en el firewall de Windows los puertos 8000 y 8081.
- Para la web en el celular, agregar `http://IP_DEL_PC:8081` a `CORS_ORIGINS` en `backend\.env`.
- La cámara dentro de la web solo funciona en `localhost` o con HTTPS. La cámara del celular sí abre el QR.

## Manuales y códigos QR

```powershell
cd backend
.venv\Scripts\python scripts\load_manual.py impresora C:\ruta\manual.pdf
.venv\Scripts\python scripts\make_qr.py http://IP_DEL_PC:8081
```

## Pruebas

```powershell
cd backend
$env:TEST_DATABASE_URL="postgresql://postgres:CLAVE@localhost:5433/echo_test"   # base desechable: se borra
.venv\Scripts\python -m pytest -q
cd ..\app; npm run typecheck
```

## Pasar a Supabase

Ejecutar `database/001_schema.sql` y `002_seed.sql` en Supabase y cambiar `DATABASE_URL`.
Los usuarios y el inicio de sesión son propios del backend (no usa Supabase Auth).

## Copia en la carpeta de Drive

```powershell
.\scripts\copiar_a_drive.ps1
.\scripts\acceso_github.ps1 https://github.com/USUARIO/REPO   # cuando exista el repositorio
```

Antes, crear `scripts/ruta_drive.local.txt` (no se versiona) con la ruta de la carpeta del proyecto en Drive, en una sola línea.

La copia en Drive es de solo lectura: los cambios se hacen aquí.

## Reglas

Sin rayas largas (U+2014), sin datos inventados, fuentes verificables. No subir `.env` ni claves.

## Pendiente

Clave de Gemini, datos y manuales reales de los 3 objetos, despliegue con HTTPS, voz y foto,
gestión de permisos y transferencia de propiedad, pruebas en dispositivos reales.
