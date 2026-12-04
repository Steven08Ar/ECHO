from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from .config import settings

pool = ConnectionPool(settings.database_url, open=False, kwargs={"row_factory": dict_row})


def query(sql: str, *params) -> list[dict]:
    with pool.connection() as conn:
        return conn.execute(sql, params).fetchall()


def one(sql: str, *params) -> dict | None:
    rows = query(sql, *params)
    return rows[0] if rows else None
