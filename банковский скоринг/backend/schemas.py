"""Pydantic-схемы для API."""
from pydantic import BaseModel, Field, field_validator
from typing import Literal, Optional
from datetime import datetime


class ApplicationInput(BaseModel):
    age: int = Field(..., ge=18, le=80, description="Возраст заявителя")
    income: int = Field(..., ge=5000, le=10_000_000, description="Ежемесячный доход (руб.)")
    work_experience: int = Field(..., ge=0, le=50, description="Стаж работы (лет)")
    loan_amount: int = Field(..., ge=10_000, le=50_000_000, description="Сумма кредита (руб.)")
    loan_term: int = Field(..., ge=3, le=360, description="Срок кредита (мес.)")
    has_other_loans: bool = Field(..., description="Есть ли другие кредиты")
    overdue_count: int = Field(..., ge=0, le=50, description="Количество просрочек")
    loan_purpose: Literal['mortgage', 'car', 'consumer', 'business', 'education', 'refinancing']
    employment_type: Literal['employed', 'self_employed', 'business_owner', 'pensioner', 'unemployed']
    education: Literal['secondary', 'vocational', 'bachelor', 'master', 'phd']
    marital_status: Literal['single', 'married', 'divorced', 'widowed']
    dependents: int = Field(..., ge=0, le=10, description="Количество иждивенцев")

    @field_validator('loan_amount')
    @classmethod
    def check_loan_vs_income(cls, v, info):
        income = info.data.get('income', 0)
        if income > 0 and v > income * 360:
            raise ValueError("Сумма кредита слишком велика относительно дохода")
        return v


class ExplanationItem(BaseModel):
    feature: str
    label: str
    impact: float
    direction: Literal['positive', 'negative']


class PredictionResult(BaseModel):
    decision: Literal['approved', 'rejected']
    probability: float
    score: int
    explanation: list[ExplanationItem]
    application_id: int
    model_version: Optional[str] = None


class ApplicationRecord(BaseModel):
    id: int
    created_at: datetime
    age: int
    income: int
    loan_amount: int
    loan_term: int
    loan_purpose: str
    decision: str
    probability: float
    score: int
    model_version: Optional[str] = None

    class Config:
        from_attributes = True


class ModelMeta(BaseModel):
    version: str
    model_type: str
    metrics: dict
    created_at: str
    active: bool
    rows_trained: int


class TrainResponse(BaseModel):
    message: str
    metrics: dict
    version: str
    model_type: str


class DashboardStats(BaseModel):
    total: int
    approved: int
    rejected: int
    approval_rate: float
    avg_score: float
    avg_loan_amount: float
    score_distribution: list[dict]
    daily_counts: list[dict]
