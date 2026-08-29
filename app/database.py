from sqlalchemy import create_engine, MetaData

DATABASE_URL = "postgresql+psycopg2://postgres:123456@localhost/live_monitor"
engine = create_engine(DATABASE_URL)
metadata = MetaData()
