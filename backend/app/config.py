from __future__ import annotations

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Indio County Clerk API"
    api_key: str = ""
    cors_origins: str = "http://localhost:5173,http://localhost:3001,http://127.0.0.1:3001"

    # Manticore Search HTTP endpoint
    manticore_url: str = "http://manticore-search:9308"
    manticore_table: str = "clerk_documents"
    manticore_timeout_seconds: float = Field(default=15.0, gt=0)

    # PostgreSQL (read-only detail, references, and county coverage)
    pghost: str = ""
    pgport: int = 5432
    pgdatabase: str = "texasfile"
    pguser: str = ""
    pgpassword: str = ""
    pgsslmode: str = "require"
    pg_statement_timeout_ms: int = 15_000

    # Optional CountyRecords.com credentials for $0 document URL resolution
    countyrecords_username: str = ""
    countyrecords_password: str = ""
    countyrecords_timeout_seconds: float = Field(default=30.0, gt=0)
    countyrecords_cache_ttl_seconds: float = Field(default=3600.0, ge=0)

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def postgres_configured(self) -> bool:
        return bool(self.pghost.strip() and self.pguser.strip() and self.pgdatabase.strip())

    @property
    def postgres_conninfo(self) -> str:
        return (
            f"host={self.pghost} port={self.pgport} dbname={self.pgdatabase} "
            f"user={self.pguser} password={self.pgpassword} sslmode={self.pgsslmode} "
            "options='-c default_transaction_read_only=on "
            f"-c statement_timeout={self.pg_statement_timeout_ms}'"
        )
