import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Locate database inside the backend directory
DB_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(DB_DIR, "grc_exceptions.db")
DATABASE_URL = f"sqlite:///{DB_PATH}"

# Create SQLite database engine
engine = create_engine(
    DATABASE_URL, 
    connect_args={"check_same_thread": False}
)

# Define thread-local session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Declarative base model
Base = declarative_base()

def init_db():
    """Initializes the database schema and creates all tables."""
    import models  # import models to register tables with Base
    Base.metadata.create_all(bind=engine)

def get_db():
    """Dependency for retrieving database sessions in context."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
