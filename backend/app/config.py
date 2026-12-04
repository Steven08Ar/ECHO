from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=Path(__file__).parent.parent / ".env", extra="ignore")

    database_url: str
    jwt_secret: str
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"
    cors_origins: str = "http://localhost:8081"
    public_web_url: str = "http://localhost:8081"
    chat_limit_per_minute: int = 10


settings = Settings()
