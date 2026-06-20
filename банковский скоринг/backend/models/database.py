"""SQLite база данных через SQLAlchemy (async)."""
from datetime import datetime
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy import String, Integer, Float, Boolean, DateTime, Text
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "data" / "scoring.db"
DB_PATH.parent.mkdir(exist_ok=True)

engine = create_async_engine(f"sqlite+aiosqlite:///{DB_PATH}", echo=False)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class Application(Base):
    __tablename__ = "applications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Input features
    age: Mapped[int] = mapped_column(Integer)
    income: Mapped[int] = mapped_column(Integer)
    work_experience: Mapped[int] = mapped_column(Integer)
    loan_amount: Mapped[int] = mapped_column(Integer)
    loan_term: Mapped[int] = mapped_column(Integer)
    has_other_loans: Mapped[bool] = mapped_column(Boolean)
    overdue_count: Mapped[int] = mapped_column(Integer)
    loan_purpose: Mapped[str] = mapped_column(String(50))
    employment_type: Mapped[str] = mapped_column(String(50))
    education: Mapped[str] = mapped_column(String(50))
    marital_status: Mapped[str] = mapped_column(String(50))
    dependents: Mapped[int] = mapped_column(Integer)

    # Results
    decision: Mapped[str] = mapped_column(String(20))
    probability: Mapped[float] = mapped_column(Float)
    score: Mapped[int] = mapped_column(Integer)
    explanation: Mapped[str] = mapped_column(Text, nullable=True)
    model_version: Mapped[str] = mapped_column(String(50), nullable=True)


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def get_db() -> AsyncSession:
    async with SessionLocal() as session:
        yield session
