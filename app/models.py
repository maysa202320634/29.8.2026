from sqlalchemy import Table, Column, Integer, Float, String, DateTime

from sqlalchemy.sql import func

from app.database import metadata


readings = Table(

    "readings",

    metadata,

    Column("id", Integer, primary_key=True, autoincrement=True),

    Column("value", Float, nullable=False),

    Column("status", String, nullable=False),

    Column("created_at", DateTime, server_default=func.now(), nullable=False),

    Column("memory_value", Float, nullable=True),

    Column("memory_status", String, nullable=True),

    Column("resolved", Integer, nullable=False, server_default="0"),

)
 